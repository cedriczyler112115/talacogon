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
        Schema::create('permit_clients', function (Blueprint $table) {
            $table->id();
            $table->string('application_number', 10)->unique();
            $table->string('last_name');
            $table->string('first_name');
            $table->string('middle_initial', 10)->nullable();
            $table->string('tin', 50)->nullable();
            $table->string('house_no', 100)->nullable();
            $table->string('street')->nullable();
            $table->string('subdivision')->nullable();
            $table->string('barangay');
            $table->string('city_municipality');
            $table->string('province');
            $table->string('zip_code', 20)->nullable();
            $table->string('contact_number', 50);
            $table->string('lot_no', 100)->nullable();
            $table->string('blk_no', 100)->nullable();
            $table->string('tct_no', 100)->nullable();
            $table->string('tax_dec_no', 100)->nullable();
            $table->string('construction_street')->nullable();
            $table->string('construction_barangay');
            $table->string('construction_city_municipality');
            $table->string('construction_province');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('permit_clients');
    }
};
