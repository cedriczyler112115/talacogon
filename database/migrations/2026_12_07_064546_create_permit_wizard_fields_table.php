<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('permit_wizard_fields', function (Blueprint $table) {
            $table->id();
            $table->foreignId('permit_wizard_step_id')->constrained('permit_wizard_steps')->cascadeOnDelete();
            $table->string('label');
            $table->string('field_key');
            $table->string('field_type', 50);
            $table->json('options')->nullable();
            $table->string('placeholder')->nullable();
            $table->boolean('is_required')->default(false);
            $table->integer('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['permit_wizard_step_id', 'field_key']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('permit_wizard_fields');
    }
};
