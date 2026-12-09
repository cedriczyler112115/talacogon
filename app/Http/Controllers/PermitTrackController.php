<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\InteractsWithPermitApplicationForm;
use App\Http\Requests\UpdatePermitApplicationDetailsRequest;
use App\Http\Requests\UpdatePermitApplicationRequest;
use App\Http\Requests\UpdatePermitApplicationStepRequest;
use App\Models\LibPermitStatus;
use App\Models\PermitApplication;
use App\Models\PermitClient;
use App\Models\PermitWizardStep;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PermitTrackController extends Controller
{
    use InteractsWithPermitApplicationForm;

    /**
     * Display the Track Permit search page by Application No. or Applicant Name.
     */
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $perPage = in_array($request->integer('per_page'), [10, 15, 25, 50], true)
            ? $request->integer('per_page')
            : 15;

        $applications = $search === ''
            ? PermitApplication::query()
                ->whereRaw('1 = 0')
                ->paginate($perPage)
                ->withQueryString()
            : PermitApplication::query()
                ->select([
                    'id',
                    'permit_client_id',
                    'application_number',
                    'project_title',
                    'permit_type',
                    'scope_of_work',
                    'occupancy_type',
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
                    'client:id,last_name,first_name,middle_initial,tin,birthdate,email,barangay,city_municipality,contact_number',
                ])
                ->where(function (Builder $query) use ($search): void {
                    $like = "%{$search}%";
                    $concatSql = DB::getDriverName() === 'sqlite'
                        ? "first_name || ' ' || last_name"
                        : "CONCAT(first_name, ' ', last_name)";
                    $reverseConcatSql = DB::getDriverName() === 'sqlite'
                        ? "last_name || ', ' || first_name"
                        : "CONCAT(last_name, ', ', first_name)";

                    $matchingClientIds = PermitClient::query()
                        ->select('id')
                        ->where(function (Builder $clientQuery) use ($like, $concatSql, $reverseConcatSql): void {
                            $clientQuery
                                ->where('last_name', 'like', $like)
                                ->orWhere('first_name', 'like', $like)
                                ->orWhere('middle_initial', 'like', $like)
                                ->orWhereRaw("{$concatSql} like ?", [$like])
                                ->orWhereRaw("{$reverseConcatSql} like ?", [$like]);
                        });

                    $query
                        ->where('application_number', 'like', $like)
                        ->orWhereIn('permit_client_id', $matchingClientIds);
                })
                ->latest('id')
                ->paginate($perPage)
                ->withQueryString();

        return Inertia::render('Permit/TrackPermit', [
            'applications' => $applications,
            'statusColors' => LibPermitStatus::query()->pluck('color', 'name'),
            'filters' => [
                'search' => $search,
                'per_page' => $perPage,
            ],
        ]);
    }

    /**
     * Display the tracked permit application in ApplicationForm layout (view-only for non-admin users).
     */
    public function show(Request $request, PermitApplication $permitApplication): Response
    {
        $permitApplication->load(['client', 'creator:id,name', 'files.uploader:id,name', 'audits']);
        $permitApplication->setAttribute('wizard_data', $this->mergedWizardDataWithFiles($permitApplication));
        $stepInfo = $permitApplication->resolveCurrentStep();

        return Inertia::render('Permit/ApplicationForm', [
            'client' => $permitApplication->client,
            'application' => $permitApplication,
            'currentStepInfo' => $stepInfo,
            'trackMode' => true,
            'canEdit' => $request->user()?->isAdmin() ?? false,
            ...$this->auditTrailProps($permitApplication),
            ...$this->formLookupProps(),
        ]);
    }

    /**
     * Allow administrators to update a permit application from the tracking view.
     */
    public function update(UpdatePermitApplicationRequest $request, PermitApplication $permitApplication): RedirectResponse
    {
        abort_unless(
            $request->user()?->isAdmin(),
            403,
            'Only administrators are allowed to modify tracked permit applications.',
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
            ->route('permit.track.show', $permitApplication)
            ->with('success', "Permit application {$permitApplication->application_number} updated successfully.");
    }

    /**
     * Allow administrators to update only application details, location, and geotagging from the tracking view.
     */
    public function updateDetails(
        UpdatePermitApplicationDetailsRequest $request,
        PermitApplication $permitApplication,
    ): RedirectResponse {
        abort_unless(
            $request->user()?->isAdmin(),
            403,
            'Only administrators are allowed to modify tracked permit applications.',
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
     * Allow administrators to save a single wizard step from the tracking view.
     */
    public function updateStep(
        UpdatePermitApplicationStepRequest $request,
        PermitApplication $permitApplication,
        PermitWizardStep $step,
    ): RedirectResponse {
        abort_unless(
            $request->user()?->isAdmin(),
            403,
            'Only administrators are allowed to modify tracked permit applications.',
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
     * Allow administrators to finish the workflow and mark the application as Completed - Permit Released.
     */
    public function release(Request $request, PermitApplication $permitApplication): RedirectResponse
    {
        abort_unless(
            $request->user()?->isAdmin(),
            403,
            'Only administrators are allowed to release tracked permit applications.',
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
}
