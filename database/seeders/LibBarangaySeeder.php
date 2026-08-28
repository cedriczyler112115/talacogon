<?php

namespace Database\Seeders;

use App\Models\LibBarangay;
use Illuminate\Database\Seeder;

class LibBarangaySeeder extends Seeder
{
    public function run(): void
    {
        $barangays = [
            [
                'name' => 'Batucan',
                'population_2020' => 2160,
                'classification' => 'Rural',
                'color' => '#f59e0b',
            ],
            [
                'name' => 'Buena Gracia',
                'population_2020' => 2187,
                'classification' => 'Rural',
                'color' => '#8b5cf6',
            ],
            [
                'name' => 'Causwagan',
                'population_2020' => 3132,
                'classification' => 'Rural',
                'color' => '#ec4899',
            ],
            [
                'name' => 'Culi',
                'population_2020' => 566,
                'classification' => 'Rural',
                'color' => '#14b8a6',
            ],
            [
                'name' => 'Del Monte',
                'population_2020' => 7777,
                'classification' => 'Rural',
                'color' => '#f97316',
            ],
            [
                'name' => 'Desamparados',
                'population_2020' => 1864,
                'classification' => 'Rural',
                'color' => '#06b6d4',
            ],
            [
                'name' => 'La Flora',
                'population_2020' => 1397,
                'classification' => 'Rural',
                'color' => '#84cc16',
            ],
            [
                'name' => 'Labnig',
                'population_2020' => 3426,
                'classification' => 'Rural',
                'color' => '#a855f7',
            ],
            [
                'name' => 'Maharlika',
                'population_2020' => 961,
                'classification' => 'Rural',
                'color' => '#eab308',
            ],
            [
                'name' => 'Marbon',
                'population_2020' => 1844,
                'classification' => 'Rural',
                'color' => '#64748b',
            ],
            [
                'name' => 'Sabang Gibung',
                'population_2020' => 833,
                'classification' => 'Rural',
                'color' => '#ef4444',
            ],
            [
                'name' => 'San Agustin',
                'population_2020' => 4012,
                'classification' => 'Urban',
                'color' => '#3b82f6',
            ],
            [
                'name' => 'San Isidro',
                'population_2020' => 987,
                'classification' => 'Urban',
                'color' => '#10b981',
            ],
            [
                'name' => 'San Nicolas',
                'population_2020' => 2360,
                'classification' => 'Urban',
                'color' => '#6366f1',
            ],
            [
                'name' => 'Zamora',
                'population_2020' => 1316,
                'classification' => 'Rural',
                'color' => '#d97706',
            ],
            [
                'name' => 'Zillovia',
                'population_2020' => 4856,
                'classification' => 'Rural',
                'color' => '#059669',
            ],
        ];

        foreach ($barangays as $b) {
            LibBarangay::updateOrCreate(
                ['name' => $b['name']],
                $b
            );
        }
    }
}
