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
        if (! Schema::hasColumn('lib_user_levels', 'code')) {
            Schema::table('lib_user_levels', function (Blueprint $table): void {
                $table->string('code', 50)->nullable()->after('id');
                $table->index('code');
            });
        }

        DB::table('lib_user_levels')
            ->where('name', 'Admin')
            ->update(['code' => '1']);

        DB::table('lib_user_levels')
            ->where('name', 'Staff')
            ->update(['code' => '2']);

        $adminId = DB::table('lib_user_levels')->where('name', 'Admin')->value('id');
        $staffId = DB::table('lib_user_levels')->where('name', 'Staff')->value('id');

        if (Schema::hasColumn('users', 'role')) {
            if ($adminId !== null) {
                DB::table('users')
                    ->whereNull('lib_user_level_id')
                    ->whereRaw("LOWER(COALESCE(role, 'user')) = 'admin'")
                    ->update(['lib_user_level_id' => $adminId]);
            }

            if ($staffId !== null) {
                DB::table('users')
                    ->whereNull('lib_user_level_id')
                    ->update(['lib_user_level_id' => $staffId]);
            }

            Schema::table('users', function (Blueprint $table): void {
                $table->dropIndex(['role']);
                $table->dropColumn('role');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (! Schema::hasColumn('users', 'role')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->string('role', 50)->default('user')->after('email');
                $table->index('role');
            });
        }

        if (Schema::hasColumn('lib_user_levels', 'code')) {
            Schema::table('lib_user_levels', function (Blueprint $table): void {
                $table->dropIndex(['code']);
                $table->dropColumn('code');
            });
        }
    }
};
