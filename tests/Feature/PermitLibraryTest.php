<?php

namespace Tests\Feature;

use App\Models\LibOccupancyType;
use App\Models\LibPermitStatus;
use App\Models\LibPermitType;
use App\Models\LibScopeOfWork;
use App\Models\PermitApplication;
use App\Models\PermitClient;
use App\Models\SidebarMenuItem;
use App\Models\User;
use Database\Seeders\PermitLibrarySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PermitLibraryTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_access_library_crud_routes(): void
    {
        foreach (['permit-types', 'scope-of-work', 'occupancy-type', 'permit-statuses', 'user-levels'] as $slug) {
            $this->get("/libraries/{$slug}")->assertRedirect('/login');
            $this->post("/libraries/{$slug}", [])->assertRedirect('/login');
            $this->put("/libraries/{$slug}/1", [])->assertRedirect('/login');
            $this->delete("/libraries/{$slug}/1")->assertRedirect('/login');
        }
    }

    public function test_seeder_populates_libraries_and_sidebar_menu_items(): void
    {
        $this->seed(PermitLibrarySeeder::class);

        $this->assertTrue(Schema::hasColumn('lib_permit_types', 'code'));
        $this->assertFalse(Schema::hasColumn('lib_scope_of_works', 'code'));
        $this->assertFalse(Schema::hasColumn('lib_occupancy_types', 'code'));

        $this->assertGreaterThan(0, LibPermitType::query()->count());
        $this->assertGreaterThan(0, LibScopeOfWork::query()->count());
        $this->assertGreaterThan(0, LibOccupancyType::query()->count());
        $this->assertGreaterThan(0, LibPermitStatus::query()->count());
        $this->assertTrue(LibPermitStatus::query()->where('name', 'On-Process')->exists());

        $librariesMenu = SidebarMenuItem::query()->whereNull('parent_id')->where('label', 'Libraries')->first();
        $this->assertNotNull($librariesMenu);
        $this->assertSame('Libraries', $librariesMenu->label);
        $this->assertTrue($librariesMenu->is_active);

        $children = SidebarMenuItem::query()
            ->where('parent_id', $librariesMenu->id)
            ->orderBy('sort_order')
            ->pluck('href')
            ->all();

        $this->assertSame([
            '/libraries/permit-types',
            '/libraries/scope-of-work',
            '/libraries/occupancy-type',
            '/libraries/permit-wizards',
            '/libraries/permit-statuses',
            '/libraries/user-levels',
        ], $children);
    }

    public function test_authenticated_user_can_perform_crud_on_all_libraries(): void
    {
        $user = User::factory()->create();

        $cases = [
            'permit-types' => ['model' => LibPermitType::class, 'has_code' => true, 'has_color' => false],
            'scope-of-work' => ['model' => LibScopeOfWork::class, 'has_code' => false, 'has_color' => false],
            'occupancy-type' => ['model' => LibOccupancyType::class, 'has_code' => false, 'has_color' => false],
            'permit-statuses' => ['model' => LibPermitStatus::class, 'has_code' => false, 'has_color' => true],
        ];

        foreach ($cases as $slug => $config) {
            $modelClass = $config['model'];
            $hasCode = $config['has_code'];
            $hasColor = $config['has_color'];

            $this->actingAs($user)
                ->get("/libraries/{$slug}")
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Libraries/Index')
                    ->where('library.slug', $slug)
                    ->where('library.has_code', $hasCode)
                    ->where('library.has_color', $hasColor)
                );

            $this->actingAs($user)
                ->post("/libraries/{$slug}", [
                    ...($hasCode ? ['code' => 'TST'] : []),
                    ...($hasColor ? ['color' => '#10b981'] : []),
                    'name' => "Sample {$slug}",
                    'description' => 'Sample description',
                    'sort_order' => 10,
                    'is_active' => true,
                ])
                ->assertRedirect("/libraries/{$slug}")
                ->assertSessionHas('success');

            $record = $modelClass::query()->where('name', "Sample {$slug}")->firstOrFail();
            if ($hasColor) {
                $this->assertSame('#10b981', $record->color);
            }

            $this->actingAs($user)
                ->get("/libraries/{$slug}?search=Sample+{$slug}")
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->where('items.total', 1)
                );

            $this->actingAs($user)
                ->post("/libraries/{$slug}", [
                    'name' => "Sample {$slug}",
                    'sort_order' => 20,
                ])
                ->assertSessionHasErrors(['name']);

            $this->actingAs($user)
                ->put("/libraries/{$slug}/{$record->id}", [
                    ...($hasCode ? ['code' => 'UPD'] : []),
                    ...($hasColor ? ['color' => '#f59e0b'] : []),
                    'name' => "Updated {$slug}",
                    'description' => 'Updated description',
                    'sort_order' => 5,
                    'is_active' => false,
                ])
                ->assertRedirect("/libraries/{$slug}")
                ->assertSessionHas('success');

            $record->refresh();
            $this->assertSame("Updated {$slug}", $record->name);
            if ($hasCode) {
                $this->assertSame('UPD', $record->code);
            }
            if ($hasColor) {
                $this->assertSame('#f59e0b', $record->color);
            }
            $this->assertFalse($record->is_active);

            $this->actingAs($user)
                ->delete("/libraries/{$slug}/{$record->id}")
                ->assertRedirect("/libraries/{$slug}")
                ->assertSessionHas('success');

            $this->assertDatabaseMissing($record->getTable(), ['id' => $record->id]);
        }
    }

    public function test_libraries_index_supports_pagination_search_and_status_filter(): void
    {
        $user = User::factory()->create();

        for ($i = 1; $i <= 12; $i++) {
            LibPermitType::query()->create([
                'code' => "PT{$i}",
                'name' => "Permit Type {$i}",
                'sort_order' => $i,
                'is_active' => $i <= 10,
            ]);
        }

        $this->actingAs($user)
            ->get('/libraries/permit-types')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Libraries/Index')
                ->where('items.total', 12)
                ->where('items.last_page', 2)
                ->has('items.data', 10)
            );

        $this->actingAs($user)
            ->get('/libraries/permit-types?status=inactive')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.total', 2)
                ->has('items.data', 2)
            );

        $this->actingAs($user)
            ->get('/libraries/permit-types?search=Permit+Type+12')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.total', 1)
                ->where('items.data.0.code', 'PT12')
            );
    }

    public function test_application_form_loads_active_libraries_and_stores_permit_type(): void
    {
        $user = User::factory()->create();
        $client = PermitClient::factory()->create();

        LibPermitType::query()->create(['code' => 'BP', 'name' => 'Building Permit', 'sort_order' => 1, 'is_active' => true]);
        LibPermitType::query()->create(['code' => 'OLD', 'name' => 'Archived Permit', 'sort_order' => 2, 'is_active' => false]);
        LibScopeOfWork::query()->create(['name' => 'New Construction', 'sort_order' => 1, 'is_active' => true]);
        LibOccupancyType::query()->create(['name' => 'Residential', 'sort_order' => 1, 'is_active' => true]);
        LibPermitStatus::query()->create(['name' => 'On-Process', 'color' => '#3b82f6', 'sort_order' => 1, 'is_active' => true]);
        LibPermitStatus::query()->create(['name' => 'Awaiting Endorsement', 'color' => '#8b5cf6', 'sort_order' => 2, 'is_active' => true]);
        LibPermitStatus::query()->create(['name' => 'Archived Status', 'color' => '#6b7280', 'sort_order' => 3, 'is_active' => false]);

        $this->actingAs($user)
            ->get("/permit/filing/apply/{$client->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/ApplicationForm')
                ->has('permitTypes', 1)
                ->where('permitTypes.0.code', 'BP')
                ->where('permitTypes.0.name', 'Building Permit')
                ->has('scopeOfWorks', 1)
                ->missing('scopeOfWorks.0.code')
                ->has('occupancyTypes', 1)
                ->missing('occupancyTypes.0.code')
                ->has('permitStatuses', 2)
                ->where('permitStatuses.0.name', 'On-Process')
                ->where('permitStatuses.1.name', 'Awaiting Endorsement')
            );

        $this->actingAs($user)
            ->post("/permit/filing/apply/{$client->id}", [
                'project_title' => 'New House',
                'permit_type' => 'Building Permit',
                'scope_of_work' => 'New Construction',
                'occupancy_type' => 'Residential',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
            ])
            ->assertRedirect(route('permit.filing.index'));

        $application = PermitApplication::query()->firstOrFail();
        $this->assertSame('Building Permit', $application->permit_type);
        $this->assertSame('New Construction', $application->scope_of_work);
        $this->assertSame('Residential', $application->occupancy_type);
        $this->assertSame('On-Process', $application->status);

        $this->actingAs($user)
            ->put("/permit/filing/applications/{$application->id}", [
                'project_title' => 'New House',
                'permit_type' => 'Building Permit',
                'scope_of_work' => 'New Construction',
                'occupancy_type' => 'Residential',
                'construction_barangay' => 'San Nicolas',
                'construction_latitude' => '8.4069',
                'construction_longitude' => '125.7951',
                'status' => 'Awaiting Endorsement',
            ])
            ->assertRedirect(route('permit.filing.index'));

        $application->refresh();
        $this->assertSame('Awaiting Endorsement', $application->status);
    }

    public function test_permit_types_table_supports_sorting_by_columns(): void
    {
        $user = User::factory()->create();

        LibPermitType::query()->create(['code' => 'EP', 'name' => 'Electrical Permit', 'sort_order' => 20, 'is_active' => true]);
        LibPermitType::query()->create(['code' => 'BP', 'name' => 'Building Permit', 'sort_order' => 10, 'is_active' => true]);
        LibPermitType::query()->create(['code' => 'FP', 'name' => 'Fencing Permit', 'sort_order' => 30, 'is_active' => false]);

        $this->actingAs($user)
            ->get('/libraries/permit-types?sort=name&direction=desc')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.sort', 'name')
                ->where('filters.direction', 'desc')
                ->where('items.data.0.name', 'Fencing Permit')
                ->where('items.data.1.name', 'Electrical Permit')
                ->where('items.data.2.name', 'Building Permit')
            );

        $this->actingAs($user)
            ->get('/libraries/permit-types?sort=code&direction=asc')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.sort', 'code')
                ->where('filters.direction', 'asc')
                ->where('items.data.0.code', 'BP')
                ->where('items.data.1.code', 'EP')
                ->where('items.data.2.code', 'FP')
            );

        $this->actingAs($user)
            ->get('/libraries/permit-types?sort=sort_order&direction=desc')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.sort', 'sort_order')
                ->where('filters.direction', 'desc')
                ->where('items.data.0.sort_order', 30)
                ->where('items.data.1.sort_order', 20)
                ->where('items.data.2.sort_order', 10)
            );
    }
}
