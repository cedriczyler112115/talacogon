<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->boolean('is_approved')->default(true)->after('lib_user_level_id');
            $table->timestamp('approved_at')->nullable()->after('is_approved');
            $table->foreignUuid('approved_by')
                ->nullable()
                ->after('approved_at')
                ->constrained('users')
                ->nullOnDelete();

            $table->index('is_approved');
        });

        $now = now();

        DB::table('users')
            ->whereNull('approved_at')
            ->update([
                'is_approved' => true,
                'approved_at' => $now,
            ]);

        $settingsParent = DB::table('sidebar_menu_items')
            ->whereNull('parent_id')
            ->where('label', 'Settings')
            ->first();

        if ($settingsParent !== null) {
            $existing = DB::table('sidebar_menu_items')
                ->where('parent_id', $settingsParent->id)
                ->where('key', 'settings.users')
                ->first();

            if ($existing === null) {
                $menuId = (string) Str::uuid7();

                DB::table('sidebar_menu_items')->insert([
                    'id' => $menuId,
                    'parent_id' => $settingsParent->id,
                    'label' => 'User Approvals',
                    'key' => 'settings.users',
                    'href' => '/settings/users',
                    'icon' => 'UserCheck',
                    'sort_order' => 50,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);

                $adminLevel = DB::table('lib_user_levels')
                    ->whereRaw('LOWER(name) = ?', ['admin'])
                    ->orWhere('code', '1')
                    ->first();

                if ($adminLevel !== null) {
                    DB::table('lib_user_level_sidebar_menu_item')->insert([
                        'id' => (string) Str::uuid7(),
                        'lib_user_level_id' => $adminLevel->id,
                        'sidebar_menu_item_id' => $menuId,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('approved_by');
            $table->dropIndex(['is_approved']);
            $table->dropColumn(['is_approved', 'approved_at']);
        });
    }
};
