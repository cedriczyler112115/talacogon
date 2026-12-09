<?php

namespace App\Http\Controllers\Concerns;

use App\Models\LibBarangay;
use App\Models\LibOccupancyType;
use App\Models\LibPermitStatus;
use App\Models\LibPermitType;
use App\Models\LibScopeOfWork;
use App\Models\PermitApplication;
use App\Models\PermitApplicationFile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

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
     * Persist uploaded/removed wizard file records into permit_application_files.
     *
     * @param  array<string, array{disk: string, path: string, original_name: string, mime_type: ?string, size: ?int}>  $uploadedFiles
     * @param  list<string>  $removedKeys
     */
    protected function persistApplicationFiles(
        PermitApplication $application,
        array $uploadedFiles,
        array $removedKeys,
        ?int $uploadedBy,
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
}
