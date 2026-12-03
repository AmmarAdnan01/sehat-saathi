<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use RefreshDatabase;

    public function withToken(#[\SensitiveParameter] string $token, string $type = 'Bearer')
    {
        $this->app['auth']->forgetGuards();

        return parent::withToken($token, $type);
    }

    private function account(bool $verified = true): array
    {
        $user = User::factory()->create(['password' => 'long-password', 'email_verified_at' => $verified ? now() : null]);

        return [$user, $user->createToken('test', ['*'], now()->addDays(30))->plainTextToken];
    }

    public function test_registration_sends_verification_and_rejects_duplicates(): void
    {
        Notification::fake();
        $data = ['email' => 'Ali@Example.COM', 'password' => 'long-password', 'password_confirmation' => 'long-password'];
        $response = $this->postJson('/api/v1/register', $data)->assertCreated()->assertJsonPath('user.email', 'ali@example.com');
        $user = User::first();
        $this->assertTrue(Hash::check('long-password', $user->password));
        $this->assertNull($user->email_verified_at);
        Notification::assertSentTo($user, VerifyEmail::class);
        $this->assertNotEmpty($response->json('token'));
        $this->postJson('/api/v1/register', $data)->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_only_verified_accounts_can_complete_profile(): void
    {
        [$user,$token] = $this->account(false);
        $this->withToken($token)->patchJson('/api/v1/profile', ['name' => 'Ali', 'goal' => 'management'])->assertForbidden();
        $link = URL::temporarySignedRoute('verification.verify', now()->addMinutes(60), ['id' => $user->id, 'hash' => sha1($user->email)]);
        $this->get($link)->assertOk()->assertSee('Email verified');
        $this->withToken($token)->patchJson('/api/v1/profile', ['name' => 'Ali', 'goal' => 'management'])->assertOk()->assertJsonPath('user.goal', 'management');
        $this->assertNotNull($user->fresh()->onboarding_completed_at);
    }

    public function test_verification_rejects_tampered_expired_and_wrong_hash_links(): void
    {
        [$user] = $this->account(false);
        $params = ['id' => $user->id, 'hash' => sha1($user->email)];
        $this->get(URL::temporarySignedRoute('verification.verify', now()->subMinute(), $params))->assertForbidden();
        $link = URL::temporarySignedRoute('verification.verify', now()->addHour(), $params);
        $this->get(str_replace($params['hash'], 'bad', $link))->assertForbidden();
        $this->get(URL::temporarySignedRoute('verification.verify', now()->addHour(), ['id' => $user->id, 'hash' => 'bad']))->assertForbidden();
        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_me_is_private_and_tokens_expire(): void
    {
        $this->getJson('/api/v1/me')->assertUnauthorized();
        [$user,$token] = $this->account();
        $this->withToken($token)->getJson('/api/v1/me')->assertOk()->assertJsonPath('user.id', $user->id)->assertJsonMissingPath('user.password');
        $this->travel(31)->days();
        $this->withToken($token)->getJson('/api/v1/me')->assertUnauthorized();
    }

    public function test_login_and_logout_revoke_only_current_session(): void
    {
        [$user,$other] = $this->account();
        $this->postJson('/api/v1/login', ['email' => $user->email, 'password' => 'wrong'])->assertUnprocessable();
        $token = $this->postJson('/api/v1/login', ['email' => $user->email, 'password' => 'long-password'])->assertOk()->json('token');
        $this->withToken($token)->postJson('/api/v1/logout')->assertNoContent();
        $this->withToken($token)->getJson('/api/v1/me')->assertUnauthorized();
        $this->withToken($other)->getJson('/api/v1/me')->assertOk();
    }

    public function test_profile_is_owned_validated_and_cannot_escalate_verification(): void
    {
        [$user,$token] = $this->account();
        $other = User::factory()->create();
        $this->withToken($token)->patchJson('/api/v1/profile', ['name' => 'Ali', 'goal' => 'doctor'])->assertUnprocessable();
        foreach (['management', 'prevention'] as $goal) {
            $this->withToken($token)->patchJson('/api/v1/profile', ['id' => $other->id, 'name' => 'Ali', 'goal' => $goal, 'email' => 'changed@example.com'])->assertOk()->assertJsonPath('user.goal', $goal);
        }
        $this->assertNotEquals('Ali', $other->fresh()->name);
        $this->assertEquals($user->email, $user->fresh()->email);
    }

    public function test_change_password_requires_old_password_and_revokes_all_sessions(): void
    {
        [$user,$token] = $this->account();
        $user->createToken('other');
        $this->withToken($token)->putJson('/api/v1/password', ['current_password' => 'bad', 'password' => 'new-long-password', 'password_confirmation' => 'new-long-password'])->assertUnprocessable();
        $this->withToken($token)->putJson('/api/v1/password', ['current_password' => 'long-password', 'password' => 'new-long-password', 'password_confirmation' => 'new-long-password'])->assertNoContent();
        $this->assertEquals(0, $user->tokens()->count());
        $this->assertTrue(Hash::check('new-long-password', $user->fresh()->password));
    }

    public function test_recovery_is_generic_and_reset_revokes_tokens(): void
    {
        Notification::fake();
        [$user] = $this->account();
        $a = $this->postJson('/api/v1/forgot-password', ['email' => $user->email])->assertOk()->json();
        $b = $this->postJson('/api/v1/forgot-password', ['email' => 'missing@example.com'])->assertOk()->json();
        $this->assertSame($a, $b);
        $token = '';
        Notification::assertSentTo($user, ResetPassword::class, function ($notification) use (&$token) {
            $token = $notification->token;

            return true;
        });
        $this->get('/reset-password/'.$token.'?email='.urlencode($user->email))->assertOk()->assertSee('Choose a new password');
        $data = ['token' => $token, 'email' => $user->email, 'password' => 'reset-password', 'password_confirmation' => 'reset-password'];
        $this->post('/reset-password', $data)->assertOk()->assertSee('Password updated');
        $this->assertEquals(0, $user->tokens()->count());
        $this->assertTrue(Hash::check('reset-password', $user->fresh()->password));
        $this->post('/reset-password', $data)->assertSessionHasErrors('email');
    }

    public function test_resend_is_authenticated_and_rate_limited(): void
    {
        Notification::fake();
        [$user,$token] = $this->account(false);
        $this->postJson('/api/v1/email/verification-notification')->assertUnauthorized();
        for ($i = 0; $i < 3; $i++) {
            $this->withToken($token)->postJson('/api/v1/email/verification-notification')->assertOk();
        }
        $this->withToken($token)->postJson('/api/v1/email/verification-notification')->assertTooManyRequests();
    }

    public function test_deletion_requires_password_and_removes_only_own_data(): void
    {
        [$user,$token] = $this->account();
        $other = User::factory()->create();
        $user->createToken('other');
        DB::table('password_reset_tokens')->insert(['email' => $user->email, 'token' => 'test', 'created_at' => now()]);
        $this->withToken($token)->deleteJson('/api/v1/account', ['password' => 'bad'])->assertUnprocessable();
        $this->withToken($token)->deleteJson('/api/v1/account', ['password' => 'long-password', 'id' => $other->id])->assertNoContent();
        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertDatabaseHas('users', ['id' => $other->id]);
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $user->id]);
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $user->email]);
    }

    public function test_oversized_password_does_not_reach_the_hasher(): void
    {
        $password = str_repeat('é', 40);
        $this->postJson('/api/v1/register', ['email' => 'long@example.com', 'password' => $password, 'password_confirmation' => $password])->assertUnprocessable()->assertJsonValidationErrors('password');
    }

    public function test_verification_mail_uses_configured_host_not_request_host(): void
    {
        Notification::fake();
        $this->withHeaders(['Host' => 'unexpected.example'])->postJson('/api/v1/register', ['email' => 'canonical@example.com', 'password' => 'long-password', 'password_confirmation' => 'long-password'])->assertCreated();
        $user = User::where('email', 'canonical@example.com')->firstOrFail();
        Notification::assertSentTo($user, VerifyEmail::class, function ($notification) use ($user) {
            $url = $notification->toMail($user)->actionUrl;
            $this->assertSame(parse_url(config('app.url'), PHP_URL_HOST), parse_url($url, PHP_URL_HOST));

            return true;
        });
    }
}
