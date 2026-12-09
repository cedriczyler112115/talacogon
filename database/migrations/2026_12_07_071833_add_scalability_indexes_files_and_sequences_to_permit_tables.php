<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('permit_application_sequences', function (Blueprint $table): void {
            $table->string('prefix', 32)->primary();
            $table->unsignedBigInteger('last_sequence')->default(0);
            $table->timestamps();
        });

        Schema::create('permit_application_files', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('permit_application_id')
                ->constrained('permit_applications')
                ->cascadeOnDelete();
            $table->string('field_key');
            $table->string('disk', 50)->default('public');
            $table->string('path');
            $table->string('original_name');
            $table->string('mime_type', 150)->nullable();
            $table->unsignedBigInteger('size')->nullable();
            $table->foreignId('uploaded_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamps();

            $table->unique(['permit_application_id', 'field_key']);
            $table->index(['field_key', 'created_at']);
        });

        Schema::table('permit_applications', function (Blueprint $table): void {
            $table->unsignedSmallInteger('current_step_index')->default(0)->after('status');
            $table->unsignedSmallInteger('current_step_number')->default(1)->after('current_step_index');
            $table->string('current_step_name')->nullable()->after('current_step_number');
            $table->boolean('current_step_completed')->default(false)->after('current_step_name');

            $table->index('status');
            $table->index('permit_type');
            $table->index('construction_barangay');
            $table->index('created_at');
            $table->index('current_step_name');
            $table->index(['status', 'created_at']);
        });

        Schema::table('permit_clients', function (Blueprint $table): void {
            $table->index('last_name');
            $table->index('first_name');
            $table->index('tin');
            $table->index('barangay');
            $table->index('contact_number');
            $table->index(['last_name', 'first_name']);
        });

        $this->backfillSequencesAndFiles();
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('permit_clients', function (Blueprint $table): void {
            $table->dropIndex(['last_name']);
            $table->dropIndex(['first_name']);
            $table->dropIndex(['tin']);
            $table->dropIndex(['barangay']);
            $table->dropIndex(['contact_number']);
            $table->dropIndex(['last_name', 'first_name']);
        });

        Schema::table('permit_applications', function (Blueprint $table): void {
            $table->dropIndex(['status']);
            $table->dropIndex(['permit_type']);
            $table->dropIndex(['construction_barangay']);
            $table->dropIndex(['created_at']);
            $table->dropIndex(['current_step_name']);
            $table->dropIndex(['status', 'created_at']);

            $table->dropColumn([
                'current_step_index',
                'current_step_number',
                'current_step_name',
                'current_step_completed',
            ]);
        });

        Schema::dropIfExists('permit_application_files');
        Schema::dropIfExists('permit_application_sequences');
    }

    /**
     * Backfill atomic sequence counters and uploaded file rows for existing permit applications.
     */
    private function backfillSequencesAndFiles(): void
    {
        $maxByPrefix = [];
        $now = now();

        DB::table('permit_applications')
            ->select(['id', 'application_number', 'wizard_data', 'created_by'])
            ->orderBy('id')
            ->chunkById(200, function ($applications) use (&$maxByPrefix, $now): void {
                $fileRows = [];

                foreach ($applications as $application) {
                    if (is_string($application->application_number) && str_contains($application->application_number, '-')) {
                        $dashPos = strrpos($application->application_number, '-');
                        if ($dashPos !== false) {
                            $prefix = substr($application->application_number, 0, $dashPos + 1);
                            $suffix = substr($application->application_number, $dashPos + 1);

                            if ($prefix !== '' && ctype_digit($suffix)) {
                                $maxByPrefix[$prefix] = max($maxByPrefix[$prefix] ?? 0, (int) $suffix);
                            }
                        }
                    }

                    $wizardData = is_string($application->wizard_data)
                        ? json_decode($application->wizard_data, true)
                        : $application->wizard_data;

                    if (! is_array($wizardData)) {
                        continue;
                    }

                    foreach ($wizardData as $fieldKey => $value) {
                        if (! is_array($value) || empty($value['path'])) {
                            continue;
                        }

                        $fileRows[] = [
                            'permit_application_id' => $application->id,
                            'field_key' => (string) $fieldKey,
                            'disk' => 'public',
                            'path' => (string) $value['path'],
                            'original_name' => (string) ($value['name'] ?? basename((string) $value['path'])),
                            'mime_type' => isset($value['mime_type']) ? (string) $value['mime_type'] : null,
                            'size' => isset($value['size']) ? (int) $value['size'] : null,
                            'uploaded_by' => $application->created_by,
                            'created_at' => $now,
                            'updated_at' => $now,
                        ];
                    }
                }

                if ($fileRows !== []) {
                    DB::table('permit_application_files')->upsert(
                        $fileRows,
                        ['permit_application_id', 'field_key'],
                        ['path', 'original_name', 'mime_type', 'size', 'updated_at'],
                    );
                }
            });

        if ($maxByPrefix !== []) {
            $sequenceRows = [];
            foreach ($maxByPrefix as $prefix => $lastSequence) {
                $sequenceRows[] = [
                    'prefix' => $prefix,
                    'last_sequence' => $lastSequence,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            DB::table('permit_application_sequences')->upsert(
                $sequenceRows,
                ['prefix'],
                ['last_sequence', 'updated_at'],
            );
        }
    }
};
