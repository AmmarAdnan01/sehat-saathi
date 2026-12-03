<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class GlucoseTest extends TestCase
{
    use RefreshDatabase;

    private function payload(): array
    {
        return ['uuid' => (string) Str::uuid(), 'operation_id' => (string) Str::uuid(), 'value' => 112.5, 'unit' => 'mg/dL', 'measured_at' => now()->subMinute()->toISOString(), 'timezone_offset' => 300, 'context' => 'fasting', 'note' => 'Private note'];
    }

    private function owner(bool $verified = true): User
    {
        $user = User::factory()->create(['email_verified_at' => $verified ? now() : null]);
        Sanctum::actingAs($user);

        return $user;
    }

    public function test_records_require_authentication_and_verification(): void
    {
        $this->getJson('/api/v1/glucose-readings/changes')->assertUnauthorized();
        $this->owner(false);
        $this->postJson('/api/v1/glucose-readings', $this->payload())->assertForbidden();
    }

    public function test_creation_and_update_retries_are_idempotent_and_changes_are_ordered(): void
    {
        $this->owner();
        $data = $this->payload();
        $this->postJson('/api/v1/glucose-readings', $data)->assertCreated()->assertJsonPath('record.revision', 1);
        $this->postJson('/api/v1/glucose-readings', $data)->assertOk()->assertJsonPath('record.revision', 1);
        $update = [...$data, 'operation_id' => (string) Str::uuid(), 'revision' => 1, 'value' => 124];
        $this->putJson('/api/v1/glucose-readings/'.$data['uuid'], $update)->assertOk()->assertJsonPath('record.revision', 2);
        $this->putJson('/api/v1/glucose-readings/'.$data['uuid'], $update)->assertOk()->assertJsonPath('record.revision', 2);
        $page = $this->getJson('/api/v1/glucose-readings/changes')->assertOk()->assertJsonCount(2, 'records');
        $this->getJson('/api/v1/glucose-readings/changes?after='.$page->json('cursor'))->assertOk()->assertJsonCount(0, 'records');
    }

    public function test_stale_edits_and_deletes_conflict_and_tombstones_cannot_be_resurrected(): void
    {
        $this->owner();
        $data = $this->payload();
        $path = '/api/v1/glucose-readings/'.$data['uuid'];
        $this->postJson('/api/v1/glucose-readings', $data)->assertCreated();
        $delete = ['revision' => 1, 'operation_id' => (string) Str::uuid()];
        $this->deleteJson($path, $delete)->assertOk()->assertJsonPath('record.deleted', true);
        $this->deleteJson($path, $delete)->assertOk()->assertJsonPath('record.revision', 2);
        $this->putJson($path, [...$data, 'revision' => 1])->assertConflict()->assertJsonPath('record.deleted', true);
        $this->postJson('/api/v1/glucose-readings', $data)->assertOk()->assertJsonPath('record.deleted', true);
    }

    public function test_accounts_are_isolated_and_account_deletion_cascades(): void
    {
        $first = $this->owner();
        $data = $this->payload();
        $this->postJson('/api/v1/glucose-readings', $data)->assertCreated();
        $second = $this->owner();
        $this->getJson('/api/v1/glucose-readings/'.$data['uuid'])->assertNotFound();
        $this->putJson('/api/v1/glucose-readings/'.$data['uuid'], [...$data, 'revision' => 1])->assertNotFound();
        $this->getJson('/api/v1/glucose-readings/changes')->assertJsonCount(0, 'records');
        $this->postJson('/api/v1/glucose-readings', [...$data, 'user_id' => $first->id])->assertCreated();
        $this->assertSame(1, DB::table('glucose_readings')->where('user_id', $second->id)->count());
        Sanctum::actingAs($first);
        $this->deleteJson('/api/v1/account', ['password' => 'password'])->assertNoContent();
        $this->assertDatabaseMissing('glucose_changes', ['user_id' => $first->id]);
        $this->assertDatabaseMissing('glucose_readings', ['user_id' => $first->id]);
        $this->assertDatabaseHas('glucose_readings', ['user_id' => $second->id]);
    }

    public function test_validation_rejects_invalid_measurements_without_clinical_cutoffs(): void
    {
        $this->owner();
        $data = $this->payload();
        foreach ([['value' => 0], ['value' => -2], ['unit' => 'unknown'], ['measured_at' => now()->addDay()->toISOString()], ['timezone_offset' => 9999], ['context' => 'diagnosis'], ['note' => str_repeat('a', 501)]] as $invalid) {
            $this->postJson('/api/v1/glucose-readings', [...$data, ...$invalid])->assertUnprocessable();
        }
        $this->postJson('/api/v1/glucose-readings', [...$data, 'value' => 900])->assertCreated();
    }

    public function test_change_feed_paginates_without_skipping_records(): void
    {
        $owner = $this->owner();
        for ($i = 0; $i < 102; $i++) {
            DB::table('glucose_changes')->insert(['user_id' => $owner->id, 'record' => json_encode(['revision' => $i])]);
        }
        $first = $this->getJson('/api/v1/glucose-readings/changes')->assertJsonCount(100, 'records')->assertJsonPath('has_more', true);
        $this->getJson('/api/v1/glucose-readings/changes?after='.$first->json('cursor'))->assertJsonCount(2, 'records')->assertJsonPath('has_more', false);
        $this->getJson('/api/v1/glucose-readings/changes?after=-1')->assertUnprocessable();
    }
}
