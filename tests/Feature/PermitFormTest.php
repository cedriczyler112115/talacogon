<?php

namespace Tests\Feature;

use App\Models\PermitForm;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PermitFormTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_access_permit_forms_routes(): void
    {
        $this->get('/forms')->assertRedirect('/login');
        $this->post('/forms', [])->assertRedirect('/login');
        $this->delete('/forms/1')->assertRedirect('/login');
    }

    public function test_admin_can_upload_pdf_only_and_delete_while_non_admin_is_read_only(): void
    {
        Storage::fake('public');

        $admin = User::factory()->admin()->create();
        $staff = User::factory()->create();

        // Non-admin cannot upload
        $this->actingAs($staff)
            ->post('/forms', [
                'file' => UploadedFile::fake()->create('building-form.pdf', 100, 'application/pdf'),
            ])
            ->assertForbidden();

        // Non-PDF file is rejected for admin
        $this->actingAs($admin)
            ->post('/forms', [
                'file' => UploadedFile::fake()->image('not-a-pdf.png'),
            ])
            ->assertSessionHasErrors(['file']);

        // Multiple PDF upload by admin succeeds with no file size limitation
        $this->actingAs($admin)
            ->post('/forms', [
                'files' => [
                    UploadedFile::fake()->create('Building-Permit-Form.pdf', 150, 'application/pdf'),
                    UploadedFile::fake()->create('Large-Architectural-Plans.pdf', 25600, 'application/pdf'),
                ],
            ])
            ->assertRedirect(route('forms.index'));

        $this->assertSame(2, PermitForm::query()->count());
        $form = PermitForm::query()->where('original_name', 'Building-Permit-Form.pdf')->firstOrFail();
        $largeForm = PermitForm::query()->where('original_name', 'Large-Architectural-Plans.pdf')->firstOrFail();
        Storage::disk('public')->assertExists($form->path);
        Storage::disk('public')->assertExists($largeForm->path);

        // Staff views /forms with canManage = false, can download, and cannot delete
        $this->actingAs($staff)
            ->get('/forms')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('PermitForms/Index')
                ->where('canManage', false)
                ->where('filters.per_page', 16)
                ->has('forms.data', 2)
                ->where('forms.data.0.original_name', 'Building-Permit-Form.pdf')
                ->where('forms.data.0.url', '/storage/'.ltrim($form->path, '/'))
            );

        $this->actingAs($staff)
            ->get("/forms/{$form->id}/download")
            ->assertOk()
            ->assertDownload('Building-Permit-Form.pdf');

        $this->actingAs($staff)
            ->delete("/forms/{$form->id}")
            ->assertForbidden();

        // Admin views /forms with canManage = true and can delete
        $this->actingAs($admin)
            ->get('/forms')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('PermitForms/Index')
                ->where('canManage', true)
            );

        $storedPath = $form->path;

        $this->actingAs($admin)
            ->delete("/forms/{$form->id}")
            ->assertRedirect(route('forms.index'));

        $this->assertDatabaseMissing('permit_forms', ['id' => $form->id]);
        Storage::disk('public')->assertMissing($storedPath);
    }

    public function test_permit_forms_support_filename_sorting_search_and_pagination(): void
    {
        $admin = User::factory()->admin()->create();

        $filenames = [
            'Zoning-Clearance.pdf',
            'Application-Building-Permit.pdf',
            'Electrical-Permit-Form.pdf',
            'Sanitary-Permit-Form.pdf',
            'Fencing-Permit-Form.pdf',
            'Mechanical-Permit-Form.pdf',
            'Demolition-Permit-Form.pdf',
            'Occupancy-Certificate-Form.pdf',
            'Excavation-Permit-Form.pdf',
            'Signage-Permit-Form.pdf',
        ];

        foreach ($filenames as $name) {
            PermitForm::query()->create([
                'original_name' => $name,
                'disk' => 'public',
                'path' => 'permit-forms/2026/12/'.$name,
                'mime_type' => 'application/pdf',
                'size' => 1024,
                'uploaded_by' => $admin->id,
            ]);
        }

        // Default asc sorting + pagination (8 per page)
        $this->actingAs($admin)
            ->get('/forms?per_page=8')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.sort', 'asc')
                ->where('forms.total', 10)
                ->where('forms.last_page', 2)
                ->has('forms.data', 8)
                ->where('forms.data.0.original_name', 'Application-Building-Permit.pdf')
            );

        // Page 2
        $this->actingAs($admin)
            ->get('/forms?per_page=8&page=2')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('forms.current_page', 2)
                ->has('forms.data', 2)
                ->where('forms.data.1.original_name', 'Zoning-Clearance.pdf')
            );

        // Descending filename sort
        $this->actingAs($admin)
            ->get('/forms?sort=desc&per_page=8')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.sort', 'desc')
                ->where('forms.data.0.original_name', 'Zoning-Clearance.pdf')
            );

        // Search by filename
        $this->actingAs($admin)
            ->get('/forms?search=Electrical')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('forms.total', 1)
                ->where('forms.data.0.original_name', 'Electrical-Permit-Form.pdf')
            );

        // Numeric / natural sorting (1, 2, 10 instead of 1, 10, 2)
        PermitForm::query()->delete();
        foreach (['10. Electrical.pdf', '2. Sanitary.pdf', '1. Building.pdf'] as $numberedName) {
            PermitForm::query()->create([
                'original_name' => $numberedName,
                'disk' => 'public',
                'path' => 'permit-forms/2026/12/'.$numberedName,
                'mime_type' => 'application/pdf',
                'size' => 1024,
                'uploaded_by' => $admin->id,
            ]);
        }

        $this->actingAs($admin)
            ->get('/forms?sort_by=number&sort=asc')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.sort_by', 'number')
                ->where('filters.sort', 'asc')
                ->where('forms.data.0.original_name', '1. Building.pdf')
                ->where('forms.data.1.original_name', '2. Sanitary.pdf')
                ->where('forms.data.2.original_name', '10. Electrical.pdf')
            );

        $this->actingAs($admin)
            ->get('/forms?sort_by=number&sort=desc')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.sort_by', 'number')
                ->where('filters.sort', 'desc')
                ->where('forms.data.0.original_name', '10. Electrical.pdf')
                ->where('forms.data.1.original_name', '2. Sanitary.pdf')
                ->where('forms.data.2.original_name', '1. Building.pdf')
            );
    }
}
