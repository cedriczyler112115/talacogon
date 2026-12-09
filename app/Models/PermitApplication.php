<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Database\Factories\PermitApplicationFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

class PermitApplication extends Model
{
    /** @use HasFactory<PermitApplicationFactory> */
    use HasFactory, HasUuids;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'permit_client_id',
        'application_number',
        'project_title',
        'permit_type',
        'scope_of_work',
        'occupancy_type',
        'wizard_data',
        'lot_no',
        'blk_no',
        'tct_no',
        'tax_dec_no',
        'construction_street',
        'construction_barangay',
        'construction_city_municipality',
        'construction_province',
        'construction_latitude',
        'construction_longitude',
        'status',
        'current_step_index',
        'current_step_number',
        'current_step_name',
        'current_step_completed',
        'created_by',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'wizard_data' => 'array',
            'construction_latitude' => 'float',
            'construction_longitude' => 'float',
            'current_step_index' => 'integer',
            'current_step_number' => 'integer',
            'current_step_completed' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (PermitApplication $application): void {
            if (
                $application->isDirty(['permit_type', 'construction_barangay', 'wizard_data'])
                || $application->current_step_name === null
            ) {
                $application->applyResolvedStepAttributes();
            }
        });

        static::saved(function (PermitApplication $application): void {
            if ($application->wasRecentlyCreated || $application->wasChanged('application_number')) {
                $application->syncSequenceHighWaterMark();
            }
        });
    }

    /**
     * Get the client associated with this permit application.
     */
    public function client(): BelongsTo
    {
        return $this->belongsTo(PermitClient::class, 'permit_client_id');
    }

    /**
     * Get the user who filed this permit application.
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get the uploaded files associated with this permit application.
     */
    public function files(): HasMany
    {
        return $this->hasMany(PermitApplicationFile::class, 'permit_application_id');
    }

    /**
     * Get chronological audit trail entries for this permit application.
     */
    public function audits(): HasMany
    {
        return $this->hasMany(PermitApplicationAudit::class, 'permit_application_id')
            ->orderByDesc('created_at')
            ->orderByDesc('id');
    }

    /**
     * Compute and assign denormalized current wizard step columns for fast index queries.
     */
    public function applyResolvedStepAttributes(?LibPermitType $permitType = null): void
    {
        $stepInfo = $this->resolveCurrentStep($permitType);

        $this->current_step_index = $stepInfo['index'];
        $this->current_step_number = $stepInfo['number'];
        $this->current_step_name = $stepInfo['name'];
        $this->current_step_completed = $stepInfo['completed'];
    }

    /**
     * Batch-refresh cached step tracking columns for applications matching a permit type.
     */
    public static function syncStepTrackingForPermitType(LibPermitType $permitType): void
    {
        $permitType->loadMissing('activeWizardSteps.fields');

        self::query()
            ->where('permit_type', $permitType->name)
            ->orderBy('id')
            ->chunkById(200, function ($applications) use ($permitType): void {
                foreach ($applications as $application) {
                    $application->applyResolvedStepAttributes($permitType);
                    $application->saveQuietly();
                }
            });
    }

    /**
     * Persist a permit application with a conflict-safe generated application number.
     *
     * @param  array<string, mixed>  $attributes
     */
    public static function createWithApplicationNumber(array $attributes, ?CarbonInterface $date = null): self
    {
        $attempts = 0;
        $permitType = isset($attributes['permit_type']) ? (string) $attributes['permit_type'] : null;

        while (true) {
            try {
                return DB::transaction(function () use ($attributes, $permitType, $date): self {
                    return self::query()->create([
                        ...$attributes,
                        'application_number' => self::nextApplicationNumber($permitType, $date, true),
                    ]);
                });
            } catch (QueryException $exception) {
                $attempts++;

                if ($attempts >= 5 || ! self::isUniqueConstraintViolation($exception)) {
                    throw $exception;
                }
            }
        }
    }

    /**
     * Generate the next application number formatted as [permittype][yy][mm]-[sequence].
     */
    public static function generateApplicationNumber(?string $permitType = null, ?CarbonInterface $date = null): string
    {
        return self::nextApplicationNumber($permitType, $date, false);
    }

    /**
     * Resolve (and optionally reserve atomically) the next sequence-based application number.
     */
    private static function nextApplicationNumber(
        ?string $permitType,
        ?CarbonInterface $date,
        bool $reserveSequence,
    ): string {
        $code = self::resolvePermitTypeCode($permitType);
        $prefix = $code.($date ?? now())->format('ym').'-';

        if (! $reserveSequence) {
            $storedSequence = (int) (DB::table('permit_application_sequences')
                ->where('prefix', $prefix)
                ->value('last_sequence') ?? 0);

            $baseSequence = max($storedSequence, self::resolveMaxSequenceFromApplications($prefix));

            return self::findAvailableCandidate($prefix, $baseSequence + 1)['candidate'];
        }

        $now = now();
        $sequenceRow = DB::table('permit_application_sequences')
            ->where('prefix', $prefix)
            ->lockForUpdate()
            ->first();

        if (! $sequenceRow) {
            $initialSequence = self::resolveMaxSequenceFromApplications($prefix);

            try {
                DB::table('permit_application_sequences')->insert([
                    'prefix' => $prefix,
                    'last_sequence' => $initialSequence,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            } catch (QueryException $exception) {
                if (! self::isUniqueConstraintViolation($exception)) {
                    throw $exception;
                }
            }

            $sequenceRow = DB::table('permit_application_sequences')
                ->where('prefix', $prefix)
                ->lockForUpdate()
                ->first();
        }

        $startSequence = ((int) ($sequenceRow->last_sequence ?? 0)) + 1;
        ['candidate' => $candidate, 'sequence' => $allocatedSequence] = self::findAvailableCandidate($prefix, $startSequence);

        DB::table('permit_application_sequences')
            ->where('prefix', $prefix)
            ->update([
                'last_sequence' => $allocatedSequence,
                'updated_at' => $now,
            ]);

        return $candidate;
    }

    /**
     * Compute the highest existing numeric sequence suffix for a prefix.
     */
    private static function resolveMaxSequenceFromApplications(string $prefix): int
    {
        $existingNumbers = self::query()
            ->where('application_number', 'like', $prefix.'%')
            ->pluck('application_number');

        $maxSequence = 0;

        foreach ($existingNumbers as $existingNumber) {
            $suffix = substr($existingNumber, strlen($prefix));

            if (ctype_digit($suffix)) {
                $maxSequence = max($maxSequence, (int) $suffix);
            }
        }

        return $maxSequence;
    }

    /**
     * Advance sequence number until an unused application_number candidate is found.
     *
     * @return array{candidate: string, sequence: int}
     */
    private static function findAvailableCandidate(string $prefix, int $startSequence): array
    {
        $nextSequence = $startSequence;

        do {
            $sequence = $nextSequence;
            $candidate = $prefix.$sequence;
            $nextSequence++;
        } while (self::query()->where('application_number', $candidate)->exists());

        return [
            'candidate' => $candidate,
            'sequence' => $sequence,
        ];
    }

    /**
     * Resolve the uppercase alphanumeric code for the selected permit type.
     */
    private static function resolvePermitTypeCode(?string $permitType): string
    {
        $trimmed = trim((string) $permitType);

        if ($trimmed !== '') {
            $libraryCode = LibPermitType::query()
                ->where('name', $trimmed)
                ->value('code');

            $cleanedCode = preg_replace('/[^A-Za-z0-9]/', '', strtoupper((string) $libraryCode));

            if ($cleanedCode !== null && $cleanedCode !== '') {
                return $cleanedCode;
            }

            $words = preg_split('/\s+/', $trimmed) ?: [];
            $initials = '';

            foreach ($words as $word) {
                $alnum = preg_replace('/[^A-Za-z0-9]/', '', $word);
                if ($alnum !== null && $alnum !== '') {
                    $initials .= strtoupper($alnum[0]);
                }
            }

            if ($initials !== '') {
                return $initials;
            }
        }

        return 'APP';
    }

    /**
     * Resolve the current step index, display name, and completion state for this application.
     *
     * @return array{index: int, number: int, name: string, completed: bool}
     */
    public function resolveCurrentStep(?LibPermitType $permitType = null): array
    {
        $resolvedPermitType = $permitType ?? LibPermitType::query()
            ->where('name', (string) $this->permit_type)
            ->with('activeWizardSteps.fields')
            ->first();

        $wizardData = is_array($this->wizard_data) ? $this->wizard_data : [];
        $steps = $resolvedPermitType?->activeWizardSteps ?? collect();

        foreach ($steps->values() as $idx => $step) {
            $stepNumber = $idx + 1;

            foreach ($step->fields as $field) {
                if (! $field->is_required) {
                    continue;
                }

                $key = $field->field_key;
                $value = $wizardData[$key] ?? null;

                $isMissing = match ($field->field_type) {
                    'file' => ! (is_array($value) && ! empty($value['path'])),
                    'checkbox' => ! filter_var($value, FILTER_VALIDATE_BOOLEAN),
                    default => $value === null || trim((string) $value) === '',
                };

                if ($isMissing) {
                    return [
                        'index' => $idx,
                        'number' => $stepNumber,
                        'name' => $step->title,
                        'completed' => false,
                    ];
                }
            }
        }

        if ($steps->isNotEmpty()) {
            $lastStep = $steps->last();

            return [
                'index' => $steps->count() - 1,
                'number' => $steps->count(),
                'name' => $lastStep->title,
                'completed' => true,
            ];
        }

        return [
            'index' => 0,
            'number' => 1,
            'name' => '',
            'completed' => trim((string) $this->permit_type) !== '' && trim((string) $this->construction_barangay) !== '',
        ];
    }

    /**
     * Determine whether this permit application has reached a completed status.
     */
    public function isCompleted(): bool
    {
        return str_starts_with(strtolower(trim((string) $this->status)), 'completed');
    }

    /**
     * Determine whether the given user can modify this permit application.
     */
    public function canBeModifiedBy(?User $user): bool
    {
        if ($user?->isAdmin()) {
            return true;
        }

        return ! $this->isCompleted();
    }

    /**
     * Ensure permit_application_sequences reflects manually assigned application numbers.
     */
    private function syncSequenceHighWaterMark(): void
    {
        $number = (string) $this->application_number;
        $dashPos = strrpos($number, '-');

        if ($dashPos === false) {
            return;
        }

        $prefix = substr($number, 0, $dashPos + 1);
        $suffix = substr($number, $dashPos + 1);

        if ($prefix === '' || ! ctype_digit($suffix)) {
            return;
        }

        $sequence = (int) $suffix;
        $existing = DB::table('permit_application_sequences')
            ->where('prefix', $prefix)
            ->value('last_sequence');

        if ($existing === null) {
            $now = now();
            DB::table('permit_application_sequences')->upsert(
                [[
                    'prefix' => $prefix,
                    'last_sequence' => $sequence,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]],
                ['prefix'],
                ['last_sequence', 'updated_at'],
            );

            return;
        }

        if ((int) $existing < $sequence) {
            DB::table('permit_application_sequences')
                ->where('prefix', $prefix)
                ->where('last_sequence', '<', $sequence)
                ->update([
                    'last_sequence' => $sequence,
                    'updated_at' => now(),
                ]);
        }
    }

    /**
     * Determine whether the database exception is a unique constraint violation.
     */
    private static function isUniqueConstraintViolation(QueryException $exception): bool
    {
        $sqlState = (string) ($exception->errorInfo[0] ?? $exception->getCode());

        return in_array($sqlState, ['23000', '23505'], true);
    }
}
