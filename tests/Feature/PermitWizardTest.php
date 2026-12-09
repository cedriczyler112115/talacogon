<?php

namespace Tests\Feature;

use App\Console\Commands\ServeCommand;
use App\Models\LibPermitType;
use App\Models\PermitApplication;
use App\Models\PermitApplicationFile;
use App\Models\PermitClient;
use App\Models\PermitWizardField;
use App\Models\PermitWizardStep;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use ReflectionMethod;
use Symfony\Component\Console\Input\ArrayInput;
use Tests\TestCase;

class PermitWizardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_access_permit_wizard_builder_routes(): void
    {
        $permitType = LibPermitType::query()->create(['code' => 'BP', 'name' => 'Building Permit', 'sort_order' => 1]);
        $step = $permitType->wizardSteps()->create(['title' => 'Step 2', 'sort_order' => 10]);
        $field = $step->fields()->create([
            'label' => 'Area',
            'field_key' => 'area',
            'field_type' => 'number',
            'is_required' => true,
            'sort_order' => 10,
        ]);

        $this->get('/libraries/permit-wizards')->assertRedirect('/login');
        $this->post("/libraries/permit-wizards/{$permitType->id}/steps", [])->assertRedirect('/login');
        $this->put("/libraries/permit-wizards/steps/{$step->id}", [])->assertRedirect('/login');
        $this->delete("/libraries/permit-wizards/steps/{$step->id}")->assertRedirect('/login');
        $this->post("/libraries/permit-wizards/steps/{$step->id}/fields", [])->assertRedirect('/login');
        $this->put("/libraries/permit-wizards/fields/{$field->id}", [])->assertRedirect('/login');
        $this->delete("/libraries/permit-wizards/fields/{$field->id}")->assertRedirect('/login');
    }

    public function test_authenticated_user_can_crud_wizard_steps_and_fields_per_permit_type(): void
    {
        $user = User::factory()->create();
        $permitType = LibPermitType::query()->create(['code' => 'BP', 'name' => 'Building Permit', 'sort_order' => 1]);

        $this->actingAs($user)
            ->get('/libraries/permit-wizards')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Libraries/PermitWizard')
                ->where('selectedPermitTypeId', $permitType->id)
                ->has('permitTypes', 1)
            );

        $this->actingAs($user)
            ->post("/libraries/permit-wizards/{$permitType->id}/steps", [
                'title' => 'Engineering Specifications',
                'description' => 'Structural and technical details',
                'sort_order' => 10,
                'is_active' => true,
            ])
            ->assertRedirect("/libraries/permit-wizards?permit_type_id={$permitType->id}")
            ->assertSessionHas('success');

        $step = PermitWizardStep::query()->firstOrFail();

        $this->actingAs($user)
            ->put("/libraries/permit-wizards/steps/{$step->id}", [
                'title' => 'Structural Specifications',
                'description' => 'Updated description',
                'sort_order' => 20,
                'is_active' => true,
            ])
            ->assertRedirect("/libraries/permit-wizards?permit_type_id={$permitType->id}");

        $this->assertSame('Structural Specifications', $step->fresh()->title);

        $this->actingAs($user)
            ->post("/libraries/permit-wizards/steps/{$step->id}/fields", [
                'label' => 'Structure Material',
                'field_type' => 'select',
                'options' => ['Concrete', 'Steel Frame'],
                'placeholder' => 'Select material',
                'is_required' => true,
                'sort_order' => 10,
            ])
            ->assertRedirect("/libraries/permit-wizards?permit_type_id={$permitType->id}");

        $field = PermitWizardField::query()->firstOrFail();
        $this->assertSame('structure_material', $field->field_key);
        $this->assertTrue($field->is_required);
        $this->assertSame(['Concrete', 'Steel Frame'], $field->options);

        $this->actingAs($user)
            ->put("/libraries/permit-wizards/fields/{$field->id}", [
                'label' => 'Primary Material',
                'field_type' => 'text',
                'placeholder' => 'Enter material',
                'is_required' => false,
                'sort_order' => 15,
            ])
            ->assertRedirect("/libraries/permit-wizards?permit_type_id={$permitType->id}");

        $field->refresh();
        $this->assertSame('Primary Material', $field->label);
        $this->assertSame('primary_material', $field->field_key);
        $this->assertFalse($field->is_required);

        $this->actingAs($user)
            ->delete("/libraries/permit-wizards/fields/{$field->id}")
            ->assertRedirect("/libraries/permit-wizards?permit_type_id={$permitType->id}");

        $this->assertDatabaseMissing('permit_wizard_fields', ['id' => $field->id]);

        $this->actingAs($user)
            ->delete("/libraries/permit-wizards/steps/{$step->id}")
            ->assertRedirect("/libraries/permit-wizards?permit_type_id={$permitType->id}");

        $this->assertDatabaseMissing('permit_wizard_steps', ['id' => $step->id]);
    }

    public function test_apply_and_update_permit_validate_mandatory_dynamic_fields_and_store_wizard_data(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $client = PermitClient::factory()->create();
        $permitType = LibPermitType::query()->create(['code' => 'BP', 'name' => 'Building Permit', 'sort_order' => 1, 'is_active' => true]);

        $activeStep = $permitType->wizardSteps()->create([
            'title' => 'Technical Specifications',
            'sort_order' => 10,
            'is_active' => true,
        ]);

        $permitType->wizardSteps()->create([
            'title' => 'Archived Step',
            'sort_order' => 20,
            'is_active' => false,
        ]);

        $activeStep->fields()->create([
            'label' => 'Floor Area',
            'field_key' => 'floor_area',
            'field_type' => 'number',
            'is_required' => true,
            'sort_order' => 10,
        ]);

        $activeStep->fields()->create([
            'label' => 'Building Material',
            'field_key' => 'building_material',
            'field_type' => 'select',
            'options' => ['Concrete', 'Steel'],
            'is_required' => true,
            'sort_order' => 20,
        ]);

        $activeStep->fields()->create([
            'label' => 'Blueprint File',
            'field_key' => 'blueprint_file',
            'field_type' => 'file',
            'is_required' => true,
            'sort_order' => 30,
        ]);

        $activeStep->fields()->create([
            'label' => 'Optional Remarks',
            'field_key' => 'optional_remarks',
            'field_type' => 'text',
            'is_required' => false,
            'sort_order' => 40,
        ]);

        $this->actingAs($user)
            ->get("/permit/filing/apply/{$client->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/ApplicationForm')
                ->has('permitTypes.0.active_wizard_steps', 1)
                ->where('permitTypes.0.active_wizard_steps.0.title', 'Technical Specifications')
                ->has('permitTypes.0.active_wizard_steps.0.fields', 4)
            );

        // Creating an application only requires base application details & location (wizard steps are optional on create)
        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [
                'project_title' => 'Initial Filing',
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
            ])
            ->assertRedirect(route('permit.filing.index'));

        $initialApp = PermitApplication::query()->where('project_title', 'Initial Filing')->firstOrFail();

        // Updating an application enforces mandatory dynamic wizard fields
        $this->actingAs($user)
            ->put("/permit/filing/applications/{$initialApp->id}", [
                'project_title' => 'Initial Filing',
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
                'wizard_data' => [
                    'optional_remarks' => 'N/A',
                ],
            ])
            ->assertSessionHasErrors([
                'wizard_data.floor_area',
                'wizard_data.building_material',
                'wizard_files.blueprint_file',
            ]);

        $blueprint = UploadedFile::fake()->create('blueprint.pdf', 120, 'application/pdf');

        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [
                'project_title' => 'Commercial Building',
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
                'wizard_data' => [
                    'floor_area' => '240.5',
                    'building_material' => 'Concrete',
                ],
                'wizard_files' => [
                    'blueprint_file' => $blueprint,
                ],
            ])
            ->assertRedirect(route('permit.filing.index'));

        $application = PermitApplication::query()->where('project_title', 'Commercial Building')->firstOrFail();

        $this->assertSame('240.5', $application->wizard_data['floor_area']);
        $this->assertSame('Concrete', $application->wizard_data['building_material']);
        $this->assertArrayNotHasKey('optional_remarks', $application->wizard_data);

        $storedFilePath = $application->wizard_data['blueprint_file']['path'] ?? null;
        $this->assertNotNull($storedFilePath);
        $this->assertStringStartsWith('permit-applications/'.now()->format('Y/m').'/', $storedFilePath);
        Storage::disk('public')->assertExists($storedFilePath);

        $fileRecord = PermitApplicationFile::query()
            ->where('permit_application_id', $application->id)
            ->where('field_key', 'blueprint_file')
            ->first();
        $this->assertNotNull($fileRecord);
        $this->assertSame('blueprint.pdf', $fileRecord->original_name);
        $this->assertSame($storedFilePath, $fileRecord->path);
        $this->assertSame($user->id, $fileRecord->uploaded_by);

        // Index payload omits heavy wizard_data JSON, while show endpoint lazy-loads it for the View modal
        $this->actingAs($user)
            ->get('/permit/filing')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->missing('applications.data.0.wizard_data')
                ->where('applications.data.0.current_step_name', 'Technical Specifications')
                ->where('applications.data.0.current_step_completed', true)
            );

        $this->actingAs($user)
            ->getJson("/permit/filing/applications/{$application->id}")
            ->assertOk()
            ->assertJsonPath('id', $application->id)
            ->assertJsonPath('wizard_data.floor_area', '240.5')
            ->assertJsonPath('files.blueprint_file.name', 'blueprint.pdf')
            ->assertJsonPath('files.blueprint_file.path', $storedFilePath);

        // Atomic sequence counter was recorded
        $prefix = 'BP'.now()->format('ym').'-';
        $this->assertSame(2, (int) DB::table('permit_application_sequences')->where('prefix', $prefix)->value('last_sequence'));

        // Updating without uploading a new file keeps the existing file and passes mandatory file validation
        $this->actingAs($user)
            ->post("/permit/filing/applications/{$application->id}", [
                '_method' => 'put',
                'project_title' => 'Commercial Building Phase 2',
                'permit_type' => 'Building Permit',
                'status' => 'For Review',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
                'wizard_data' => [
                    'floor_area' => '310',
                    'building_material' => 'Steel',
                    'optional_remarks' => 'Verified dimensions',
                ],
            ])
            ->assertRedirect(route('permit.filing.index'));

        $application->refresh();
        $this->assertSame('310', $application->wizard_data['floor_area']);
        $this->assertSame('Steel', $application->wizard_data['building_material']);
        $this->assertSame('Verified dimensions', $application->wizard_data['optional_remarks']);
        $this->assertSame($storedFilePath, $application->wizard_data['blueprint_file']['path']);

        // Removing a mandatory file on update fails validation unless a replacement file is provided
        $this->actingAs($user)
            ->post("/permit/filing/applications/{$application->id}", [
                '_method' => 'put',
                'permit_type' => 'Building Permit',
                'status' => 'For Review',
                'construction_barangay' => 'San Nicolas',
                'wizard_data' => [
                    'floor_area' => '310',
                    'building_material' => 'Steel',
                ],
                'wizard_removed_files' => [
                    'blueprint_file' => '1',
                ],
            ])
            ->assertSessionHasErrors(['wizard_files.blueprint_file']);

        // Deleting the application removes its uploaded wizard file and normalized file record
        $this->actingAs($user)
            ->delete("/permit/filing/applications/{$application->id}")
            ->assertRedirect(route('permit.filing.index'));

        Storage::disk('public')->assertMissing($storedFilePath);
        $this->assertDatabaseMissing('permit_application_files', ['id' => $fileRecord->id]);
    }

    public function test_edit_and_index_report_the_clients_current_wizard_step_and_accept_step_name_status(): void
    {
        $user = User::factory()->create();
        $client = PermitClient::factory()->create();
        $permitType = LibPermitType::query()->create(['code' => 'BP', 'name' => 'Building Permit', 'sort_order' => 1, 'is_active' => true]);

        $stepTwo = $permitType->wizardSteps()->create([
            'title' => 'Structural Review',
            'sort_order' => 10,
            'is_active' => true,
        ]);

        $stepTwo->fields()->create([
            'label' => 'Engineer Name',
            'field_key' => 'engineer_name',
            'field_type' => 'text',
            'is_required' => true,
            'sort_order' => 10,
        ]);

        $application = PermitApplication::factory()->create([
            'permit_client_id' => $client->id,
            'permit_type' => 'Building Permit',
            'construction_barangay' => 'San Nicolas',
            'wizard_data' => [],
            'status' => 'Pending',
        ]);

        $this->actingAs($user)
            ->get('/permit/filing')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('applications.data.0.current_step_number', 1)
                ->where('applications.data.0.current_step_name', 'Structural Review')
                ->where('applications.data.0.current_step_completed', false)
            );

        $this->actingAs($user)
            ->get("/permit/filing/applications/{$application->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/ApplicationForm')
                ->where('currentStepInfo.index', 0)
                ->where('currentStepInfo.number', 1)
                ->where('currentStepInfo.name', 'Structural Review')
                ->where('currentStepInfo.completed', false)
            );

        $this->actingAs($user)
            ->put("/permit/filing/applications/{$application->id}", [
                'permit_type' => 'Building Permit',
                'status' => 'Structural Review',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
                'wizard_data' => [
                    'engineer_name' => 'Engr. Reyes',
                ],
            ])
            ->assertRedirect(route('permit.filing.index'));

        $this->actingAs($user)
            ->get('/permit/filing')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('applications.data.0.status', 'Structural Review')
                ->where('applications.data.0.current_step_completed', true)
            );

        // Adding a new mandatory step via PermitWizardController resyncs cached step tracking on existing applications
        $this->actingAs($user)
            ->post("/libraries/permit-wizards/{$permitType->id}/steps", [
                'title' => 'Final Sign-off',
                'sort_order' => 20,
                'is_active' => true,
            ])
            ->assertRedirect();

        $newStep = PermitWizardStep::query()->where('title', 'Final Sign-off')->firstOrFail();

        $this->actingAs($user)
            ->post("/libraries/permit-wizards/steps/{$newStep->id}/fields", [
                'label' => 'Inspector Clearance',
                'field_type' => 'text',
                'is_required' => true,
                'sort_order' => 10,
            ])
            ->assertRedirect();

        $application->refresh();
        $this->assertSame('Final Sign-off', $application->current_step_name);
        $this->assertFalse($application->current_step_completed);
    }

    public function test_wizard_allows_all_image_types_including_tiff_and_pdf_but_rejects_disallowed_files(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $client = PermitClient::factory()->create();
        $permitType = LibPermitType::query()->create(['code' => 'BP', 'name' => 'Building Permit', 'sort_order' => 1, 'is_active' => true]);

        $step = $permitType->wizardSteps()->create([
            'title' => 'Scanned Attachments',
            'sort_order' => 10,
            'is_active' => true,
        ]);

        $step->fields()->create([
            'label' => 'Scanned Survey TIFF',
            'field_key' => 'scanned_survey_tiff',
            'field_type' => 'file',
            'is_required' => true,
            'sort_order' => 10,
        ]);

        $step->fields()->create([
            'label' => 'Site Photo WEBP',
            'field_key' => 'site_photo_webp',
            'field_type' => 'file',
            'is_required' => false,
            'sort_order' => 20,
        ]);

        $step->fields()->create([
            'label' => 'Supporting Document PDF',
            'field_key' => 'supporting_document_pdf',
            'field_type' => 'file',
            'is_required' => true,
            'sort_order' => 30,
        ]);

        // Reject unsupported non-image, non-PDF files
        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
                'wizard_files' => [
                    'scanned_survey_tiff' => UploadedFile::fake()->create('notes.txt', 10, 'text/plain'),
                    'supporting_document_pdf' => UploadedFile::fake()->create('plan.pdf', 100, 'application/pdf'),
                ],
            ])
            ->assertSessionHasErrors(['wizard_files.scanned_survey_tiff']);

        // Allow TIFF, WEBP/image, and PDF uploads
        $tiffFile = UploadedFile::fake()->create('survey-map.tiff', 250, 'image/tiff');
        $webpFile = UploadedFile::fake()->create('site-photo.webp', 150, 'image/webp');
        $pdfFile = UploadedFile::fake()->create('structural-plan.pdf', 300, 'application/pdf');

        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [
                'project_title' => 'Warehouse Annex',
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
                'wizard_files' => [
                    'scanned_survey_tiff' => $tiffFile,
                    'site_photo_webp' => $webpFile,
                    'supporting_document_pdf' => $pdfFile,
                ],
            ])
            ->assertRedirect(route('permit.filing.index'));

        $application = PermitApplication::query()->firstOrFail();

        $this->assertDatabaseHas('permit_application_files', [
            'permit_application_id' => $application->id,
            'field_key' => 'scanned_survey_tiff',
            'original_name' => 'survey-map.tiff',
        ]);
        $this->assertDatabaseHas('permit_application_files', [
            'permit_application_id' => $application->id,
            'field_key' => 'site_photo_webp',
            'original_name' => 'site-photo.webp',
        ]);
        $this->assertDatabaseHas('permit_application_files', [
            'permit_application_id' => $application->id,
            'field_key' => 'supporting_document_pdf',
            'original_name' => 'structural-plan.pdf',
        ]);

        // Client portrait upload also accepts TIFF and rejects PDF
        $this->actingAs($user)
            ->post('/permit/register', [
                'last_name' => 'Lopez',
                'first_name' => 'Elena',
                'middle_initial' => 'D.',
                'tin' => '321-654-987-000',
                'profile_photo' => UploadedFile::fake()->create('id.pdf', 50, 'application/pdf'),
                'barangay' => 'San Nicolas',
                'zip_code' => '8510',
                'contact_number' => '09171112233',
            ])
            ->assertSessionHasErrors(['profile_photo']);

        $this->actingAs($user)
            ->post('/permit/register', [
                'last_name' => 'Lopez',
                'first_name' => 'Elena',
                'middle_initial' => 'D.',
                'tin' => '321-654-987-000',
                'profile_photo' => UploadedFile::fake()->create('portrait.tiff', 80, 'image/tiff'),
                'barangay' => 'San Nicolas',
                'zip_code' => '8510',
                'contact_number' => '09171112233',
            ])
            ->assertRedirect(route('permit.register'));
    }

    public function test_wizard_accepts_pdfs_with_leading_bom_and_up_to_20mb_size_limit(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $client = PermitClient::factory()->create();
        $permitType = LibPermitType::query()->create(['code' => 'BP', 'name' => 'Building Permit', 'sort_order' => 1, 'is_active' => true]);

        $step = $permitType->wizardSteps()->create([
            'title' => 'Large Plans',
            'sort_order' => 10,
            'is_active' => true,
        ]);

        $step->fields()->create([
            'label' => 'Blueprint PDF',
            'field_key' => 'blueprint_pdf',
            'field_type' => 'file',
            'is_required' => true,
            'sort_order' => 10,
        ]);

        // PDF with leading UTF-8 BOM / whitespace that causes finfo to report text/plain instead of application/pdf
        $offsetHeaderPdf = UploadedFile::fake()->createWithContent(
            'cad-export.pdf',
            "\xEF\xBB\xBF\n%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF",
        );

        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
                'wizard_files' => [
                    'blueprint_pdf' => $offsetHeaderPdf,
                ],
            ])
            ->assertRedirect(route('permit.filing.index'));

        // Files larger than 20 MB (20480 KB) are rejected, while 20 MB passes
        $oversizedPdf = UploadedFile::fake()->create('too-large.pdf', 20500, 'application/pdf');

        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
                'wizard_files' => [
                    'blueprint_pdf' => $oversizedPdf,
                ],
            ])
            ->assertSessionHasErrors(['wizard_files.blueprint_pdf']);

        $maxAllowedPdf = UploadedFile::fake()->create('twenty-mb.pdf', 20480, 'application/pdf');

        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [
                'permit_type' => 'Building Permit',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
                'wizard_files' => [
                    'blueprint_pdf' => $maxAllowedPdf,
                ],
            ])
            ->assertRedirect(route('permit.filing.index'));
    }

    public function test_serve_command_passes_25m_upload_and_50m_post_limits(): void
    {
        $command = Artisan::all()['serve'] ?? null;

        $this->assertInstanceOf(ServeCommand::class, $command);

        $inputProperty = new \ReflectionProperty($command, 'input');
        $inputProperty->setValue($command, new ArrayInput([], $command->getDefinition()));

        $method = new ReflectionMethod($command, 'serverCommand');
        $args = $method->invoke($command);

        $this->assertContains('upload_max_filesize=25M', $args);
        $this->assertContains('post_max_size=50M', $args);
        $this->assertContains('max_file_uploads=20', $args);
    }
}
