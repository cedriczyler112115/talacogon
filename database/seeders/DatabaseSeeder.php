<?php

namespace Database\Seeders;

use App\Models\LibUserLevel;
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

        $adminLevelId = LibUserLevel::query()
            ->where('code', '1')
            ->orWhereRaw('LOWER(name) = ?', ['admin'])
            ->value('id');
        $staffLevelId = LibUserLevel::query()
            ->whereRaw('LOWER(name) = ?', ['staff'])
            ->value('id');

        User::updateOrCreate(
            ['email' => 'engineering.admin@talacogon.gov.ph'],
            [
                'name' => 'Engineering Administrator',
                'lib_user_level_id' => $adminLevelId,
                'password' => Hash::make('Talacogon@123'),
            ],
        );

        User::updateOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'lib_user_level_id' => $staffLevelId,
                'password' => Hash::make('password'),
            ],
        );
    }
}
