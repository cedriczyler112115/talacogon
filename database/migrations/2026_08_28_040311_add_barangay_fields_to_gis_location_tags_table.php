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
        Schema::table('gis_location_tags', function (Blueprint $table) {
            $table->foreignId('barangay_id')->nullable()->constrained('lib_barangays')->nullOnDelete();
            $table->string('barangay_name')->nullable()->after('title');
        });
    }

    public function down(): void
    {
        Schema::table('gis_location_tags', function (Blueprint $table) {
            $table->dropForeign(['barangay_id']);
            $table->dropColumn(['barangay_id', 'barangay_name']);
        });
    }
};
