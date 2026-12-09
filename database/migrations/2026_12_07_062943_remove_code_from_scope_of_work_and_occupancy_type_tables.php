<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasColumn('lib_scope_of_works', 'code')) {
            Schema::table('lib_scope_of_works', function (Blueprint $table) {
                $table->dropColumn('code');
            });
        }

        if (Schema::hasColumn('lib_occupancy_types', 'code')) {
            Schema::table('lib_occupancy_types', function (Blueprint $table) {
                $table->dropColumn('code');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (! Schema::hasColumn('lib_scope_of_works', 'code')) {
            Schema::table('lib_scope_of_works', function (Blueprint $table) {
                $table->string('code', 50)->nullable()->after('id');
            });
        }

        if (! Schema::hasColumn('lib_occupancy_types', 'code')) {
            Schema::table('lib_occupancy_types', function (Blueprint $table) {
                $table->string('code', 50)->nullable()->after('id');
            });
        }
    }
};
