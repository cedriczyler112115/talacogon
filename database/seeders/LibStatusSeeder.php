<?php

namespace Database\Seeders;

use App\Models\LibStatus;
use Illuminate\Database\Seeder;

class LibStatusSeeder extends Seeder
{
    public function run(): void
    {
        $statuses = [
            ['name' => 'Active', 'color' => '#10b981', 'description' => 'Fully operational or active.'],
            ['name' => 'Under Construction', 'color' => '#f59e0b', 'description' => 'Currently under engineering construction.'],
            ['name' => 'Maintenance', 'color' => '#6366f1', 'description' => 'Scheduled for repair or maintenance.'],
            ['name' => 'Completed', 'color' => '#059669', 'description' => 'Project finished and turned over.'],
            ['name' => 'Critical', 'color' => '#ef4444', 'description' => 'High risk or urgent attention required.'],
            ['name' => 'Pending', 'color' => '#64748b', 'description' => 'Awaiting approval or funding.'],
        ];

        foreach ($statuses as $st) {
            LibStatus::updateOrCreate(
                ['name' => $st['name']],
                $st
            );
        }
    }
}
