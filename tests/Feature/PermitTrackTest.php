<?php

namespace Tests\Feature;

use App\Models\LibPermitStatus;
use App\Models\LibPermitType;
use App\Models\PermitApplication;
use App\Models\PermitClient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PermitTrackTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_access_permit_tracking_routes(): void
    {
        $application = PermitApplication::factory()->create();

        $this->get('/permit/track')->assertRedirect('/login');
        $this->get("/permit/track/{$application->id}")->assertRedirect('/login');
        $this->put("/permit/track/{$application->id}", [])->assertRedirect('/login');
    }

    public function test_track_page_searches_by_application_number_and_applicant_name(): void
    {
        $user = User::factory()->create();

        $carlo = PermitClient::factory()->create([
            'first_name' => 'Carlo',
            'last_name' => 'Ramos',
        ]);
        $elena = PermitClient::factory()->create([
            'first_name' => 'Elena',
            'last_name' => 'Santos',
        ]);

        $carloApp = PermitApplication::factory()->create([
            'permit_client_id' => $carlo->id,
            'application_number' => 'BP2612-101',
            'project_title' => 'Carlo Commercial Building',
        ]);

        $elenaApp = PermitApplication::factory()->create([
            'permit_client_id' => $elena->id,
            'application_number' => 'EP2612-202',
            'project_title' => 'Elena Electrical Works',
        ]);

        // Empty by default before searching
        $this->actingAs($user)
            ->get('/permit/track')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/TrackPermit')
                ->where('applications.total', 0)
            );

        // Search by Application Number
        $this->actingAs($user)
            ->get('/permit/track?search=BP2612-101')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('applications.total', 1)
                ->where('applications.data.0.id', $carloApp->id)
            );

        // Search by Full Name
        $this->actingAs($user)
            ->get('/permit/track?search=Elena+Santos')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('applications.total', 1)
                ->where('applications.data.0.id', $elenaApp->id)
            );
    }

    public function test_non_admin_views_track_details_read_only_and_cannot_modify_while_admin_can(): void
    {
        $regularUser = User::factory()->create();
        $adminUser = User::factory()->admin()->create();
        $client = PermitClient::factory()->create();

        LibPermitType::query()->create(['code' => 'BP', 'name' => 'Building Permit', 'sort_order' => 1, 'is_active' => true]);
        LibPermitStatus::query()->create(['name' => 'On-Process', 'sort_order' => 1, 'is_active' => true]);
        LibPermitStatus::query()->create(['name' => 'Approved', 'sort_order' => 2, 'is_active' => true]);

        $application = PermitApplication::factory()->create([
            'permit_client_id' => $client->id,
            'project_title' => 'Original Title',
            'permit_type' => 'Building Permit',
            'construction_barangay' => 'San Nicolas',
            'construction_latitude' => 8.4069,
            'construction_longitude' => 125.7951,
            'status' => 'On-Process',
        ]);

        // Non-admin user receives view-only trackMode
        $this->actingAs($regularUser)
            ->get("/permit/track/{$application->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/ApplicationForm')
                ->where('trackMode', true)
                ->where('canEdit', false)
                ->where('application.id', $application->id)
            );

        // Non-admin user is forbidden from updating via /permit/track/{id}
        $this->actingAs($regularUser)
            ->put("/permit/track/{$application->id}", [
                'project_title' => 'Unauthorized Tamper',
                'permit_type' => 'Building Permit',
                'status' => 'Approved',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
            ])
            ->assertForbidden();

        $application->refresh();
        $this->assertSame('Original Title', $application->project_title);
        $this->assertSame('On-Process', $application->status);

        // Admin user receives editable trackMode and can update
        $this->actingAs($adminUser)
            ->get("/permit/track/{$application->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/ApplicationForm')
                ->where('trackMode', true)
                ->where('canEdit', true)
            );

        $this->actingAs($adminUser)
            ->put("/permit/track/{$application->id}", [
                'project_title' => 'Admin Updated Title',
                'permit_type' => 'Building Permit',
                'status' => 'Approved',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4150',
                'construction_longitude' => '125.8050',
            ])
            ->assertRedirect(route('permit.track.show', $application));

        $application->refresh();
        $this->assertSame('Admin Updated Title', $application->project_title);
        $this->assertSame('Approved', $application->status);
    }
}
