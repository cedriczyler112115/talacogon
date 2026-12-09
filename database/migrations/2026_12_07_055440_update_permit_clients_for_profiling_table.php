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
        Schema::table('permit_clients', function (Blueprint $table) {
            $table->string('profile_photo_path')->nullable()->after('tin');
            $table->dropColumn([
                'lot_no',
                'blk_no',
                'tct_no',
                'tax_dec_no',
                'construction_street',
                'construction_barangay',
                'construction_city_municipality',
                'construction_province',
            ]);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('permit_clients', function (Blueprint $table) {
            $table->dropColumn('profile_photo_path');
            $table->string('lot_no', 100)->nullable();
            $table->string('blk_no', 100)->nullable();
            $table->string('tct_no', 100)->nullable();
            $table->string('tax_dec_no', 100)->nullable();
            $table->string('construction_street')->nullable();
            $table->string('construction_barangay');
            $table->string('construction_city_municipality');
            $table->string('construction_province');
        });
    }
};
