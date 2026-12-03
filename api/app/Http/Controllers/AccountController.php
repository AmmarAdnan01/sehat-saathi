<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Rules\PasswordByteLimit;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class AccountController extends Controller
{
    private function session(User $user, int $status = 200)
    {
        return response()->json(['user' => $user, 'token' => $user->createToken('android', ['*'], now()->addDays(30))->plainTextToken], $status);
    }

    public function register(Request $request)
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => strtolower(trim($request->input('email')))]);
        }
        $data = $request->validate(['email' => ['required', 'email', 'max:254', 'unique:users'], 'password' => ['required', 'confirmed', PasswordRule::min(10), new PasswordByteLimit]]);
        $user = User::create(['name' => '', 'email' => $data['email'], 'password' => $data['password']]);
        // Persist the account even if SMTP is unavailable; resend remains available.
        try {
            event(new Registered($user));
        } catch (\Throwable $e) {
            report($e);
        }

        return $this->session($user, 201);
    }

    public function login(Request $request)
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => strtolower(trim($request->input('email')))]);
        }
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);
        $user = User::where('email', $data['email'])->first();
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'The email or password is incorrect.']);
        }

        return $this->session($user);
    }

    public function me(Request $request)
    {
        return response()->json(['user' => $request->user()]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    public function resend(Request $request)
    {
        if (! $request->user()->hasVerifiedEmail()) {
            $request->user()->sendEmailVerificationNotification();
        }

        return response()->json(['message' => 'If verification is needed, a new email has been sent.']);
    }

    public function forgot(Request $request)
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => strtolower(trim($request->input('email')))]);
        }
        $data = $request->validate(['email' => ['required', 'email']]);
        try {
            Password::sendResetLink($data);
        } catch (\Throwable $e) {
            report($e);
        }

        return response()->json(['message' => 'If an account exists, you will receive a password reset email.']);
    }

    public function update(Request $request)
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:80'], 'goal' => ['required', Rule::in(['management', 'prevention'])]]);
        $request->user()->update([...$data, 'onboarding_completed_at' => $request->user()->onboarding_completed_at ?? now()]);

        return $this->me($request);
    }

    public function password(Request $request)
    {
        $data = $request->validate(['current_password' => ['required', 'current_password:sanctum'], 'password' => ['required', 'confirmed', PasswordRule::min(10), new PasswordByteLimit]]);
        DB::transaction(function () use ($request, $data) {
            $request->user()->update(['password' => $data['password']]);
            $request->user()->tokens()->delete();
        });

        return response()->noContent();
    }

    public function destroy(Request $request)
    {
        $request->validate(['password' => ['required', 'current_password:sanctum']]);
        DB::transaction(function () use ($request) {
            $user = $request->user();
            $user->tokens()->delete();
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
            DB::table('sessions')->where('user_id', $user->id)->delete();
            $user->delete();
        });

        return response()->noContent();
    }
}
