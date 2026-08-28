<?php

namespace Database\Seeders;

use App\Models\LibCategory;
use Illuminate\Database\Seeder;

class LibCategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['name' => 'Barangay Boundary', 'type' => 'gis_layer', 'color' => '#2563eb', 'description' => 'Official LGU barangay perimeter boundaries.'],
            ['name' => 'Infrastructure Project', 'type' => 'gis_layer', 'color' => '#f59e0b', 'description' => 'Municipal public works and engineering projects.'],
            ['name' => 'Hazard & Flood Zone', 'type' => 'gis_layer', 'color' => '#dc2626', 'description' => 'Monitored disaster risk areas and flood basins.'],
            ['name' => 'Eco-Tourism & Nature', 'type' => 'gis_layer', 'color' => '#16a34a', 'description' => 'Protected nature sanctuaries and tourism parks.'],
            ['name' => 'Public Facility', 'type' => 'location_tag', 'color' => '#10b981', 'description' => 'LGU buildings, health centers, and schools.'],
            ['name' => 'Emergency / Hazard', 'type' => 'location_tag', 'color' => '#ef4444', 'description' => 'Telemetry sensors, river gauges, and evacuation shelters.'],
            ['name' => 'Inspection Point', 'type' => 'location_tag', 'color' => '#6366f1', 'description' => 'Field engineering monitoring and QA sites.'],
            ['name' => 'Equipment Site', 'type' => 'location_tag', 'color' => '#8b5cf6', 'description' => 'Heavy equipment depots and material stockpiles.'],
            ['name' => 'Custom Zone', 'type' => 'general', 'color' => '#64748b', 'description' => 'Custom user-defined map zones.'],
        ];

        foreach ($categories as $cat) {
            LibCategory::updateOrCreate(
                ['name' => $cat['name']],
                $cat
            );
        }
    }
}
