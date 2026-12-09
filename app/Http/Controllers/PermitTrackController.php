<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\InteractsWithPermitApplicationForm;
use App\Http\Requests\UpdatePermitApplicationRequest;
use App\Models\LibPermitStatus;
use App\Models\PermitApplication;
use App\Models\PermitClient;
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
        $permitApplication->load(['client', 'files']);
        $permitApplication->setAttribute('wizard_data', $this->mergedWizardDataWithFiles($permitApplication));
        $stepInfo = $permitApplication->resolveCurrentStep();

        return Inertia::render('Permit/ApplicationForm', [
            'client' => $permitApplication->client,
            'application' => $permitApplication,
            'currentStepInfo' => $stepInfo,
            'trackMode' => true,
            'canEdit' => $request->user()?->isAdmin() ?? false,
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
            ->route('permit.track.show', $permitApplication)
            ->with('success', "Permit application {$permitApplication->application_number} updated successfully.");
    }
}
