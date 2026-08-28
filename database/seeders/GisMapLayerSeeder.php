<?php

namespace Database\Seeders;

use App\Models\GisMapLayer;
use Illuminate\Database\Seeder;

class GisMapLayerSeeder extends Seeder
{
    public function run(): void
    {
        $layers = [
            [
                'name' => 'San Isidro Urban Zone',
                'category' => 'Barangay Boundary',
                'shape_type' => 'polygon',
                'color' => '#2563eb',
                'border_color' => '#1d4ed8',
                'visible' => true,
                'description' => 'Primary urban administration hub and commercial district of Talacogon.',
                'custom_fields' => [
                    ['label' => 'Barangay Captain', 'value' => 'Hon. Roberto M. Dela Cruz'],
                    ['label' => 'Population', 'value' => '4,850'],
                    ['label' => 'Land Area', 'value' => '12.4 km²'],
                    ['label' => 'Active Infrastructure Projects', 'value' => '3 Projects (PHP 14.8M)'],
                    ['label' => 'Key Facilities', 'value' => 'Municipal Hall, District Hospital, Plaza'],
                ],
                'center' => [8.4505, 125.7865],
                'coordinates' => [
                    [8.4460, 125.7810],
                    [8.4485, 125.7800],
                    [8.4520, 125.7805],
                    [8.4555, 125.7830],
                    [8.4560, 125.7875],
                    [8.4540, 125.7925],
                    [8.4505, 125.7930],
                    [8.4460, 125.7915],
                    [8.4455, 125.7860],
                ],
            ],
            [
                'name' => 'San Nicolas Market Zone',
                'category' => 'Barangay Boundary',
                'shape_type' => 'polygon',
                'color' => '#059669',
                'border_color' => '#047857',
                'visible' => true,
                'description' => 'Central commercial market and transport terminal sector.',
                'custom_fields' => [
                    ['label' => 'Barangay Captain', 'value' => 'Hon. Maria Elena V. Santos'],
                    ['label' => 'Population', 'value' => '4,120'],
                    ['label' => 'Land Area', 'value' => '10.8 km²'],
                    ['label' => 'Active Infrastructure Projects', 'value' => '2 Projects (PHP 11.2M)'],
                    ['label' => 'Key Facilities', 'value' => 'Public Market, Central Elem, Bus Terminal'],
                ],
                'center' => [8.4410, 125.7855],
                'coordinates' => [
                    [8.4360, 125.7805],
                    [8.4455, 125.7800],
                    [8.4460, 125.7860],
                    [8.4460, 125.7915],
                    [8.4420, 125.7920],
                    [8.4370, 125.7910],
                    [8.4355, 125.7850],
                ],
            ],
            [
                'name' => 'Agusan River High Flood Risk Zone',
                'category' => 'Hazard & Flood Zone',
                'shape_type' => 'polygon',
                'color' => '#dc2626',
                'border_color' => '#991b1b',
                'visible' => true,
                'description' => 'Monitored flood basin along Agusan River & Gibong confluence subject to seasonal rising water.',
                'custom_fields' => [
                    ['label' => 'Risk Level', 'value' => 'High Flood & Erosion Vulnerability'],
                    ['label' => 'Monitored Basins', 'value' => 'Gibong & Agusan River Intersections'],
                    ['label' => 'Evacuation Facilities', 'value' => 'Sabang Gibong & Zamora Centers'],
                    ['label' => 'Emergency Response Contact', 'value' => 'Talacogon MDRRMO (+63 917 999 8811)'],
                    ['label' => 'Active Dike Project', 'value' => 'PHP 18.5M Riverbank Dike Armor (Ongoing)'],
                ],
                'center' => [8.4150, 125.7730],
                'coordinates' => [
                    [8.4050, 125.7610],
                    [8.4160, 125.7610],
                    [8.4240, 125.7610],
                    [8.4240, 125.7800],
                    [8.4360, 125.7805],
                    [8.4355, 125.7850],
                    [8.4160, 125.7850],
                    [8.4050, 125.7850],
                    [8.4040, 125.7720],
                ],
            ],
            [
                'name' => 'Lake La Flora Eco-Tourism Sanctuary',
                'category' => 'Eco-Tourism & Nature',
                'shape_type' => 'polygon',
                'color' => '#16a34a',
                'border_color' => '#15803d',
                'visible' => true,
                'description' => 'Protected natural wetland and eco-park featuring water lily craft livelihood and biodiversity protection.',
                'custom_fields' => [
                    ['label' => 'Zone Classification', 'value' => 'Protected Inland Eco-Tourism Site'],
                    ['label' => 'Managing Body', 'value' => 'LGU Tourism Office & La Flora Coop'],
                    ['label' => 'Key Attractions', 'value' => 'Lake Boardwalk, Water Lily Handicrafts'],
                    ['label' => 'Ongoing Development', 'value' => 'Eco-Park Tourist Dock (PHP 8.0M)'],
                ],
                'center' => [8.4560, 125.7505],
                'coordinates' => [
                    [8.4440, 125.7410],
                    [8.4550, 125.7390],
                    [8.4680, 125.7410],
                    [8.4680, 125.7550],
                    [8.4580, 125.7600],
                    [8.4440, 125.7600],
                ],
            ],
            [
                'name' => 'Zillovia Rice Grain & Irrigation Corridor',
                'category' => 'Infrastructure Project',
                'shape_type' => 'polygon',
                'color' => '#7c3aed',
                'border_color' => '#6d28d9',
                'visible' => true,
                'description' => 'Agricultural development hub with communal rice warehouses and farm-to-market road access.',
                'custom_fields' => [
                    ['label' => 'Agricultural Type', 'value' => 'Irrigated Rice & Grain Storage'],
                    ['label' => 'Infrastructure Status', 'value' => 'FMR Concrete Paving (PHP 10.5M)'],
                    ['label' => 'Beneficiary Farmers', 'value' => 'Over 450 Rice Farming Households'],
                    ['label' => 'Facility', 'value' => 'Communal Grain Dryer & Solar Warehouse'],
                ],
                'center' => [8.4785, 125.7680],
                'coordinates' => [
                    [8.4680, 125.7540],
                    [8.4750, 125.7520],
                    [8.4840, 125.7535],
                    [8.4910, 125.7600],
                    [8.4900, 125.7720],
                    [8.4840, 125.7810],
                    [8.4680, 125.7810],
                    [8.4680, 125.7720],
                    [8.4680, 125.7600],
                ],
            ],
        ];

        foreach ($layers as $layer) {
            GisMapLayer::firstOrCreate(
                ['name' => $layer['name']],
                $layer
            );
        }
    }
}
