<?php

namespace Tests\Feature;

use App\Models\LibPermitStatus;
use App\Models\LibPermitType;
use App\Models\PermitApplication;
use App\Models\PermitApplicationFile;
use App\Models\PermitClient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_from_dashboard_to_login(): void
    {
        $this->get('/dashboard')->assertRedirect('/login');
    }

    public function test_authenticated_user_views_live_permit_processing_dashboard(): void
    {
        $user = User::factory()->create();
        $client = PermitClient::factory()->create();

        $buildingType = LibPermitType::query()->create(['code' => 'BP', 'name' => 'Building Permit', 'sort_order' => 1, 'is_active' => true]);
        LibPermitType::query()->create(['code' => 'EP', 'name' => 'Electrical Permit', 'sort_order' => 2, 'is_active' => true]);

        LibPermitStatus::query()->create(['name' => 'On-Process', 'color' => '#3b82f6', 'sort_order' => 1, 'is_active' => true]);
        LibPermitStatus::query()->create(['name' => 'Approved', 'color' => '#10b981', 'sort_order' => 2, 'is_active' => true]);

        $step = $buildingType->wizardSteps()->create([
            'title' => 'Technical Review',
            'sort_order' => 10,
            'is_active' => true,
        ]);
        $step->fields()->create([
            'label' => 'Architect',
            'field_key' => 'architect',
            'field_type' => 'text',
            'is_required' => true,
            'sort_order' => 10,
        ]);

        $onProcessApp = PermitApplication::factory()->create([
            'permit_client_id' => $client->id,
            'permit_type' => 'Building Permit',
            'scope_of_work' => 'New Construction',
            'occupancy_type' => 'Residential',
            'construction_barangay' => 'Zillovia',
            'construction_latitude' => 8.4125,
            'construction_longitude' => 125.8012,
            'status' => 'On-Process',
            'wizard_data' => [],
        ]);

        PermitApplication::factory()->create([
            'permit_client_id' => $client->id,
            'permit_type' => 'Electrical Permit',
            'scope_of_work' => 'Renovation',
            'occupancy_type' => 'Commercial',
            'construction_barangay' => 'San Nicolas',
            'construction_latitude' => null,
            'construction_longitude' => null,
            'status' => 'Approved',
        ]);

        PermitApplicationFile::query()->create([
            'permit_application_id' => $onProcessApp->id,
            'field_key' => 'site_plan',
            'disk' => 'public',
            'path' => 'permit-applications/2026/12/site-plan.pdf',
            'original_name' => 'site-plan.pdf',
        ]);

        $this->actingAs($user)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->missing('initialLayers')
                ->where('stats.total_applications', 2)
                ->where('stats.on_process_count', 1)
                ->where('stats.approved_count', 1)
                ->where('stats.registered_clients', 1)
                ->where('stats.geotagged_count', 1)
                ->where('stats.uploaded_documents', 1)
                ->has('statusBreakdown', 2)
                ->has('permitTypeBreakdown', 2)
                ->has('monthlyTrend', 6)
                ->has('recentApplications', 2)
                ->has('geotaggedSites', 1)
                ->where('geotaggedSites.0.id', $onProcessApp->id)
                ->where('geotaggedSites.0.scope_of_work', 'New Construction')
                ->where('geotaggedSites.0.occupancy_type', 'Residential')
                ->where('geotaggedSites.0.client.id', $client->id)
            );
    }
}
