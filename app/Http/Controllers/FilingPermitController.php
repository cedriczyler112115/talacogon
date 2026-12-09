<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\InteractsWithPermitApplicationForm;
use App\Http\Requests\StorePermitApplicationRequest;
use App\Http\Requests\UpdatePermitApplicationDetailsRequest;
use App\Http\Requests\UpdatePermitApplicationRequest;
use App\Http\Requests\UpdatePermitApplicationStepRequest;
use App\Models\LibPermitStatus;
use App\Models\LibPermitType;
use App\Models\PermitApplication;
use App\Models\PermitApplicationFile;
use App\Models\PermitClient;
use App\Models\PermitWizardStep;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class FilingPermitController extends Controller
{
    use InteractsWithPermitApplicationForm;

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

            $this->recordCreateAudits($application, $resolved, $request->user());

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
    public function edit(Request $request, PermitApplication $permitApplication): Response
    {
        $permitApplication->load(['client', 'creator:id,name', 'files.uploader:id,name', 'audits']);
        $permitApplication->setAttribute('wizard_data', $this->mergedWizardDataWithFiles($permitApplication));
        $stepInfo = $permitApplication->resolveCurrentStep();

        return Inertia::render('Permit/ApplicationForm', [
            'client' => $permitApplication->client,
            'application' => $permitApplication,
            'currentStepInfo' => $stepInfo,
            'canEdit' => $permitApplication->canBeModifiedBy($request->user()),
            'viewOnly' => $request->query('mode') === 'view',
            ...$this->auditTrailProps($permitApplication),
            ...$this->formLookupProps(),
        ]);
    }

    /**
     * Update an existing permit application and redirect to Filing Permit.
     */
    public function update(UpdatePermitApplicationRequest $request, PermitApplication $permitApplication): RedirectResponse
    {
        abort_unless(
            $permitApplication->canBeModifiedBy($request->user()),
            403,
            'Completed permit applications can only be modified by an administrator.',
        );

        $permitApplication->loadMissing('files');
        $beforeBase = $this->snapshotBaseFields($permitApplication);
        $beforeWizard = $this->mergedWizardDataWithFiles($permitApplication);
        $attributes = Arr::except($request->validated(), ['wizard_data', 'wizard_files', 'wizard_removed_files']);
        $resolved = $this->resolveWizardDataAndFiles($request, $permitApplication);

        DB::transaction(function () use ($permitApplication, $attributes, $resolved, $beforeBase, $beforeWizard, $request): void {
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

            $this->recordUpdateAudits(
                $permitApplication,
                $beforeBase,
                $beforeWizard,
                $resolved,
                $request->user(),
            );
        });

        return redirect()
            ->route('permit.filing.index')
            ->with('success', "Permit application {$permitApplication->application_number} updated successfully.");
    }

    /**
     * Update only the base application details, construction location, and geotagging.
     */
    public function updateDetails(
        UpdatePermitApplicationDetailsRequest $request,
        PermitApplication $permitApplication,
    ): RedirectResponse {
        abort_unless(
            $permitApplication->canBeModifiedBy($request->user()),
            403,
            'Completed permit applications can only be modified by an administrator.',
        );

        $permitApplication->loadMissing('files');
        $beforeBase = $this->snapshotBaseFields($permitApplication);
        $attributes = Arr::except($request->validated(), ['wizard_data', 'wizard_files', 'wizard_removed_files']);

        DB::transaction(function () use ($permitApplication, $attributes, $beforeBase, $request): void {
            $permitApplication->update($attributes);

            $this->recordUpdateAudits(
                $permitApplication,
                $beforeBase,
                [],
                ['wizard_data' => $permitApplication->wizard_data ?? [], 'uploaded_files' => [], 'removed_keys' => []],
                $request->user(),
            );
        });

        return back()->with('success', 'Application details, construction location & geotagging updated successfully.');
    }

    /**
     * Save only a single wizard step and unlock the next step.
     */
    public function updateStep(
        UpdatePermitApplicationStepRequest $request,
        PermitApplication $permitApplication,
        PermitWizardStep $step,
    ): RedirectResponse {
        abort_unless(
            $permitApplication->canBeModifiedBy($request->user()),
            403,
            'Completed permit applications can only be modified by an administrator.',
        );

        $step->loadMissing('permitType');
        abort_unless($step->permitType?->name === $permitApplication->permit_type, 404);

        $permitApplication->loadMissing('files');
        $beforeWizard = $this->mergedWizardDataWithFiles($permitApplication);
        $resolved = $this->resolveSingleStepWizardDataAndFiles($request, $permitApplication, $step);

        DB::transaction(function () use ($permitApplication, $step, $resolved, $beforeWizard, $request): void {
            $permitApplication->update([
                'wizard_data' => $resolved['wizard_data'],
            ]);

            $this->persistApplicationFiles(
                $permitApplication,
                $resolved['uploaded_files'],
                $resolved['removed_keys'],
                $request->user()?->id,
            );

            $this->recordStepUpdateAudits(
                $permitApplication,
                $step,
                $beforeWizard,
                $resolved,
                $request->user(),
            );
        });

        return back()->with('success', "Step \"{$step->title}\" saved successfully.");
    }

    /**
     * Finish the permit workflow and mark the application as Completed - Permit Released.
     */
    public function release(Request $request, PermitApplication $permitApplication): RedirectResponse
    {
        abort_unless(
            $permitApplication->canBeModifiedBy($request->user()),
            403,
            'Completed permit applications can only be modified by an administrator.',
        );

        $permitApplication->loadMissing('files');
        $stepInfo = $permitApplication->resolveCurrentStep();

        if ($stepInfo['name'] !== '' && ! $stepInfo['completed']) {
            return back()->with('error', 'Please complete and save all wizard steps before releasing the permit.');
        }

        DB::transaction(function () use ($permitApplication, $request): void {
            $this->releasePermitApplication($permitApplication, $request->user());
        });

        return back()->with('success', "Permit {$permitApplication->application_number} marked as Completed - Permit Released.");
    }

    /**
     * Delete a permit application and its stored files and redirect to Filing Permit.
     */
    public function destroy(Request $request, PermitApplication $permitApplication): RedirectResponse
    {
        abort_unless(
            $permitApplication->canBeModifiedBy($request->user()),
            403,
            'Completed permit applications can only be modified by an administrator.',
        );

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
}
