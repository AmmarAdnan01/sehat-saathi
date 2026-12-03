<?php

use App\Http\Controllers\AccountController as Account;
use App\Http\Controllers\GlucoseController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('register', [Account::class, 'register'])->middleware('throttle:5,1');
    Route::post('login', [Account::class, 'login'])->middleware('throttle:5,1');
    Route::post('forgot-password', [Account::class, 'forgot'])->middleware('throttle:3,1');
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me', [Account::class, 'me']);
        Route::post('logout', [Account::class, 'logout']);
        Route::post('email/verification-notification', [Account::class, 'resend'])->middleware('throttle:3,1');
        Route::delete('account', [Account::class, 'destroy'])->middleware('throttle:5,1');
        Route::middleware('verified')->group(function () {
            Route::get('glucose-readings/changes', [GlucoseController::class, 'index']);
            Route::get('glucose-readings/{uuid}', [GlucoseController::class, 'show']);
            Route::post('glucose-readings', [GlucoseController::class, 'store']);
            Route::put('glucose-readings/{uuid}', [GlucoseController::class, 'update']);
            Route::delete('glucose-readings/{uuid}', [GlucoseController::class, 'destroy']);
            Route::patch('profile', [Account::class, 'update']);
            Route::put('password', [Account::class, 'password'])->middleware('throttle:5,1');
        });
    });
});
