<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePermitApplicationRequest;
use App\Http\Requests\UpdatePermitApplicationRequest;
use App\Models\LibBarangay;
use App\Models\LibOccupancyType;
use App\Models\LibPermitStatus;
use App\Models\LibPermitType;
use App\Models\LibScopeOfWork;
use App\Models\PermitApplication;
use App\Models\PermitApplicationFile;
use App\Models\PermitClient;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class FilingPermitController extends Controller
{
    /**
     * Display the Find/Search client module and paginated permit applications.
     */
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $perPage = in_array($request->integer('per_page'), [10, 15, 25, 50], true)
            ? $request->integer('per_page')
            : 10;

        $appSearch = trim((string) $request->query('app_search', ''));
        $appPerPage = in_array($request->integer('app_per_page'), [10, 15, 25, 50], true)
            ? $request->integer('app_per_page')
            : 10;

        $clients = $search === ''
            ? PermitClient::query()
                ->whereRaw('1 = 0')
                ->paginate($perPage)
                ->withQueryString()
            : PermitClient::query()
                ->withCount('applications')
                ->where(function (Builder $subQuery) use ($search): void {
                    $like = "%{$search}%";
                    $subQuery
                        ->where('last_name', 'like', $like)
                        ->orWhere('first_name', 'like', $like)
                        ->orWhere('middle_initial', 'like', $like)
                        ->orWhere('tin', 'like', $like)
                        ->orWhere('email', 'like', $like)
                        ->orWhere('barangay', 'like', $like)
                        ->orWhere('contact_number', 'like', $like);
                })
                ->latest('id')
                ->paginate($perPage)
                ->withQueryString();

        $applications = PermitApplication::query()
            ->select([
                'id',
                'permit_client_id',
                'application_number',
                'project_title',
                'permit_type',
                'scope_of_work',
                'occupancy_type',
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
                'created_at',
            ])
            ->with([
                'client:id,last_name,first_name,middle_initial,tin,birthdate,gender,nationality,marital_status,place_of_birth,email,barangay,city_municipality,contact_number',
            ])
            ->when($appSearch !== '', function (Builder $query) use ($appSearch): void {
                $like = "%{$appSearch}%";
                $matchingClientIds = PermitClient::query()
                    ->select('id')
                    ->where(function (Builder $clientQuery) use ($like): void {
                        $clientQuery
                            ->where('last_name', 'like', $like)
                            ->orWhere('first_name', 'like', $like)
                            ->orWhere('tin', 'like', $like);
                    });

                $query->where(function (Builder $subQuery) use ($like, $matchingClientIds): void {
                    $subQuery
                        ->where('application_number', 'like', $like)
                        ->orWhere('project_title', 'like', $like)
                        ->orWhere('scope_of_work', 'like', $like)
                        ->orWhere('occupancy_type', 'like', $like)
                        ->orWhere('status', 'like', $like)
                        ->orWhere('lot_no', 'like', $like)
                        ->orWhere('blk_no', 'like', $like)
                        ->orWhere('tct_no', 'like', $like)
                        ->orWhere('tax_dec_no', 'like', $like)
                        ->orWhere('construction_barangay', 'like', $like)
                        ->orWhereIn('permit_client_id', $matchingClientIds);
                });
            })
            ->latest('id')
            ->paginate($appPerPage, ['*'], 'app_page')
            ->withQueryString();

        $rowsMissingStepCache = $applications->getCollection()
            ->filter(fn (PermitApplication $application): bool => $application->current_step_name === null);

        if ($rowsMissingStepCache->isNotEmpty()) {
            $missingIds = $rowsMissingStepCache->pluck('id')->all();
            $freshRows = PermitApplication::query()
                ->whereIn('id', $missingIds)
                ->get()
                ->keyBy('id');

            $permitTypeNames = $freshRows->pluck('permit_type')->filter()->unique()->values();
            $permitTypesByName = LibPermitType::query()
                ->whereIn('name', $permitTypeNames)
                ->with('activeWizardSteps.fields')
                ->get()
                ->keyBy('name');

            $applications->through(function (PermitApplication $application) use ($freshRows, $permitTypesByName): PermitApplication {
                if ($application->current_step_name !== null) {
                    return $application;
                }

                $fullRow = $freshRows->get($application->id);
                if (! $fullRow) {
                    return $application;
                }

                $fullRow->applyResolvedStepAttributes($permitTypesByName->get($fullRow->permit_type));
                $fullRow->saveQuietly();

                $application->setAttribute('current_step_index', $fullRow->current_step_index);
                $application->setAttribute('current_step_number', $fullRow->current_step_number);
                $application->setAttribute('current_step_name', $fullRow->current_step_name);
                $application->setAttribute('current_step_completed', $fullRow->current_step_completed);

                return $application;
            });
        }

        return Inertia::render('Permit/FilingPermit', [
            'clients' => $clients,
            'applications' => $applications,
            'statusColors' => LibPermitStatus::query()->pluck('color', 'name'),
            'filters' => [
                'search' => $search,
                'per_page' => $perPage,
                'app_search' => $appSearch,
                'app_per_page' => $appPerPage,
            ],
        ]);
    }

    /**
     * Display the permit application form for a selected client.
     */
    public function create(PermitClient $permitClient): Response
    {
        return Inertia::render('Permit/ApplicationForm', [
            'client' => $permitClient,
            'application' => null,
            ...$this->formLookupProps(),
        ]);
    }

    /**
     * Return full dynamic wizard data and uploaded file metadata for viewing an application.
     */
    public function show(PermitApplication $permitApplication): JsonResponse
    {
        $permitApplication->load('files');

        return response()->json([
            'id' => $permitApplication->id,
            'wizard_data' => $this->mergedWizardDataWithFiles($permitApplication),
            'files' => $permitApplication->files->mapWithKeys(
                fn (PermitApplicationFile $file): array => [$file->field_key => $file->toWizardPayload()],
            ),
        ]);
    }

    /**
     * Store a newly filed permit application and redirect to Filing Permit search.
     */
    public function store(StorePermitApplicationRequest $request, PermitClient $permitClient): RedirectResponse
    {
        $attributes = Arr::except($request->validated(), ['wizard_data', 'wizard_files', 'wizard_removed_files']);
        $resolved = $this->resolveWizardDataAndFiles($request);

        $application = DB::transaction(function () use ($attributes, $permitClient, $resolved, $request): PermitApplication {
            $application = PermitApplication::createWithApplicationNumber([
                ...$attributes,
                'wizard_data' => $resolved['wizard_data'],
                'permit_client_id' => $permitClient->id,
                'status' => LibPermitStatus::defaultStatusName(),
                'created_by' => $request->user()?->id,
            ]);

            $this->persistApplicationFiles(
                $application,
                $resolved['uploaded_files'],
                $resolved['removed_keys'],
                $request->user()?->id,
            );

            return $application;
        });

        return redirect()
            ->route('permit.filing.index')
            ->with('success', "Permit application submitted for {$permitClient->first_name} {$permitClient->last_name}.")
            ->with('submitted_application_number', $application->application_number);
    }

    /**
     * Display the edit form for an existing permit application.
     */
    public function edit(PermitApplication $permitApplication): Response
    {
        $permitApplication->load(['client', 'files']);
        $permitApplication->setAttribute('wizard_data', $this->mergedWizardDataWithFiles($permitApplication));
        $stepInfo = $permitApplication->resolveCurrentStep();

        return Inertia::render('Permit/ApplicationForm', [
            'client' => $permitApplication->client,
            'application' => $permitApplication,
            'currentStepInfo' => $stepInfo,
            ...$this->formLookupProps(),
        ]);
    }

    /**
     * Update an existing permit application and redirect to Filing Permit.
     */
    public function update(UpdatePermitApplicationRequest $request, PermitApplication $permitApplication): RedirectResponse
    {
        $permitApplication->loadMissing('files');
        $attributes = Arr::except($request->validated(), ['wizard_data', 'wizard_files', 'wizard_removed_files']);
        $resolved = $this->resolveWizardDataAndFiles($request, $permitApplication);

        DB::transaction(function () use ($permitApplication, $attributes, $resolved, $request): void {
            $permitApplication->update([
                ...$attributes,
                'wizard_data' => $resolved['wizard_data'],
            ]);

            $this->persistApplicationFiles(
                $permitApplication,
                $resolved['uploaded_files'],
                $resolved['removed_keys'],
                $request->user()?->id,
            );
        });

        return redirect()
            ->route('permit.filing.index')
            ->with('success', "Permit application {$permitApplication->application_number} updated successfully.");
    }

    /**
     * Delete a permit application and its stored files and redirect to Filing Permit.
     */
    public function destroy(PermitApplication $permitApplication): RedirectResponse
    {
        $applicationNumber = $permitApplication->application_number;
        $permitApplication->load('files');

        foreach ($permitApplication->files as $file) {
            $file->deleteFromStorage();
        }

        foreach ($permitApplication->wizard_data ?? [] as $value) {
            if (is_array($value) && ! empty($value['path'])) {
                $this->deleteStoredWizardFile((string) $value['path']);
            }
        }

        $permitApplication->delete();

        return redirect()
            ->route('permit.filing.index')
            ->with('success', "Permit application {$applicationNumber} deleted successfully.");
    }

    /**
     * Load active lookup options and dynamic wizard configurations for the application form.
     *
     * @return array<string, mixed>
     */
    private function formLookupProps(): array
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
    private function mergedWizardDataWithFiles(PermitApplication $application): array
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
    private function resolveWizardDataAndFiles(Request $request, ?PermitApplication $existing = null): array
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
    private function persistApplicationFiles(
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
    private function deleteStoredWizardFile(string $path): void
    {
        if ($path !== '' && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }
}
