<?php

namespace Tests\Feature;

use App\Models\LibBarangay;
use App\Models\LibPermitType;
use App\Models\PermitApplication;
use App\Models\PermitClient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FilingPermitTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_access_filing_permit_routes(): void
    {
        $client = PermitClient::factory()->create();
        $application = PermitApplication::factory()->create([
            'permit_client_id' => $client->id,
        ]);

        $this->get('/permit/filing')->assertRedirect('/login');
        $this->get("/permit/filing/apply/{$client->id}")->assertRedirect('/login');
        $this->post("/permit/filing/apply/{$client->id}", [])->assertRedirect('/login');
        $this->get("/permit/filing/applications/{$application->id}/edit")->assertRedirect('/login');
        $this->put("/permit/filing/applications/{$application->id}", [])->assertRedirect('/login');
        $this->delete("/permit/filing/applications/{$application->id}")->assertRedirect('/login');
    }

    public function test_filing_permit_page_is_empty_by_default_and_paginates_search_results(): void
    {
        $user = User::factory()->create();
        PermitClient::factory()->count(12)->create([
            'last_name' => 'BatchClient',
        ]);
        PermitClient::factory()->create([
            'last_name' => 'FindMeApplicant',
            'first_name' => 'Elena',
        ]);

        $this->actingAs($user)
            ->get('/permit/filing')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/FilingPermit')
                ->where('clients.total', 0)
                ->has('clients.data', 0)
            );

        $this->actingAs($user)
            ->get('/permit/filing?search=BatchClient')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/FilingPermit')
                ->where('clients.total', 12)
                ->where('clients.last_page', 2)
                ->has('clients.data', 10)
            );

        $this->actingAs($user)
            ->get('/permit/filing?search=BatchClient&page=2')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/FilingPermit')
                ->where('clients.current_page', 2)
                ->has('clients.data', 2)
            );

        $this->actingAs($user)
            ->get('/permit/filing?search=FindMeApplicant')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/FilingPermit')
                ->where('clients.total', 1)
                ->where('clients.data.0.last_name', 'FindMeApplicant')
            );
    }

    public function test_apply_permit_displays_application_form_and_stores_location_of_construction(): void
    {
        $user = User::factory()->create();
        $client = PermitClient::factory()->create([
            'last_name' => 'Ramos',
            'first_name' => 'Carlo',
            'birthdate' => '1992-08-20',
            'email' => 'carlo.ramos@example.com',
        ]);
        LibBarangay::query()->create([
            'name' => 'Zillovia',
            'center' => [8.4125, 125.8012],
            'color' => '#2d4b18',
        ]);
        LibPermitType::query()->create(['code' => 'BP', 'name' => 'Building Permit', 'sort_order' => 1, 'is_active' => true]);
        LibPermitType::query()->create(['code' => 'EP', 'name' => 'Electrical Permit', 'sort_order' => 2, 'is_active' => true]);

        $this->actingAs($user)
            ->get("/permit/filing/apply/{$client->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/ApplicationForm')
                ->where('client.id', $client->id)
                ->where('client.birthdate', '1992-08-20')
                ->where('client.age', $client->age)
                ->where('client.email', 'carlo.ramos@example.com')
                ->missing('previewApplicationNumber')
                ->has('barangays', 1)
                ->where('barangays.0.center', [8.4125, 125.8012])
                ->where('permitTypes.0.code', 'BP')
            );

        $response = $this->actingAs($user)->post("/permit/filing/apply/{$client->id}", [
            'project_title' => 'Proposed Commercial Stall',
            'permit_type' => 'Building Permit',
            'scope_of_work' => 'New Construction',
            'occupancy_type' => 'Commercial',
            'lot_no' => '18',
            'blk_no' => '4',
            'tct_no' => 'T-77889',
            'tax_dec_no' => 'TD-2026-0321',
            'construction_street' => 'National Highway',
            'construction_barangay' => 'Zillovia',
            'construction_city_municipality' => 'Tampered City',
            'construction_province' => 'Tampered Province',
            'construction_latitude' => '8.4125123',
            'construction_longitude' => '125.8012456',
        ]);

        $ym = now()->format('ym');
        $expectedFirstNumber = "BP{$ym}-1";

        $response->assertRedirect(route('permit.filing.index'));
        $response->assertSessionHas('success');
        $response->assertSessionHas('submitted_application_number', $expectedFirstNumber);

        $application = PermitApplication::query()->first();

        $this->assertNotNull($application);
        $this->assertSame($client->id, $application->permit_client_id);
        $this->assertSame($expectedFirstNumber, $application->application_number);
        $this->assertSame('18', $application->lot_no);
        $this->assertSame('4', $application->blk_no);
        $this->assertSame('T-77889', $application->tct_no);
        $this->assertSame('TD-2026-0321', $application->tax_dec_no);
        $this->assertSame('National Highway', $application->construction_street);
        $this->assertSame('Zillovia', $application->construction_barangay);
        $this->assertSame('Talacogon', $application->construction_city_municipality);
        $this->assertSame('Agusan del Sur', $application->construction_province);
        $this->assertEqualsWithDelta(8.4125123, (float) $application->construction_latitude, 0.000001);
        $this->assertEqualsWithDelta(125.8012456, (float) $application->construction_longitude, 0.000001);
        $this->assertSame('On-Process', $application->status);
        $this->assertSame($user->id, $application->created_by);

        $secondResponse = $this->actingAs($user)->post("/permit/filing/apply/{$client->id}", [
            'permit_type' => 'Building Permit',
            'construction_barangay' => 'Zillovia',
            'construction_latitude' => '8.4125',
            'construction_longitude' => '125.8012',
        ]);

        $secondResponse->assertRedirect(route('permit.filing.index'));
        $secondResponse->assertSessionHas('submitted_application_number', "BP{$ym}-2");

        $electricalResponse = $this->actingAs($user)->post("/permit/filing/apply/{$client->id}", [
            'permit_type' => 'Electrical Permit',
            'construction_barangay' => 'Zillovia',
            'construction_latitude' => '8.4125',
            'construction_longitude' => '125.8012',
        ]);

        $electricalResponse->assertRedirect(route('permit.filing.index'));
        $electricalResponse->assertSessionHas('submitted_application_number', "EP{$ym}-1");

        PermitApplication::factory()->create([
            'permit_client_id' => $client->id,
            'application_number' => "BP{$ym}-9",
            'permit_type' => 'Building Permit',
        ]);
        PermitApplication::factory()->create([
            'permit_client_id' => $client->id,
            'application_number' => "BP{$ym}-10",
            'permit_type' => 'Building Permit',
        ]);

        $eleventhResponse = $this->actingAs($user)->post("/permit/filing/apply/{$client->id}", [
            'permit_type' => 'Building Permit',
            'construction_barangay' => 'Zillovia',
            'construction_latitude' => '8.4125',
            'construction_longitude' => '125.8012',
        ]);

        $eleventhResponse->assertSessionHas('submitted_application_number', "BP{$ym}-11");
    }

    public function test_filing_permit_application_validates_required_fields(): void
    {
        $user = User::factory()->create();
        $client = PermitClient::factory()->create();
        $application = PermitApplication::factory()->create([
            'permit_client_id' => $client->id,
        ]);

        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [])
            ->assertSessionHasErrors(['permit_type', 'construction_barangay']);

        $this->actingAs($user)
            ->put("/permit/filing/applications/{$application->id}", [
                'status' => 'InvalidStatus',
            ])
            ->assertSessionHasErrors(['permit_type', 'construction_barangay', 'status']);
    }

    public function test_recent_permit_applications_support_pagination_search_edit_update_and_delete(): void
    {
        $user = User::factory()->create();
        $client = PermitClient::factory()->create([
            'last_name' => 'Villanueva',
            'first_name' => 'Marco',
        ]);

        PermitApplication::factory()->count(11)->create([
            'permit_client_id' => $client->id,
            'project_title' => 'Standard House Project',
        ]);

        $targetApplication = PermitApplication::factory()->create([
            'permit_client_id' => $client->id,
            'project_title' => 'Unique Civic Hall',
            'lot_no' => '77',
            'construction_barangay' => 'San Agustin',
        ]);

        $this->actingAs($user)
            ->get('/permit/filing')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/FilingPermit')
                ->where('applications.total', 12)
                ->where('applications.per_page', 10)
                ->where('applications.last_page', 2)
                ->has('applications.data', 10)
            );

        $this->actingAs($user)
            ->get('/permit/filing?app_page=2')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/FilingPermit')
                ->where('applications.current_page', 2)
                ->has('applications.data', 2)
            );

        $this->actingAs($user)
            ->get('/permit/filing?app_search=Unique+Civic+Hall')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/FilingPermit')
                ->where('applications.total', 1)
                ->where('applications.data.0.id', $targetApplication->id)
            );

        $this->actingAs($user)
            ->get("/permit/filing/applications/{$targetApplication->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/ApplicationForm')
                ->where('application.id', $targetApplication->id)
                ->where('client.id', $client->id)
            );

        $this->actingAs($user)
            ->put("/permit/filing/applications/{$targetApplication->id}", [
                'project_title' => 'Updated Civic Hall',
                'permit_type' => 'Building Permit',
                'scope_of_work' => 'Renovation',
                'occupancy_type' => 'Institutional',
                'status' => 'Approved',
                'lot_no' => '88',
                'blk_no' => '5',
                'tct_no' => 'T-12312',
                'tax_dec_no' => 'TD-2026-9999',
                'construction_street' => 'Poblacion Ave',
                'construction_barangay' => 'San Nicolas',
                'construction_city_municipality' => 'Tampered',
                'construction_province' => 'Tampered',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
            ])
            ->assertRedirect(route('permit.filing.index'))
            ->assertSessionHas('success');

        $targetApplication->refresh();
        $this->assertSame('Updated Civic Hall', $targetApplication->project_title);
        $this->assertSame('Approved', $targetApplication->status);
        $this->assertSame('88', $targetApplication->lot_no);
        $this->assertSame('San Nicolas', $targetApplication->construction_barangay);
        $this->assertSame('Talacogon', $targetApplication->construction_city_municipality);
        $this->assertSame('Agusan del Sur', $targetApplication->construction_province);

        $this->actingAs($user)
            ->delete("/permit/filing/applications/{$targetApplication->id}")
            ->assertRedirect(route('permit.filing.index'))
            ->assertSessionHas('success');

        $this->assertDatabaseMissing('permit_applications', ['id' => $targetApplication->id]);
    }

    public function test_geotag_coordinates_are_required_and_validated(): void
    {
        $user = User::factory()->create();
        $client = PermitClient::factory()->create();

        // Missing both latitude and longitude fails validation
        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
            ])
            ->assertSessionHasErrors(['construction_latitude', 'construction_longitude']);

        // Missing longitude when latitude is provided
        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
            ])
            ->assertSessionHasErrors(['construction_longitude']);

        // Out-of-bounds coordinates fail validation
        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '95.1234',
                'construction_longitude' => '190.5678',
            ])
            ->assertSessionHasErrors(['construction_latitude', 'construction_longitude']);

        // Valid paired coordinates succeed and appear on index and edit
        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069100',
                'construction_longitude' => '125.7951200',
            ])
            ->assertRedirect(route('permit.filing.index'));

        $application = PermitApplication::query()->firstOrFail();

        $this->actingAs($user)
            ->get('/permit/filing')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('applications.data.0.construction_latitude', 8.40691)
                ->where('applications.data.0.construction_longitude', 125.79512)
            );

        $this->actingAs($user)
            ->put("/permit/filing/applications/{$application->id}", [
                'permit_type' => 'Building Permit',
                'status' => 'On-Process',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4200000',
                'construction_longitude' => '125.8100000',
            ])
            ->assertRedirect(route('permit.filing.index'));

        $application->refresh();
        $this->assertEqualsWithDelta(8.42, (float) $application->construction_latitude, 0.000001);
        $this->assertEqualsWithDelta(125.81, (float) $application->construction_longitude, 0.000001);
    }
}
