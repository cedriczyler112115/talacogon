<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('lib_user_levels', function (Blueprint $table): void {
            $table->id();
            $table->string('name')->unique();
            $table->text('description')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('lib_user_level_sidebar_menu_item', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('lib_user_level_id')
                ->constrained('lib_user_levels')
                ->cascadeOnDelete();
            $table->foreignId('sidebar_menu_item_id')
                ->constrained('sidebar_menu_items')
                ->cascadeOnDelete();
            $table->timestamps();

            $table->unique(
                ['lib_user_level_id', 'sidebar_menu_item_id'],
                'lib_user_level_sidebar_menu_unique',
            );
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->foreignId('lib_user_level_id')
                ->nullable()
                ->after('role')
                ->constrained('lib_user_levels')
                ->nullOnDelete();
        });

        $now = now();

        $adminId = DB::table('lib_user_levels')->insertGetId([
            'name' => 'Admin',
            'description' => 'Full administrative access across all system modules and settings.',
            'sort_order' => 10,
            'is_active' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $staffId = DB::table('lib_user_levels')->insertGetId([
            'name' => 'Staff',
            'description' => 'Standard staff access for permit filing, tracking, and daily operations.',
            'sort_order' => 20,
            'is_active' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $librariesParent = DB::table('sidebar_menu_items')
            ->whereNull('parent_id')
            ->where('label', 'Libraries')
            ->first();

        if ($librariesParent !== null) {
            $exists = DB::table('sidebar_menu_items')
                ->where('parent_id', $librariesParent->id)
                ->where('key', 'libraries.user-levels')
                ->exists();

            if (! $exists) {
                DB::table('sidebar_menu_items')->insert([
                    'parent_id' => $librariesParent->id,
                    'label' => 'User Level',
                    'key' => 'libraries.user-levels',
                    'href' => '/libraries/user-levels',
                    'icon' => 'Shield',
                    'sort_order' => 6,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        $settingsParent = DB::table('sidebar_menu_items')
            ->whereNull('parent_id')
            ->where('label', 'Settings')
            ->first();

        if ($settingsParent !== null) {
            $exists = DB::table('sidebar_menu_items')
                ->where('parent_id', $settingsParent->id)
                ->where('key', 'settings.access-level')
                ->exists();

            if (! $exists) {
                DB::table('sidebar_menu_items')->insert([
                    'parent_id' => $settingsParent->id,
                    'label' => 'Access Level',
                    'key' => 'settings.access-level',
                    'href' => '/settings/access-level',
                    'icon' => 'KeyRound',
                    'sort_order' => 40,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        $allMenuItems = DB::table('sidebar_menu_items')
            ->get(['id', 'key']);

        $adminRows = [];
        $staffRows = [];

        foreach ($allMenuItems as $menuItem) {
            $adminRows[] = [
                'lib_user_level_id' => $adminId,
                'sidebar_menu_item_id' => $menuItem->id,
                'created_at' => $now,
                'updated_at' => $now,
            ];

            if (! in_array($menuItem->key, ['settings.sidebar-menu', 'settings.access-level'], true)) {
                $staffRows[] = [
                    'lib_user_level_id' => $staffId,
                    'sidebar_menu_item_id' => $menuItem->id,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
        }

        if ($adminRows !== []) {
            DB::table('lib_user_level_sidebar_menu_item')->insert($adminRows);
        }

        if ($staffRows !== []) {
            DB::table('lib_user_level_sidebar_menu_item')->insert($staffRows);
        }

        DB::table('users')
            ->whereRaw("LOWER(COALESCE(role, 'user')) = 'admin'")
            ->update(['lib_user_level_id' => $adminId]);

        DB::table('users')
            ->whereRaw("LOWER(COALESCE(role, 'user')) != 'admin'")
            ->update(['lib_user_level_id' => $staffId]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('lib_user_level_id');
        });

        Schema::dropIfExists('lib_user_level_sidebar_menu_item');
        Schema::dropIfExists('lib_user_levels');
    }
};
