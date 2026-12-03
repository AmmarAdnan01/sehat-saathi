<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Prevent bcrypt's 72-byte truncation without restricting Unicode passwords. */
class PasswordByteLimit implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (is_string($value) && (strlen($value) > 72 || str_contains($value, "\0"))) {
            $fail('This password is too long or contains an unsupported character. Choose a shorter password.');
        }
    }
}
