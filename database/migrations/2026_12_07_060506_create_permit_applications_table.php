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
        Schema::create('permit_applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('permit_client_id')->constrained('permit_clients')->cascadeOnDelete();
            $table->string('application_number', 10)->unique();
            $table->string('project_title')->nullable();
            $table->string('scope_of_work')->nullable();
            $table->string('occupancy_type')->nullable();
            $table->string('lot_no', 100)->nullable();
            $table->string('blk_no', 100)->nullable();
            $table->string('tct_no', 100)->nullable();
            $table->string('tax_dec_no', 100)->nullable();
            $table->string('construction_street')->nullable();
            $table->string('construction_barangay');
            $table->string('construction_city_municipality');
            $table->string('construction_province');
            $table->string('status', 50)->default('Pending');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('permit_applications');
    }
};
