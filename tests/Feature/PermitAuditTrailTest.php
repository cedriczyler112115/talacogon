<?php

namespace Tests\Feature;

use App\Models\LibPermitStatus;
use App\Models\LibPermitType;
use App\Models\PermitApplication;
use App\Models\PermitClient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PermitAuditTrailTest extends TestCase
{
    use RefreshDatabase;

    public function test_permit_application_records_and_exposes_audit_trail_per_step_and_field(): void
    {
        Storage::fake('public');

        $creator = User::factory()->create(['name' => 'Maria Santos']);
        $reviewer = User::factory()->admin()->create(['name' => 'Engr. Roberto Cruz']);
        $client = PermitClient::factory()->create();

        $permitType = LibPermitType::query()->create([
            'code' => 'BP',
            'name' => 'Building Permit',
            'sort_order' => 1,
            'is_active' => true,
        ]);
        LibPermitStatus::query()->create(['name' => 'On-Process', 'sort_order' => 1, 'is_active' => true]);
        LibPermitStatus::query()->create(['name' => 'For Review', 'sort_order' => 2, 'is_active' => true]);

        $step = $permitType->wizardSteps()->create([
            'title' => 'Barangay Zoning Certificate',
            'sort_order' => 10,
            'is_active' => true,
        ]);

        $step->fields()->create([
            'label' => 'Zoning Remarks',
            'field_key' => 'zoning_remarks',
            'field_type' => 'text',
            'is_required' => true,
            'sort_order' => 10,
        ]);

        $step->fields()->create([
            'label' => 'Zoning File',
            'field_key' => 'zoning_file',
            'field_type' => 'file',
            'is_required' => true,
            'sort_order' => 20,
        ]);

        // Creator files the initial application
        $this->actingAs($creator)
            ->post("/permit/filing/apply/{$client->id}", [
                'project_title' => 'Two-Storey Residence',
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
            ])
            ->assertRedirect(route('permit.filing.index'));

        $application = PermitApplication::query()->firstOrFail();

        $this->assertDatabaseHas('permit_application_audits', [
            'permit_application_id' => $application->id,
            'user_id' => $creator->id,
            'user_name' => 'Maria Santos',
            'field_key' => 'project_title',
            'action' => 'created',
            'new_value' => 'Two-Storey Residence',
        ]);

        // Reviewer updates base project_title and uploads/fills step 1 wizard fields
        $this->actingAs($reviewer)
            ->post("/permit/filing/applications/{$application->id}", [
                '_method' => 'put',
                'project_title' => 'Two-Storey Commercial Building',
                'permit_type' => 'Building Permit',
                'status' => 'For Review',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
                'wizard_data' => [
                    'zoning_remarks' => 'Cleared for commercial zone',
                ],
                'wizard_files' => [
                    'zoning_file' => UploadedFile::fake()->create('zoning-clearance.pdf', 120, 'application/pdf'),
                ],
            ])
            ->assertRedirect(route('permit.filing.index'));

        $this->assertDatabaseHas('permit_application_audits', [
            'permit_application_id' => $application->id,
            'user_id' => $reviewer->id,
            'user_name' => 'Engr. Roberto Cruz',
            'field_key' => 'project_title',
            'action' => 'updated',
            'old_value' => 'Two-Storey Residence',
            'new_value' => 'Two-Storey Commercial Building',
        ]);

        $this->assertDatabaseHas('permit_application_audits', [
            'permit_application_id' => $application->id,
            'user_id' => $reviewer->id,
            'user_name' => 'Engr. Roberto Cruz',
            'step_id' => $step->id,
            'step_title' => 'Barangay Zoning Certificate',
            'field_key' => 'zoning_file',
            'action' => 'uploaded',
            'new_value' => 'zoning-clearance.pdf',
        ]);

        // Edit view exposes stepAuditMap, fieldAuditMap, and auditLogs
        $this->actingAs($reviewer)
            ->get("/permit/filing/applications/{$application->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('stepAuditMap.base.user_name', 'Engr. Roberto Cruz')
                ->where("stepAuditMap.{$step->id}.user_name", 'Engr. Roberto Cruz')
                ->where('fieldAuditMap.project_title.user_name', 'Engr. Roberto Cruz')
                ->where('fieldAuditMap.construction_barangay.user_name', 'Maria Santos')
                ->where('fieldAuditMap.zoning_remarks.user_name', 'Engr. Roberto Cruz')
                ->where('fieldAuditMap.zoning_file.user_name', 'Engr. Roberto Cruz')
                ->where('fieldAuditMap.zoning_file.action', 'uploaded')
                ->has('auditLogs')
            );

        // Track view also exposes audit props
        $this->actingAs($creator)
            ->get("/permit/track/{$application->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where("stepAuditMap.{$step->id}.user_name", 'Engr. Roberto Cruz')
                ->where('fieldAuditMap.zoning_file.user_name', 'Engr. Roberto Cruz')
            );
    }

    public function test_details_and_individual_wizard_steps_can_be_saved_separately(): void
    {
        Storage::fake('public');

        $staff = User::factory()->create(['name' => 'Staff Encoder']);
        $admin = User::factory()->admin()->create(['name' => 'Admin Official']);
        $client = PermitClient::factory()->create();

        $permitType = LibPermitType::query()->create([
            'code' => 'BP',
            'name' => 'Building Permit',
            'sort_order' => 1,
            'is_active' => true,
        ]);
        LibPermitStatus::query()->create(['name' => 'On-Process', 'sort_order' => 1, 'is_active' => true]);
        LibPermitStatus::query()->create(['name' => 'For Review', 'sort_order' => 2, 'is_active' => true]);

        $step1 = $permitType->wizardSteps()->create([
            'title' => 'Barangay Clearance',
            'sort_order' => 10,
            'is_active' => true,
        ]);
        $step1->fields()->create([
            'label' => 'Clearance Number',
            'field_key' => 'clearance_number',
            'field_type' => 'text',
            'is_required' => true,
            'sort_order' => 10,
        ]);

        $step2 = $permitType->wizardSteps()->create([
            'title' => 'Assessor Clearance',
            'sort_order' => 20,
            'is_active' => true,
        ]);
        $step2->fields()->create([
            'label' => 'Tax Clearance File',
            'field_key' => 'tax_clearance_file',
            'field_type' => 'file',
            'is_required' => true,
            'sort_order' => 10,
        ]);

        $this->actingAs($staff)
            ->post("/permit/filing/apply/{$client->id}", [
                'project_title' => 'Initial Project',
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
            ])
            ->assertRedirect(route('permit.filing.index'));

        $application = PermitApplication::query()->firstOrFail();

        // Update details separately without filling Step 1 or Step 2
        $this->actingAs($staff)
            ->put("/permit/filing/applications/{$application->id}/details", [
                'project_title' => 'Updated Project Details',
                'permit_type' => 'Building Permit',
                'status' => 'For Review',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4100',
                'construction_longitude' => '125.8000',
            ])
            ->assertRedirect();

        $application->refresh();
        $this->assertSame('Updated Project Details', $application->project_title);
        $this->assertSame('For Review', $application->status);

        // Save Step 1 fails if Step 1 mandatory field is missing
        $this->actingAs($staff)
            ->put("/permit/filing/applications/{$application->id}/steps/{$step1->id}", [
                'wizard_data' => [],
            ])
            ->assertSessionHasErrors(['wizard_data.clearance_number']);

        // Releasing before steps are completed returns error
        $this->actingAs($staff)
            ->put("/permit/filing/applications/{$application->id}/release")
            ->assertRedirect()
            ->assertSessionHas('error');

        $this->assertNotSame('Completed - Permit Released', $application->fresh()->status);

        // Save Step 1 succeeds without needing Step 2 yet, and advances current step to Step 2
        $this->actingAs($staff)
            ->put("/permit/filing/applications/{$application->id}/steps/{$step1->id}", [
                'wizard_data' => [
                    'clearance_number' => 'BC-2026-001',
                ],
            ])
            ->assertRedirect();

        $application->refresh();
        $this->assertSame('BC-2026-001', $application->wizard_data['clearance_number']);
        $this->assertSame(2, $application->current_step_number);
        $this->assertSame('Assessor Clearance', $application->current_step_name);

        // Save Step 2 preserves Step 1 data and completes all steps
        $this->actingAs($staff)
            ->post("/permit/filing/applications/{$application->id}/steps/{$step2->id}", [
                '_method' => 'put',
                'wizard_files' => [
                    'tax_clearance_file' => UploadedFile::fake()->create('tax-clearance.pdf', 100, 'application/pdf'),
                ],
            ])
            ->assertRedirect();

        $application->refresh();
        $this->assertSame('BC-2026-001', $application->wizard_data['clearance_number']);
        $this->assertTrue($application->current_step_completed);

        // Non-admin cannot use track step/details endpoints; admin can
        $this->actingAs($staff)
            ->put("/permit/track/{$application->id}/details", [
                'project_title' => 'Blocked Staff Edit',
                'permit_type' => 'Building Permit',
                'status' => 'For Review',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4100',
                'construction_longitude' => '125.8000',
            ])
            ->assertForbidden();

        $this->actingAs($admin)
            ->put("/permit/track/{$application->id}/details", [
                'project_title' => 'Admin Tracked Update',
                'permit_type' => 'Building Permit',
                'status' => 'For Review',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4100',
                'construction_longitude' => '125.8000',
            ])
            ->assertRedirect();

        $this->assertSame('Admin Tracked Update', $application->fresh()->project_title);

        // Non-admin cannot release from track endpoint
        $this->actingAs($staff)
            ->put("/permit/track/{$application->id}/release")
            ->assertForbidden();

        // Release permit updates status to Completed - Permit Released and records audit trail
        $this->actingAs($staff)
            ->put("/permit/filing/applications/{$application->id}/release")
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertSame('Completed - Permit Released', $application->fresh()->status);
        $this->assertDatabaseHas('permit_application_audits', [
            'permit_application_id' => $application->id,
            'user_id' => $staff->id,
            'field_key' => 'status',
            'new_value' => 'Completed - Permit Released',
        ]);

        // Once completed, non-admin sees read-only edit page and cannot modify details, steps, or delete
        $this->actingAs($staff)
            ->get("/permit/filing/applications/{$application->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('canEdit', false));

        $this->actingAs($staff)
            ->put("/permit/filing/applications/{$application->id}/details", [
                'permit_type' => $application->permit_type,
                'status' => 'On-Process',
                'construction_barangay' => $application->construction_barangay,
                'construction_city_municipality' => $application->construction_city_municipality,
                'construction_province' => $application->construction_province,
                'construction_latitude' => $application->construction_latitude,
                'construction_longitude' => $application->construction_longitude,
            ])
            ->assertForbidden();

        $this->actingAs($staff)
            ->put("/permit/filing/applications/{$application->id}/steps/{$step1->id}", [
                'wizard_data' => ['clearance_number' => 'TAMPERED'],
            ])
            ->assertForbidden();

        $this->actingAs($staff)
            ->delete("/permit/filing/applications/{$application->id}")
            ->assertForbidden();

        // Admin can still edit and update a completed application
        $this->actingAs($admin)
            ->get("/permit/filing/applications/{$application->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('canEdit', true));

        $this->actingAs($admin)
            ->put("/permit/filing/applications/{$application->id}/details", [
                'permit_type' => $application->permit_type,
                'project_title' => 'Admin Post-Completion Update',
                'status' => 'Completed - Permit Released',
                'construction_barangay' => $application->construction_barangay,
                'construction_city_municipality' => $application->construction_city_municipality,
                'construction_province' => $application->construction_province,
                'construction_latitude' => $application->construction_latitude,
                'construction_longitude' => $application->construction_longitude,
            ])
            ->assertRedirect();

        $this->assertSame('Admin Post-Completion Update', $application->fresh()->project_title);
    }
}
