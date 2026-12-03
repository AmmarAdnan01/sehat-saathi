<?php

use App\Models\User;
use App\Rules\PasswordByteLimit;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;

Route::view('/', 'account.message', ['title' => 'Sehat Saathi', 'message' => 'Your everyday health companion. This prototype supports account setup; it does not provide medical advice.']);
Route::view('/privacy', 'account.privacy')->name('privacy');
Route::get('/email/verify/{id}/{hash}', function (Request $request, string $id, string $hash) {
    $user = User::findOrFail($id);
    abort_unless(hash_equals(sha1($user->getEmailForVerification()), $hash), 403);
    if (! $user->hasVerifiedEmail()) {
        $user->markEmailAsVerified();
        event(new Verified($user));
    }

    return view('account.message', ['title' => 'Email verified', 'message' => 'Return to Sehat Saathi and tap “I have verified my email” to continue.']);
})->middleware(['signed', 'throttle:6,1'])->name('verification.verify');
Route::get('/reset-password/{token}', fn (Request $request, string $token) => view('account.reset', ['token' => $token, 'email' => $request->query('email', '')]))->name('password.reset');
Route::post('/reset-password', function (Request $request) {
    $data = $request->validate(['token' => 'required', 'email' => 'required|email', 'password' => ['required', 'confirmed', PasswordRule::min(10), new PasswordByteLimit]]);
    $status = Password::reset($data, function (User $user, string $password) {
        DB::transaction(function () use ($user, $password) {
            $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
            $user->tokens()->delete();
        });
        event(new PasswordReset($user));
    });
    if ($status !== Password::PasswordReset) {
        return back()->withErrors(['email' => __($status)])->withInput($request->only('email'));
    }

    return view('account.message', ['title' => 'Password updated', 'message' => 'Return to Sehat Saathi and sign in with your new password.']);
})->middleware('throttle:5,1')->name('password.update');
