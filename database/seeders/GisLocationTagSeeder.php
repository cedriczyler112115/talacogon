<?php

namespace Database\Seeders;

use App\Models\GisLocationTag;
use App\Models\LibBarangay;
use Illuminate\Database\Seeder;

class GisLocationTagSeeder extends Seeder
{
    public function run(): void
    {
        $sanIsidro = LibBarangay::where('name', 'San Isidro')->first();
        $sanNicolas = LibBarangay::where('name', 'San Nicolas')->first();
        $sabangGibung = LibBarangay::where('name', 'Sabang Gibung')->first();
        $sanAgustin = LibBarangay::where('name', 'San Agustin')->first();

        $tags = [
            [
                'title' => 'Talacogon Municipal Hall & Command Center',
                'barangay_id' => $sanIsidro?->id,
                'barangay_name' => 'San Isidro',
                'category' => 'Public Facility',
                'status' => 'Active',
                'latitude' => 8.4505,
                'longitude' => 125.7865,
                'icon_type' => 'building',
                'color' => '#2563eb',
                'description' => 'Main municipal administrative center, disaster command office, and engineering desk.',
                'custom_fields' => [
                    ['label' => 'Office Head', 'value' => 'Municipal Engineer Office'],
                    ['label' => 'Hotline', 'value' => '(085) 839-1022'],
                    ['label' => 'Operating Hours', 'value' => 'Mon-Fri 8:00 AM - 5:00 PM'],
                ],
            ],
            [
                'title' => 'Agusan River Water Level Telemetry Station',
                'barangay_id' => $sabangGibung?->id,
                'barangay_name' => 'Sabang Gibung',
                'category' => 'Emergency / Hazard',
                'status' => 'Active',
                'latitude' => 8.4160,
                'longitude' => 125.7720,
                'icon_type' => 'hazard',
                'color' => '#dc2626',
                'description' => 'Real-time hydrological river sensor monitoring seasonal water height and erosion risks.',
                'custom_fields' => [
                    ['label' => 'Sensor Status', 'value' => 'Operational (Live Transmission)'],
                    ['label' => 'Warning Threshold', 'value' => '7.5 Meters (Alert Level 2)'],
                    ['label' => 'Monitored By', 'value' => 'MDRRMO & DPWH Caraga'],
                ],
            ],
            [
                'title' => 'Gibong Bridge Concrete Armor Project',
                'barangay_id' => $sanNicolas?->id,
                'barangay_name' => 'San Nicolas',
                'category' => 'Infrastructure Project',
                'status' => 'Under Construction',
                'latitude' => 8.4415,
                'longitude' => 125.7830,
                'icon_type' => 'construction',
                'color' => '#f59e0b',
                'description' => 'PHP 18.5M slope protection and bridge abutment reinforcement project.',
                'custom_fields' => [
                    ['label' => 'Contractor', 'value' => 'Caraga Highway Builders Corp.'],
                    ['label' => 'Project Progress', 'value' => '68% Completed'],
                    ['label' => 'Target Completion', 'value' => 'November 2026'],
                ],
            ],
            [
                'title' => 'Talacogon District Hospital',
                'barangay_id' => $sanAgustin?->id,
                'barangay_name' => 'San Agustin',
                'category' => 'Public Facility',
                'status' => 'Active',
                'latitude' => 8.4530,
                'longitude' => 125.7890,
                'icon_type' => 'building',
                'color' => '#10b981',
                'description' => 'Primary level-1 healthcare hospital and 24/7 emergency response facility.',
                'custom_fields' => [
                    ['label' => 'Bed Capacity', 'value' => '50 Emergency Beds'],
                    ['label' => 'Medical Director', 'value' => 'Dr. Arnaldo G. Ramos'],
                    ['label' => 'Ambulance Unit', 'value' => '2 Standby Rescue Ambulances'],
                ],
            ],
        ];

        foreach ($tags as $tag) {
            GisLocationTag::updateOrCreate(
                ['title' => $tag['title']],
                $tag
            );
        }
    }
}
