<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use stdClass;

class GlucoseController extends Controller
{
    private function record(stdClass $row): array
    {
        return [
            'uuid' => $row->uuid, 'value' => (float) $row->value, 'unit' => $row->unit,
            'measured_at' => Carbon::parse($row->measured_at, 'UTC')->toISOString(),
            'timezone_offset' => (int) $row->timezone_offset, 'context' => $row->context,
            'note' => $row->note, 'revision' => (int) $row->revision, 'deleted' => (bool) $row->deleted,
        ];
    }

    public function index(Request $request): JsonResponse
    {
        $request->validate(['after' => ['sometimes', 'integer', 'min:0']]);
        $rows = DB::table('glucose_changes')->where('user_id', $request->user()->id)
            ->where('id', '>', (int) $request->input('after', 0))->orderBy('id')->limit(101)->get();
        $page = $rows->take(100);

        return response()->json([
            'records' => $page->map(fn ($row) => json_decode($row->record, true))->values(),
            'cursor' => (string) ($page->last()->id ?? $request->input('after', 0)),
            'has_more' => $rows->count() > 100,
        ]);
    }

    public function show(Request $request, string $uuid): JsonResponse
    {
        $row = DB::table('glucose_readings')->where('user_id', $request->user()->id)->where('uuid', $uuid)->first();
        abort_unless($row, 404);

        return response()->json(['record' => $this->record($row)]);
    }

    public function store(Request $request): JsonResponse
    {
        return $this->mutate($request, null);
    }

    public function update(Request $request, string $uuid): JsonResponse
    {
        return $this->mutate($request, $uuid);
    }

    public function destroy(Request $request, string $uuid): JsonResponse
    {
        return $this->mutate($request, $uuid, true);
    }

    private function mutate(Request $request, ?string $uuid, bool $delete = false): JsonResponse
    {
        $rules = ['operation_id' => ['required', 'uuid']];
        if ($uuid !== null) {
            $rules['revision'] = ['required', 'integer', 'min:1'];
        } else {
            $rules['uuid'] = ['required', 'uuid'];
        }
        if (! $delete) {
            $rules += [
                'value' => ['required', 'numeric', 'decimal:0,3', 'min:0.001', 'max:999999999'],
                'unit' => ['required', Rule::in(['mg/dL', 'mmol/L'])],
                'measured_at' => ['required', 'date', 'before_or_equal:now'],
                'timezone_offset' => ['required', 'integer', 'between:-840,840'],
                'context' => ['nullable', Rule::in(['fasting', 'before_meal', 'after_meal', 'bedtime', 'other'])],
                'note' => ['nullable', 'string', 'max:500'],
            ];
        }
        $data = $request->validate($rules);
        $owner = $request->user()->id;
        $id = $uuid ?? $data['uuid'];

        return DB::transaction(function () use ($data, $owner, $id, $uuid, $delete) {
            DB::table('users')->where('id', $owner)->lockForUpdate()->first();
            $query = DB::table('glucose_readings')->where('user_id', $owner)->where('uuid', $id);
            $existing = $query->first();
            if ($existing && ($uuid === null || $existing->operation_id === $data['operation_id'])) {
                return response()->json(['record' => $this->record($existing)]);
            }
            if ($uuid !== null && ! $existing) {
                abort(404);
            }
            if ($existing && ((int) $existing->revision !== $data['revision'] || $existing->deleted)) {
                return response()->json(['record' => $this->record($existing)], 409);
            }
            $values = [
                'operation_id' => $data['operation_id'], 'updated_at' => now(),
                'revision' => $existing ? $existing->revision + 1 : 1, 'deleted' => $delete,
            ];
            if (! $delete) {
                $values += [
                    'value' => $data['value'], 'unit' => $data['unit'],
                    'measured_at' => Carbon::parse($data['measured_at'])->utc()->format('Y-m-d H:i:s'),
                    'timezone_offset' => $data['timezone_offset'],
                    'context' => $data['context'] ?? null, 'note' => $data['note'] ?? null,
                ];
            }
            if ($existing) {
                $query->update($values);
            } else {
                DB::table('glucose_readings')->insert($values + ['user_id' => $owner, 'uuid' => $id, 'created_at' => now()]);
            }
            $record = $this->record(DB::table('glucose_readings')->where('user_id', $owner)->where('uuid', $id)->first());
            DB::table('glucose_changes')->insert(['user_id' => $owner, 'record' => json_encode($record)]);

            return response()->json(['record' => $record], $existing ? 200 : 201);
        });
    }
}
