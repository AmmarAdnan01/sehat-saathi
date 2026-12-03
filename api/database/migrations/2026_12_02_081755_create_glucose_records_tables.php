<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('glucose_readings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->uuid('uuid');
            $table->decimal('value', 12, 3);
            $table->string('unit', 8);
            $table->dateTime('measured_at');
            $table->smallInteger('timezone_offset');
            $table->string('context', 30)->nullable();
            $table->text('note')->nullable();
            $table->unsignedInteger('revision')->default(1);
            $table->uuid('operation_id');
            $table->boolean('deleted')->default(false);
            $table->timestamps();
            $table->unique(['user_id', 'uuid']);
        });
        Schema::create('glucose_changes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->json('record');
            $table->index(['user_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('glucose_changes');
        Schema::dropIfExists('glucose_readings');
    }
};
