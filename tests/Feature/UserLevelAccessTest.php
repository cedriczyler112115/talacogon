<?php

namespace Tests\Feature;

use App\Models\LibUserLevel;
use App\Models\SidebarMenuItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UserLevelAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_level_library_supports_full_crud_and_seeds_admin_and_staff(): void
    {
        $user = User::factory()->admin()->create();

        $this->actingAs($user)
            ->get('/libraries/user-levels')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Libraries/Index')
                ->where('library.slug', 'user-levels')
                ->where('library.title', 'User Level')
                ->has('items.data', 2)
                ->where('items.data.0.name', 'Admin')
                ->where('items.data.1.name', 'Staff')
            );

        $this->actingAs($user)
            ->post('/libraries/user-levels', [
                'name' => 'Inspector',
                'description' => 'Field inspection user level.',
                'sort_order' => 30,
                'is_active' => true,
            ])
            ->assertRedirect('/libraries/user-levels');

        $created = LibUserLevel::query()->where('name', 'Inspector')->firstOrFail();

        $this->actingAs($user)
            ->put("/libraries/user-levels/{$created->id}", [
                'name' => 'Field Inspector',
                'description' => 'Updated inspector level.',
                'sort_order' => 25,
                'is_active' => false,
            ])
            ->assertRedirect('/libraries/user-levels');

        $this->assertDatabaseHas('lib_user_levels', [
            'id' => $created->id,
            'name' => 'Field Inspector',
            'sort_order' => 25,
            'is_active' => false,
        ]);

        $this->actingAs($user)
            ->delete("/libraries/user-levels/{$created->id}")
            ->assertRedirect('/libraries/user-levels');

        $this->assertDatabaseMissing('lib_user_levels', [
            'id' => $created->id,
        ]);
    }

    public function test_access_level_page_lists_user_levels_and_updates_sidebar_permissions(): void
    {
        $admin = User::factory()->admin()->create();
        $staffLevel = LibUserLevel::query()->where('name', 'Staff')->firstOrFail();

        $dashboard = SidebarMenuItem::query()->create([
            'label' => 'Dashboard',
            'key' => 'dashboard',
            'href' => '/dashboard',
            'icon' => 'LayoutDashboard',
            'sort_order' => 10,
            'is_active' => true,
        ]);

        $settings = SidebarMenuItem::query()->create([
            'label' => 'Settings',
            'key' => 'settings',
            'icon' => 'Settings2',
            'sort_order' => 900,
            'is_active' => true,
        ]);

        $accessLevelMenu = SidebarMenuItem::query()->create([
            'parent_id' => $settings->id,
            'label' => 'Access Level',
            'key' => 'settings.access-level',
            'href' => '/settings/access-level',
            'icon' => 'KeyRound',
            'sort_order' => 40,
            'is_active' => true,
        ]);

        SidebarMenuItem::query()->create([
            'parent_id' => $settings->id,
            'label' => 'Inactive Submenu',
            'key' => 'settings.inactive',
            'href' => '/settings/inactive',
            'icon' => 'Ban',
            'sort_order' => 50,
            'is_active' => false,
        ]);

        SidebarMenuItem::query()->create([
            'label' => 'Inactive Top Menu',
            'key' => 'inactive.top',
            'href' => '/inactive',
            'icon' => 'Ban',
            'sort_order' => 950,
            'is_active' => false,
        ]);

        $this->actingAs($admin)
            ->get('/settings/access-level')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Settings/AccessLevel/Index')
                ->has('userLevels', 2)
                ->has('menuItems', 2)
                ->has('menuItems.1.children', 1)
                ->where('menuItems.1.children.0.label', 'Access Level')
            );

        $this->actingAs($admin)
            ->put("/settings/access-level/{$staffLevel->id}", [
                'sidebar_menu_item_ids' => [$dashboard->id],
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('lib_user_level_sidebar_menu_item', [
            'lib_user_level_id' => $staffLevel->id,
            'sidebar_menu_item_id' => $dashboard->id,
        ]);

        $this->assertDatabaseMissing('lib_user_level_sidebar_menu_item', [
            'lib_user_level_id' => $staffLevel->id,
            'sidebar_menu_item_id' => $accessLevelMenu->id,
        ]);
    }

    public function test_sidebar_menu_items_are_filtered_by_users_assigned_user_level(): void
    {
        $adminLevel = LibUserLevel::query()->where('name', 'Admin')->firstOrFail();
        $staffLevel = LibUserLevel::query()->where('name', 'Staff')->firstOrFail();

        $dashboard = SidebarMenuItem::query()->create([
            'label' => 'Dashboard',
            'key' => 'dashboard',
            'href' => '/dashboard',
            'icon' => 'LayoutDashboard',
            'sort_order' => 10,
            'is_active' => true,
        ]);

        $permitParent = SidebarMenuItem::query()->create([
            'label' => 'Permit',
            'key' => 'permit',
            'icon' => 'FileCheck2',
            'sort_order' => 20,
            'is_active' => true,
        ]);

        $trackChild = SidebarMenuItem::query()->create([
            'parent_id' => $permitParent->id,
            'label' => 'Track',
            'key' => 'permit.track',
            'href' => '/permit/track',
            'icon' => 'Search',
            'sort_order' => 3,
            'is_active' => true,
        ]);

        $settingsParent = SidebarMenuItem::query()->create([
            'label' => 'Settings',
            'key' => 'settings',
            'icon' => 'Settings2',
            'sort_order' => 900,
            'is_active' => true,
        ]);

        $accessLevelChild = SidebarMenuItem::query()->create([
            'parent_id' => $settingsParent->id,
            'label' => 'Access Level',
            'key' => 'settings.access-level',
            'href' => '/settings/access-level',
            'icon' => 'KeyRound',
            'sort_order' => 40,
            'is_active' => true,
        ]);

        $adminLevel->sidebarMenuItems()->sync([
            $dashboard->id,
            $permitParent->id,
            $trackChild->id,
            $settingsParent->id,
            $accessLevelChild->id,
        ]);

        // Only assign Track child to Staff; Permit parent should still appear with Track child, Settings should not.
        $staffLevel->sidebarMenuItems()->sync([$trackChild->id]);

        $staffUser = User::factory()->create([
            'lib_user_level_id' => $staffLevel->id,
        ]);

        $adminUser = User::factory()->admin()->create([
            'lib_user_level_id' => $adminLevel->id,
        ]);

        $customCodeOneLevel = LibUserLevel::query()->create([
            'code' => '1',
            'name' => 'Building Official',
            'sort_order' => 15,
            'is_active' => true,
        ]);

        $customAdminUser = User::factory()->create([
            'lib_user_level_id' => $customCodeOneLevel->id,
        ]);

        $this->assertFalse($staffUser->isAdmin());
        $this->assertTrue($adminUser->isAdmin());
        $this->assertTrue($customAdminUser->isAdmin());

        $this->actingAs($staffUser)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('sidebarMenuItems', 1)
                ->where('sidebarMenuItems.0.label', 'Permit')
                ->has('sidebarMenuItems.0.children', 1)
                ->where('sidebarMenuItems.0.children.0.label', 'Track')
            );

        $this->actingAs($adminUser)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('sidebarMenuItems', 3)
            );
    }
}
