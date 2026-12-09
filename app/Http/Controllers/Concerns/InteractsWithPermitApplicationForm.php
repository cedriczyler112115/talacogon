<?php

namespace App\Http\Controllers\Concerns;

use App\Models\LibBarangay;
use App\Models\LibOccupancyType;
use App\Models\LibPermitStatus;
use App\Models\LibPermitType;
use App\Models\LibScopeOfWork;
use App\Models\PermitApplication;
use App\Models\PermitApplicationAudit;
use App\Models\PermitApplicationFile;
use App\Models\PermitWizardStep;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

trait InteractsWithPermitApplicationForm
{
    /**
     * Load active lookup options and dynamic wizard configurations for the application form.
     *
     * @return array<string, mixed>
     */
    protected function formLookupProps(): array
    {
        return [
            'barangays' => LibBarangay::query()
                ->orderBy('name')
                ->get(['id', 'name', 'center', 'coordinates', 'color']),
            'permitTypes' => LibPermitType::query()
                ->activeOrdered()
                ->with('activeWizardSteps.fields')
                ->get(['id', 'code', 'name']),
            'scopeOfWorks' => LibScopeOfWork::query()
                ->activeOrdered()
                ->get(['id', 'name']),
            'occupancyTypes' => LibOccupancyType::query()
                ->activeOrdered()
                ->get(['id', 'name']),
            'permitStatuses' => LibPermitStatus::query()
                ->activeOrdered()
                ->get(['id', 'name', 'color']),
        ];
    }

    /**
     * Merge normalized permit_application_files records with wizard_data for UI consumption.
     *
     * @return array<string, mixed>
     */
    protected function mergedWizardDataWithFiles(PermitApplication $application): array
    {
        $wizardData = is_array($application->wizard_data) ? $application->wizard_data : [];

        foreach ($application->files as $file) {
            $wizardData[$file->field_key] = $file->toWizardPayload();
        }

        return $wizardData;
    }

    /**
     * Build sanitized wizard_data payload and track uploaded/removed file metadata.
     *
     * @return array{
     *     wizard_data: array<string, mixed>,
     *     uploaded_files: array<string, array{disk: string, path: string, original_name: string, mime_type: ?string, size: ?int}>,
     *     removed_keys: list<string>
     * }
     */
    protected function resolveWizardDataAndFiles(Request $request, ?PermitApplication $existing = null): array
    {
        $permitType = LibPermitType::query()
            ->where('name', (string) $request->input('permit_type', ''))
            ->with('activeWizardSteps.fields')
            ->first();

        if (! $permitType) {
            return [
                'wizard_data' => [],
                'uploaded_files' => [],
                'removed_keys' => [],
            ];
        }

        $existingData = $existing ? $this->mergedWizardDataWithFiles($existing) : [];
        $resolved = [];
        $uploadedFiles = [];
        $removedKeys = [];
        $uploadDirectory = 'permit-applications/'.now()->format('Y/m');

        foreach ($permitType->activeWizardSteps as $step) {
            foreach ($step->fields as $field) {
                $key = $field->field_key;

                if ($field->field_type === 'file') {
                    $existingFile = is_array($existingData[$key] ?? null) ? $existingData[$key] : null;

                    if ($request->hasFile("wizard_files.{$key}")) {
                        if (! empty($existingFile['path'])) {
                            $this->deleteStoredWizardFile((string) $existingFile['path']);
                        }

                        $file = $request->file("wizard_files.{$key}");
                        $path = $file->store($uploadDirectory, 'public');
                        $originalName = $file->getClientOriginalName();
                        $mimeType = $file->getClientMimeType();
                        $size = $file->getSize() !== false ? (int) $file->getSize() : null;

                        $resolved[$key] = [
                            'path' => $path,
                            'name' => $originalName,
                            'url' => '/storage/'.ltrim($path, '/'),
                            'mime_type' => $mimeType,
                            'size' => $size,
                        ];

                        $uploadedFiles[$key] = [
                            'disk' => 'public',
                            'path' => $path,
                            'original_name' => $originalName,
                            'mime_type' => $mimeType,
                            'size' => $size,
                        ];
                    } elseif ($request->boolean("wizard_removed_files.{$key}")) {
                        if (! empty($existingFile['path'])) {
                            $this->deleteStoredWizardFile((string) $existingFile['path']);
                        }

                        $resolved[$key] = null;
                        $removedKeys[] = $key;
                    } elseif ($existingFile !== null) {
                        $resolved[$key] = $existingFile;
                    }

                    continue;
                }

                if ($field->field_type === 'checkbox') {
                    $resolved[$key] = $request->boolean("wizard_data.{$key}");

                    continue;
                }

                $value = $request->input("wizard_data.{$key}");
                if ($value !== null && $value !== '') {
                    $resolved[$key] = $value;
                }
            }
        }

        return [
            'wizard_data' => $resolved,
            'uploaded_files' => $uploadedFiles,
            'removed_keys' => $removedKeys,
        ];
    }

    /**
     * Resolve and merge wizard_data + uploaded/removed files for a single wizard step.
     *
     * @return array{
     *     wizard_data: array<string, mixed>,
     *     uploaded_files: array<string, array{disk: string, path: string, original_name: string, mime_type: ?string, size: ?int}>,
     *     removed_keys: list<string>
     * }
     */
    protected function resolveSingleStepWizardDataAndFiles(
        Request $request,
        PermitApplication $existing,
        PermitWizardStep $step,
    ): array {
        $step->loadMissing('fields');
        $resolved = $this->mergedWizardDataWithFiles($existing);
        $uploadedFiles = [];
        $removedKeys = [];
        $folder = 'permit-applications/'.now()->format('Y/m');

        foreach ($step->fields as $field) {
            $key = $field->field_key;
            $existingFile = is_array($resolved[$key] ?? null) ? $resolved[$key] : null;

            if ($field->field_type === 'file') {
                if ($request->hasFile("wizard_files.{$key}")) {
                    if (! empty($existingFile['path'])) {
                        $this->deleteStoredWizardFile((string) $existingFile['path']);
                    }

                    $uploadedFile = $request->file("wizard_files.{$key}");
                    $path = $uploadedFile->store($folder, 'public');
                    $originalName = $uploadedFile->getClientOriginalName();
                    $mimeType = $uploadedFile->getClientMimeType() ?: $uploadedFile->getMimeType();
                    $size = $uploadedFile->getSize();

                    $resolved[$key] = [
                        'path' => $path,
                        'name' => $originalName,
                        'url' => '/storage/'.ltrim($path, '/'),
                        'mime_type' => $mimeType,
                        'size' => $size,
                    ];

                    $uploadedFiles[$key] = [
                        'disk' => 'public',
                        'path' => $path,
                        'original_name' => $originalName,
                        'mime_type' => $mimeType,
                        'size' => $size,
                    ];
                } elseif ($request->boolean("wizard_removed_files.{$key}")) {
                    if (! empty($existingFile['path'])) {
                        $this->deleteStoredWizardFile((string) $existingFile['path']);
                    }

                    unset($resolved[$key]);
                    $removedKeys[] = $key;
                }

                continue;
            }

            if ($field->field_type === 'checkbox') {
                $resolved[$key] = $request->boolean("wizard_data.{$key}");

                continue;
            }

            $value = $request->input("wizard_data.{$key}");
            if ($value !== null && $value !== '') {
                $resolved[$key] = $value;
            } else {
                unset($resolved[$key]);
            }
        }

        return [
            'wizard_data' => $resolved,
            'uploaded_files' => $uploadedFiles,
            'removed_keys' => $removedKeys,
        ];
    }

    /**
     * Persist uploaded/removed wizard file records into permit_application_files.
     *
     * @param  array<string, array{disk: string, path: string, original_name: string, mime_type: ?string, size: ?int}>  $uploadedFiles
     * @param  list<string>  $removedKeys
     */
    protected function persistApplicationFiles(
        PermitApplication $application,
        array $uploadedFiles,
        array $removedKeys,
        ?string $uploadedBy,
    ): void {
        if ($removedKeys !== []) {
            $application->files()->whereIn('field_key', $removedKeys)->delete();
        }

        foreach ($uploadedFiles as $fieldKey => $metadata) {
            PermitApplicationFile::query()->updateOrCreate(
                [
                    'permit_application_id' => $application->id,
                    'field_key' => $fieldKey,
                ],
                [
                    'disk' => $metadata['disk'],
                    'path' => $metadata['path'],
                    'original_name' => $metadata['original_name'],
                    'mime_type' => $metadata['mime_type'],
                    'size' => $metadata['size'],
                    'uploaded_by' => $uploadedBy,
                ],
            );
        }
    }

    /**
     * Delete a stored wizard file from the public disk if present.
     */
    protected function deleteStoredWizardFile(string $path): void
    {
        if ($path !== '' && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }

    /**
     * @return array<string, string>
     */
    protected function baseAuditFieldLabels(): array
    {
        return [
            'project_title' => 'Project Title',
            'permit_type' => 'Permit Type',
            'scope_of_work' => 'Scope of Work',
            'occupancy_type' => 'Occupancy Type',
            'status' => 'Status',
            'lot_no' => 'Lot No.',
            'blk_no' => 'Blk No.',
            'tct_no' => 'TCT No.',
            'tax_dec_no' => 'Tax Dec No.',
            'construction_street' => 'Street / Purok',
            'construction_barangay' => 'Barangay',
            'construction_latitude' => 'Latitude',
            'construction_longitude' => 'Longitude',
        ];
    }

    /**
     * Capture a comparable string snapshot of base application fields.
     *
     * @return array<string, ?string>
     */
    protected function snapshotBaseFields(PermitApplication $application): array
    {
        $snapshot = [];

        foreach (array_keys($this->baseAuditFieldLabels()) as $key) {
            $value = $application->getAttribute($key);
            $snapshot[$key] = $this->normalizeAuditScalar($value);
        }

        return $snapshot;
    }

    /**
     * Record initial audit trail rows when creating a permit application.
     *
     * @param  array{wizard_data: array<string, mixed>, uploaded_files: array<string, array{disk: string, path: string, original_name: string, mime_type: ?string, size: ?int}>, removed_keys: list<string>}  $resolved
     */
    protected function recordCreateAudits(
        PermitApplication $application,
        array $resolved,
        ?User $user,
    ): void {
        $userId = $user?->id;
        $userName = $user?->name ?? 'System';
        $now = now();
        $rows = [];

        foreach ($this->baseAuditFieldLabels() as $key => $label) {
            $newValue = $this->normalizeAuditScalar($application->getAttribute($key));

            if ($newValue === null) {
                continue;
            }

            $rows[] = [
                'permit_application_id' => $application->id,
                'user_id' => $userId,
                'user_name' => $userName,
                'step_id' => null,
                'step_title' => 'Application & Location',
                'field_key' => $key,
                'field_label' => $label,
                'action' => 'created',
                'old_value' => null,
                'new_value' => $newValue,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        $permitType = LibPermitType::query()
            ->where('name', $application->permit_type)
            ->with('activeWizardSteps.fields')
            ->first();

        if ($permitType) {
            foreach ($permitType->activeWizardSteps as $step) {
                foreach ($step->fields as $field) {
                    $key = $field->field_key;

                    if ($field->field_type === 'file') {
                        if (isset($resolved['uploaded_files'][$key])) {
                            $rows[] = [
                                'permit_application_id' => $application->id,
                                'user_id' => $userId,
                                'user_name' => $userName,
                                'step_id' => $step->id,
                                'step_title' => $step->title,
                                'field_key' => $key,
                                'field_label' => $field->label,
                                'action' => 'uploaded',
                                'old_value' => null,
                                'new_value' => $resolved['uploaded_files'][$key]['original_name'],
                                'created_at' => $now,
                                'updated_at' => $now,
                            ];
                        }

                        continue;
                    }

                    $rawValue = $resolved['wizard_data'][$key] ?? null;
                    $newValue = $field->field_type === 'checkbox'
                        ? ($rawValue ? 'Yes' : null)
                        : $this->normalizeAuditScalar($rawValue);

                    if ($newValue !== null) {
                        $rows[] = [
                            'permit_application_id' => $application->id,
                            'user_id' => $userId,
                            'user_name' => $userName,
                            'step_id' => $step->id,
                            'step_title' => $step->title,
                            'field_key' => $key,
                            'field_label' => $field->label,
                            'action' => 'created',
                            'old_value' => null,
                            'new_value' => $newValue,
                            'created_at' => $now,
                            'updated_at' => $now,
                        ];
                    }
                }
            }
        }

        if ($rows !== []) {
            $rows = array_map(
                fn (array $row): array => ['id' => (string) Str::uuid7(), ...$row],
                $rows,
            );
            PermitApplicationAudit::query()->insert($rows);
        }
    }

    /**
     * Record per-field audit trail rows for base and dynamic wizard changes on update.
     *
     * @param  array<string, ?string>  $beforeBase
     * @param  array<string, mixed>  $beforeWizard
     * @param  array{wizard_data: array<string, mixed>, uploaded_files: array<string, array{disk: string, path: string, original_name: string, mime_type: ?string, size: ?int}>, removed_keys: list<string>}  $resolved
     */
    protected function recordUpdateAudits(
        PermitApplication $application,
        array $beforeBase,
        array $beforeWizard,
        array $resolved,
        ?User $user,
    ): void {
        $userId = $user?->id;
        $userName = $user?->name ?? 'System';
        $now = now();
        $rows = [];
        $afterBase = $this->snapshotBaseFields($application);

        foreach ($this->baseAuditFieldLabels() as $key => $label) {
            $oldValue = $beforeBase[$key] ?? null;
            $newValue = $afterBase[$key] ?? null;

            if ($oldValue === $newValue) {
                continue;
            }

            $rows[] = [
                'permit_application_id' => $application->id,
                'user_id' => $userId,
                'user_name' => $userName,
                'step_id' => null,
                'step_title' => 'Application & Location',
                'field_key' => $key,
                'field_label' => $label,
                'action' => 'updated',
                'old_value' => $oldValue,
                'new_value' => $newValue,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        $permitType = LibPermitType::query()
            ->where('name', $application->permit_type)
            ->with('activeWizardSteps.fields')
            ->first();

        if ($permitType) {
            $afterWizard = $resolved['wizard_data'];

            foreach ($permitType->activeWizardSteps as $step) {
                foreach ($step->fields as $field) {
                    $key = $field->field_key;

                    if ($field->field_type === 'file') {
                        $beforeFile = $beforeWizard[$key] ?? null;
                        $oldFileName = is_array($beforeFile) ? ($beforeFile['name'] ?? null) : null;

                        if (isset($resolved['uploaded_files'][$key])) {
                            $rows[] = [
                                'permit_application_id' => $application->id,
                                'user_id' => $userId,
                                'user_name' => $userName,
                                'step_id' => $step->id,
                                'step_title' => $step->title,
                                'field_key' => $key,
                                'field_label' => $field->label,
                                'action' => 'uploaded',
                                'old_value' => $oldFileName,
                                'new_value' => $resolved['uploaded_files'][$key]['original_name'],
                                'created_at' => $now,
                                'updated_at' => $now,
                            ];
                        } elseif (in_array($key, $resolved['removed_keys'], true) && $oldFileName !== null) {
                            $rows[] = [
                                'permit_application_id' => $application->id,
                                'user_id' => $userId,
                                'user_name' => $userName,
                                'step_id' => $step->id,
                                'step_title' => $step->title,
                                'field_key' => $key,
                                'field_label' => $field->label,
                                'action' => 'removed',
                                'old_value' => $oldFileName,
                                'new_value' => null,
                                'created_at' => $now,
                                'updated_at' => $now,
                            ];
                        }

                        continue;
                    }

                    $oldRaw = $beforeWizard[$key] ?? null;
                    $newRaw = $afterWizard[$key] ?? null;

                    if ($field->field_type === 'checkbox') {
                        $oldValue = $oldRaw ? 'Yes' : 'No';
                        $newValue = $newRaw ? 'Yes' : 'No';
                    } else {
                        $oldValue = $this->normalizeAuditScalar($oldRaw);
                        $newValue = $this->normalizeAuditScalar($newRaw);
                    }

                    if ($oldValue === $newValue) {
                        continue;
                    }

                    $rows[] = [
                        'permit_application_id' => $application->id,
                        'user_id' => $userId,
                        'user_name' => $userName,
                        'step_id' => $step->id,
                        'step_title' => $step->title,
                        'field_key' => $key,
                        'field_label' => $field->label,
                        'action' => 'updated',
                        'old_value' => $oldValue,
                        'new_value' => $newValue,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }
            }
        }

        if ($rows !== []) {
            $rows = array_map(
                fn (array $row): array => ['id' => (string) Str::uuid7(), ...$row],
                $rows,
            );
            PermitApplicationAudit::query()->insert($rows);
        }
    }

    /**
     * Record audit trail rows for a single wizard step save.
     *
     * @param  array<string, mixed>  $beforeWizard
     * @param  array{wizard_data: array<string, mixed>, uploaded_files: array<string, array{disk: string, path: string, original_name: string, mime_type: ?string, size: ?int}>, removed_keys: list<string>}  $resolved
     */
    protected function recordStepUpdateAudits(
        PermitApplication $application,
        PermitWizardStep $step,
        array $beforeWizard,
        array $resolved,
        ?User $user,
    ): void {
        $step->loadMissing('fields');
        $userId = $user?->id;
        $userName = $user?->name ?? 'System';
        $now = now();
        $rows = [];
        $afterWizard = $resolved['wizard_data'];

        foreach ($step->fields as $field) {
            $key = $field->field_key;

            if ($field->field_type === 'file') {
                $beforeFile = $beforeWizard[$key] ?? null;
                $oldFileName = is_array($beforeFile) ? ($beforeFile['name'] ?? null) : null;

                if (isset($resolved['uploaded_files'][$key])) {
                    $rows[] = [
                        'permit_application_id' => $application->id,
                        'user_id' => $userId,
                        'user_name' => $userName,
                        'step_id' => $step->id,
                        'step_title' => $step->title,
                        'field_key' => $key,
                        'field_label' => $field->label,
                        'action' => 'uploaded',
                        'old_value' => $oldFileName,
                        'new_value' => $resolved['uploaded_files'][$key]['original_name'],
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                } elseif (in_array($key, $resolved['removed_keys'], true) && $oldFileName !== null) {
                    $rows[] = [
                        'permit_application_id' => $application->id,
                        'user_id' => $userId,
                        'user_name' => $userName,
                        'step_id' => $step->id,
                        'step_title' => $step->title,
                        'field_key' => $key,
                        'field_label' => $field->label,
                        'action' => 'removed',
                        'old_value' => $oldFileName,
                        'new_value' => null,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }

                continue;
            }

            $oldRaw = $beforeWizard[$key] ?? null;
            $newRaw = $afterWizard[$key] ?? null;

            if ($field->field_type === 'checkbox') {
                $oldValue = $oldRaw ? 'Yes' : 'No';
                $newValue = $newRaw ? 'Yes' : 'No';
            } else {
                $oldValue = $this->normalizeAuditScalar($oldRaw);
                $newValue = $this->normalizeAuditScalar($newRaw);
            }

            if ($oldValue === $newValue) {
                continue;
            }

            $rows[] = [
                'permit_application_id' => $application->id,
                'user_id' => $userId,
                'user_name' => $userName,
                'step_id' => $step->id,
                'step_title' => $step->title,
                'field_key' => $key,
                'field_label' => $field->label,
                'action' => 'updated',
                'old_value' => $oldValue,
                'new_value' => $newValue,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        if ($rows !== []) {
            $rows = array_map(
                fn (array $row): array => ['id' => (string) Str::uuid7(), ...$row],
                $rows,
            );
            PermitApplicationAudit::query()->insert($rows);
        }
    }

    /**
     * Build step-level, field-level, and chronological audit props for the UI.
     *
     * @return array{
     *     fieldAuditMap: array<string, array{user_name: string, action: string, updated_at: ?string, old_value: ?string, new_value: ?string}>,
     *     stepAuditMap: array<string, array{user_name: string, action: string, updated_at: ?string}>,
     *     auditLogs: list<array<string, mixed>>
     * }
     */
    protected function auditTrailProps(PermitApplication $application): array
    {
        $application->loadMissing(['creator:id,name', 'files.uploader:id,name', 'audits']);

        $fieldAuditMap = [];
        $stepAuditMap = [];

        foreach ($application->audits as $audit) {
            if (! array_key_exists($audit->field_key, $fieldAuditMap)) {
                $fieldAuditMap[$audit->field_key] = [
                    'user_name' => $audit->user_name,
                    'action' => $audit->action,
                    'updated_at' => $audit->created_at?->toDateTimeString(),
                    'old_value' => $audit->old_value,
                    'new_value' => $audit->new_value,
                ];
            }

            $stepKey = $audit->step_id !== null ? (string) $audit->step_id : 'base';
            if (! array_key_exists($stepKey, $stepAuditMap)) {
                $stepAuditMap[$stepKey] = [
                    'user_name' => $audit->user_name,
                    'action' => $audit->action,
                    'updated_at' => $audit->created_at?->toDateTimeString(),
                ];
            }
        }

        foreach ($application->files as $file) {
            if (! array_key_exists($file->field_key, $fieldAuditMap) && $file->uploader !== null) {
                $fieldAuditMap[$file->field_key] = [
                    'user_name' => $file->uploader->name,
                    'action' => 'uploaded',
                    'updated_at' => $file->updated_at?->toDateTimeString(),
                    'old_value' => null,
                    'new_value' => $file->original_name,
                ];
            }
        }

        if (! array_key_exists('base', $stepAuditMap) && $application->creator !== null) {
            $stepAuditMap['base'] = [
                'user_name' => $application->creator->name,
                'action' => 'created',
                'updated_at' => $application->created_at?->toDateTimeString(),
            ];
        }

        return [
            'fieldAuditMap' => $fieldAuditMap,
            'stepAuditMap' => $stepAuditMap,
            'auditLogs' => $application->audits
                ->take(100)
                ->map(fn (PermitApplicationAudit $audit): array => $audit->toFrontendPayload())
                ->values()
                ->all(),
        ];
    }

    private function normalizeAuditScalar(mixed $value): ?string
    {
        if ($value === null || is_array($value)) {
            return null;
        }

        if (is_bool($value)) {
            return $value ? 'Yes' : 'No';
        }

        $trimmed = trim((string) $value);

        return $trimmed === '' ? null : $trimmed;
    }

    /**
     * Mark a permit application as Completed - Permit Released and record the status audit.
     */
    protected function releasePermitApplication(PermitApplication $permitApplication, ?User $user): void
    {
        $oldStatus = $permitApplication->status;
        $newStatus = 'Completed - Permit Released';

        if ($oldStatus === $newStatus) {
            return;
        }

        $permitApplication->update([
            'status' => $newStatus,
        ]);

        PermitApplicationAudit::query()->create([
            'permit_application_id' => $permitApplication->id,
            'user_id' => $user?->id,
            'user_name' => $user?->name ?? 'System',
            'step_id' => null,
            'step_title' => 'Application & Location',
            'field_key' => 'status',
            'field_label' => 'Status',
            'action' => 'updated',
            'old_value' => $oldStatus,
            'new_value' => $newStatus,
        ]);
    }
}
