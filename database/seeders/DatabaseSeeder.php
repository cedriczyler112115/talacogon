<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $this->call(EngineeringSidebarMenuSeeder::class);
        $this->call(LibCategorySeeder::class);
        $this->call(LibStatusSeeder::class);
        $this->call(LibBarangaySeeder::class);
        $this->call(GisMapLayerSeeder::class);
        $this->call(GisLocationTagSeeder::class);
        $this->call(PermitLibrarySeeder::class);

        User::updateOrCreate(
            ['email' => 'engineering.admin@talacogon.gov.ph'],
            [
                'name' => 'Engineering Administrator',
                'password' => Hash::make('Talacogon@123'),
            ],
        );

        User::updateOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'password' => Hash::make('password'),
            ],
        );
    }
}
