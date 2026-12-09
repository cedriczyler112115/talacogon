<?php

namespace Database\Seeders;

use App\Models\LibOccupancyType;
use App\Models\LibPermitStatus;
use App\Models\LibPermitType;
use App\Models\LibScopeOfWork;
use App\Models\LibUserLevel;
use App\Models\SidebarMenuItem;
use Illuminate\Database\Seeder;

class PermitLibrarySeeder extends Seeder
{
    /**
     * Seed default Permit Type, Scope of Work, Occupancy Type, and sidebar menu links.
     */
    public function run(): void
    {
        $permitTypes = [
            ['code' => 'BP', 'name' => 'Building Permit', 'description' => 'Main permit for building construction, alteration, or repair.', 'sort_order' => 10],
            ['code' => 'EP', 'name' => 'Electrical Permit', 'description' => 'Permit for electrical wiring and power installation.', 'sort_order' => 20],
            ['code' => 'PSP', 'name' => 'Plumbing / Sanitary Permit', 'description' => 'Permit for plumbing, water supply, and sanitary systems.', 'sort_order' => 30],
            ['code' => 'MP', 'name' => 'Mechanical Permit', 'description' => 'Permit for HVAC, elevators, boilers, and mechanical equipment.', 'sort_order' => 40],
            ['code' => 'FP', 'name' => 'Fencing Permit', 'description' => 'Permit for perimeter walls and property fencing.', 'sort_order' => 50],
            ['code' => 'DP', 'name' => 'Demolition Permit', 'description' => 'Permit for partial or complete demolition of structures.', 'sort_order' => 60],
        ];

        foreach ($permitTypes as $item) {
            LibPermitType::query()->updateOrCreate(
                ['name' => $item['name']],
                [...$item, 'is_active' => true],
            );
        }

        $scopeOfWorks = [
            ['name' => 'New Construction', 'description' => 'Construction of a brand new building or structure.', 'sort_order' => 10],
            ['name' => 'Renovation', 'description' => 'Interior or exterior remodeling and modernization.', 'sort_order' => 20],
            ['name' => 'Addition / Extension', 'description' => 'Expanding floor area or adding stories to an existing structure.', 'sort_order' => 30],
            ['name' => 'Repair / Alteration', 'description' => 'Structural or non-structural repair and modification.', 'sort_order' => 40],
            ['name' => 'Conversion', 'description' => 'Change in use or occupancy classification of a building.', 'sort_order' => 50],
            ['name' => 'Demolition', 'description' => 'Removal or tearing down of an existing structure.', 'sort_order' => 60],
        ];

        foreach ($scopeOfWorks as $item) {
            LibScopeOfWork::query()->updateOrCreate(
                ['name' => $item['name']],
                [...$item, 'is_active' => true],
            );
        }

        $occupancyTypes = [
            ['name' => 'Residential', 'description' => 'Single-family dwellings, duplexes, apartments, and boarding houses.', 'sort_order' => 10],
            ['name' => 'Commercial', 'description' => 'Retail stores, offices, banks, restaurants, and business establishments.', 'sort_order' => 20],
            ['name' => 'Institutional', 'description' => 'Schools, hospitals, churches, and government facilities.', 'sort_order' => 30],
            ['name' => 'Industrial', 'description' => 'Factories, warehouses, processing plants, and workshops.', 'sort_order' => 40],
            ['name' => 'Agricultural', 'description' => 'Barns, rice mills, poultry houses, and farm storage structures.', 'sort_order' => 50],
            ['name' => 'Mixed-Use', 'description' => 'Combined residential and commercial occupancy.', 'sort_order' => 60],
        ];

        foreach ($occupancyTypes as $item) {
            LibOccupancyType::query()->updateOrCreate(
                ['name' => $item['name']],
                [...$item, 'is_active' => true],
            );
        }

        $permitStatuses = [
            ['name' => 'On-Process', 'color' => '#f59e0b', 'description' => 'Initial status for newly filed permit applications.', 'sort_order' => 10],
            ['name' => 'For Review', 'color' => '#0284c7', 'description' => 'Under technical evaluation by engineering staff.', 'sort_order' => 20],
            ['name' => 'For Inspection', 'color' => '#6366f1', 'description' => 'Scheduled or awaiting on-site field inspection.', 'sort_order' => 30],
            ['name' => 'Approved', 'color' => '#10b981', 'description' => 'Approved by the Building Official.', 'sort_order' => 40],
            ['name' => 'Released', 'color' => '#059669', 'description' => 'Permit released to the applicant.', 'sort_order' => 50],
            ['name' => 'Rejected', 'color' => '#ef4444', 'description' => 'Returned or disapproved due to unmet requirements.', 'sort_order' => 60],
        ];

        foreach ($permitStatuses as $item) {
            LibPermitStatus::query()->updateOrCreate(
                ['name' => $item['name']],
                [...$item, 'is_active' => true],
            );
        }

        $userLevels = [
            ['code' => '1', 'name' => 'Admin', 'description' => 'Full administrative access across all system modules and settings.', 'sort_order' => 10],
            ['code' => '2', 'name' => 'Staff', 'description' => 'Standard staff access for permit filing, tracking, and daily operations.', 'sort_order' => 20],
        ];

        foreach ($userLevels as $item) {
            LibUserLevel::query()->updateOrCreate(
                ['name' => $item['name']],
                [...$item, 'is_active' => true],
            );
        }

        $librariesParent = SidebarMenuItem::query()->firstOrCreate(
            ['parent_id' => null, 'label' => 'Libraries'],
            [
                'key' => 'libraries',
                'href' => '/libraries',
                'icon' => 'SquareLibrary',
                'sort_order' => 13,
                'is_active' => true,
            ],
        );

        $libraryChildren = [
            ['key' => 'libraries.permit-types', 'label' => 'Permit Type', 'href' => '/libraries/permit-types', 'icon' => 'FileMinusCorner', 'sort_order' => 1],
            ['key' => 'libraries.scope-of-work', 'label' => 'Scope of Work', 'href' => '/libraries/scope-of-work', 'icon' => 'Telescope', 'sort_order' => 2],
            ['key' => 'libraries.occupancy-type', 'label' => 'Occupancy Type', 'href' => '/libraries/occupancy-type', 'icon' => 'FileAxis3d', 'sort_order' => 3],
            ['key' => 'libraries.permit-wizards', 'label' => 'Permit Wizard', 'href' => '/libraries/permit-wizards', 'icon' => 'ListChecks', 'sort_order' => 4],
            ['key' => 'libraries.permit-statuses', 'label' => 'Permit Status', 'href' => '/libraries/permit-statuses', 'icon' => 'BadgeCheck', 'sort_order' => 5],
            ['key' => 'libraries.user-levels', 'label' => 'User Level', 'href' => '/libraries/user-levels', 'icon' => 'Shield', 'sort_order' => 6],
        ];

        foreach ($libraryChildren as $child) {
            SidebarMenuItem::query()->firstOrCreate(
                ['parent_id' => $librariesParent->id, 'label' => $child['label']],
                [
                    'key' => $child['key'],
                    'href' => $child['href'],
                    'icon' => $child['icon'],
                    'sort_order' => $child['sort_order'],
                    'is_active' => true,
                ],
            );
        }
    }
}
