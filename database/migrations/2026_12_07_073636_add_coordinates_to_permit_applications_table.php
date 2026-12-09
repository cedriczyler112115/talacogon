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
        Schema::table('permit_applications', function (Blueprint $table): void {
            $table->decimal('construction_latitude', 10, 7)->nullable()->after('construction_province');
            $table->decimal('construction_longitude', 10, 7)->nullable()->after('construction_latitude');

            $table->index(['construction_latitude', 'construction_longitude'], 'permit_apps_coords_idx');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('permit_applications', function (Blueprint $table): void {
            $table->dropIndex('permit_apps_coords_idx');
            $table->dropColumn(['construction_latitude', 'construction_longitude']);
        });
    }
};
