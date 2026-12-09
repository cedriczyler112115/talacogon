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
        Schema::create('permit_application_audits', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('permit_application_id')
                ->constrained('permit_applications')
                ->cascadeOnDelete();
            $table->foreignId('user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->string('user_name');
            $table->unsignedBigInteger('step_id')->nullable();
            $table->string('step_title')->nullable();
            $table->string('field_key', 150);
            $table->string('field_label');
            $table->string('action', 30);
            $table->text('old_value')->nullable();
            $table->text('new_value')->nullable();
            $table->timestamps();

            $table->index(['permit_application_id', 'step_id', 'created_at'], 'permit_audits_app_step_created_idx');
            $table->index(['permit_application_id', 'field_key', 'created_at'], 'permit_audits_app_field_created_idx');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('permit_application_audits');
    }
};
