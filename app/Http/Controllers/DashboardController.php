<?php

namespace App\Http\Controllers;

use App\Models\LibPermitStatus;
use App\Models\LibPermitType;
use App\Models\PermitApplication;
use App\Models\PermitApplicationFile;
use App\Models\PermitClient;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Display the Building & Related Permits Processing Dashboard with live database metrics.
     */
    public function __invoke(Request $request): Response
    {
        $totalApplications = PermitApplication::query()->count();
        $thisMonthCount = PermitApplication::query()
            ->where('created_at', '>=', now()->startOfMonth())
            ->count();
        $approvedCount = PermitApplication::query()
            ->whereIn('status', ['Approved', 'Released'])
            ->count();
        $rejectedCount = PermitApplication::query()
            ->where('status', 'Rejected')
            ->count();
        $onProcessCount = max(0, $totalApplications - $approvedCount - $rejectedCount);

        $registeredClientsCount = PermitClient::query()->count();
        $geotaggedCount = PermitApplication::query()
            ->whereNotNull('construction_latitude')
            ->whereNotNull('construction_longitude')
            ->count();
        $uploadedDocumentsCount = PermitApplicationFile::query()->count();

        $rawStatusCounts = PermitApplication::query()
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $configuredStatuses = LibPermitStatus::query()
            ->activeOrdered()
            ->get(['name', 'color']);

        $statusColors = [];
        $statusBreakdown = [];
        $seenStatuses = [];

        foreach ($configuredStatuses as $libStatus) {
            $statusColors[$libStatus->name] = $libStatus->color;
            $seenStatuses[$libStatus->name] = true;
            $statusBreakdown[] = [
                'name' => $libStatus->name,
                'color' => $libStatus->color,
                'count' => (int) ($rawStatusCounts[$libStatus->name] ?? 0),
            ];
        }

        foreach ($rawStatusCounts as $statusName => $count) {
            if (! isset($seenStatuses[$statusName])) {
                $statusBreakdown[] = [
                    'name' => (string) $statusName,
                    'color' => null,
                    'count' => (int) $count,
                ];
            }
        }

        $rawTypeCounts = PermitApplication::query()
            ->selectRaw('permit_type, COUNT(*) as aggregate')
            ->whereNotNull('permit_type')
            ->where('permit_type', '!=', '')
            ->groupBy('permit_type')
            ->pluck('aggregate', 'permit_type');

        $configuredTypes = LibPermitType::query()
            ->activeOrdered()
            ->withCount('activeWizardSteps')
            ->get(['id', 'code', 'name']);

        $permitTypeBreakdown = [];
        $seenTypes = [];

        foreach ($configuredTypes as $type) {
            $seenTypes[$type->name] = true;
            $permitTypeBreakdown[] = [
                'name' => $type->name,
                'code' => $type->code,
                'wizard_steps_count' => (int) $type->active_wizard_steps_count,
                'count' => (int) ($rawTypeCounts[$type->name] ?? 0),
            ];
        }

        foreach ($rawTypeCounts as $typeName => $count) {
            if (! isset($seenTypes[$typeName])) {
                $permitTypeBreakdown[] = [
                    'name' => (string) $typeName,
                    'code' => null,
                    'wizard_steps_count' => 0,
                    'count' => (int) $count,
                ];
            }
        }

        $stepPipelineBreakdown = PermitApplication::query()
            ->whereNotNull('current_step_name')
            ->where('current_step_name', '!=', '')
            ->selectRaw('current_step_number, current_step_name, current_step_completed, COUNT(*) as aggregate')
            ->groupBy('current_step_number', 'current_step_name', 'current_step_completed')
            ->orderBy('current_step_completed')
            ->orderBy('current_step_number')
            ->get()
            ->map(fn ($row): array => [
                'step_number' => (int) $row->current_step_number,
                'step_name' => (string) $row->current_step_name,
                'completed' => (bool) $row->current_step_completed,
                'count' => (int) $row->aggregate,
            ])
            ->values();

        $startOfWindow = now()->subMonths(5)->startOfMonth();
        $monthExpr = DB::getDriverName() === 'sqlite'
            ? "strftime('%Y-%m', created_at)"
            : "DATE_FORMAT(created_at, '%Y-%m')";

        $monthlyRows = PermitApplication::query()
            ->where('created_at', '>=', $startOfWindow)
            ->selectRaw("{$monthExpr} as month_key, COUNT(*) as total, SUM(CASE WHEN status IN ('Approved', 'Released') THEN 1 ELSE 0 END) as approved")
            ->groupBy(DB::raw($monthExpr))
            ->get()
            ->keyBy('month_key');

        $monthlyTrend = [];
        for ($offset = 5; $offset >= 0; $offset--) {
            $cursor = now()->subMonths($offset);
            $monthKey = $cursor->format('Y-m');
            $row = $monthlyRows->get($monthKey);

            $monthlyTrend[] = [
                'key' => $monthKey,
                'label' => $cursor->format('M Y'),
                'short_label' => $cursor->format('M'),
                'total' => (int) ($row->total ?? 0),
                'approved' => (int) ($row->approved ?? 0),
            ];
        }

        $topBarangays = PermitApplication::query()
            ->selectRaw('construction_barangay as name, COUNT(*) as total, SUM(CASE WHEN construction_latitude IS NOT NULL AND construction_longitude IS NOT NULL THEN 1 ELSE 0 END) as geotagged')
            ->whereNotNull('construction_barangay')
            ->where('construction_barangay', '!=', '')
            ->groupBy('construction_barangay')
            ->orderByDesc('total')
            ->limit(8)
            ->get()
            ->map(fn ($row): array => [
                'name' => (string) $row->name,
                'total' => (int) $row->total,
                'geotagged' => (int) $row->geotagged,
            ])
            ->values();

        $scopeBreakdown = PermitApplication::query()
            ->selectRaw('scope_of_work as name, COUNT(*) as aggregate')
            ->whereNotNull('scope_of_work')
            ->where('scope_of_work', '!=', '')
            ->groupBy('scope_of_work')
            ->orderByDesc('aggregate')
            ->limit(6)
            ->get()
            ->map(fn ($row): array => [
                'name' => (string) $row->name,
                'count' => (int) $row->aggregate,
            ])
            ->values();

        $occupancyBreakdown = PermitApplication::query()
            ->selectRaw('occupancy_type as name, COUNT(*) as aggregate')
            ->whereNotNull('occupancy_type')
            ->where('occupancy_type', '!=', '')
            ->groupBy('occupancy_type')
            ->orderByDesc('aggregate')
            ->limit(6)
            ->get()
            ->map(fn ($row): array => [
                'name' => (string) $row->name,
                'count' => (int) $row->aggregate,
            ])
            ->values();

        $recentApplications = PermitApplication::query()
            ->select([
                'id',
                'permit_client_id',
                'application_number',
                'project_title',
                'permit_type',
                'construction_barangay',
                'construction_latitude',
                'construction_longitude',
                'status',
                'current_step_number',
                'current_step_name',
                'current_step_completed',
                'created_at',
            ])
            ->with('client:id,last_name,first_name,middle_initial')
            ->latest('id')
            ->limit(8)
            ->get();

        $geotaggedSites = PermitApplication::query()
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
                'current_step_number',
                'current_step_name',
                'current_step_completed',
                'created_at',
            ])
            ->with('client:id,last_name,first_name,middle_initial,tin,birthdate,email,contact_number,barangay,city_municipality')
            ->whereNotNull('construction_latitude')
            ->whereNotNull('construction_longitude')
            ->latest('id')
            ->limit(100)
            ->get();

        return Inertia::render('Dashboard', [
            'stats' => [
                'total_applications' => $totalApplications,
                'this_month_applications' => $thisMonthCount,
                'on_process_count' => $onProcessCount,
                'approved_count' => $approvedCount,
                'rejected_count' => $rejectedCount,
                'registered_clients' => $registeredClientsCount,
                'geotagged_count' => $geotaggedCount,
                'uploaded_documents' => $uploadedDocumentsCount,
            ],
            'statusColors' => $statusColors,
            'statusBreakdown' => $statusBreakdown,
            'permitTypeBreakdown' => $permitTypeBreakdown,
            'stepPipelineBreakdown' => $stepPipelineBreakdown,
            'monthlyTrend' => $monthlyTrend,
            'topBarangays' => $topBarangays,
            'scopeBreakdown' => $scopeBreakdown,
            'occupancyBreakdown' => $occupancyBreakdown,
            'recentApplications' => $recentApplications,
            'geotaggedSites' => $geotaggedSites,
        ]);
    }
}
