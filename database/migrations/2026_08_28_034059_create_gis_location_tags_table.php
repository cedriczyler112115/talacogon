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
        Schema::create('gis_location_tags', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('category')->default('Infrastructure Site');
            $table->string('status')->default('Active');
            $table->double('latitude');
            $table->double('longitude');
            $table->string('icon_type')->default('pin');
            $table->string('color')->default('#ef4444');
            $table->text('description')->nullable();
            $table->json('custom_fields')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('gis_location_tags');
    }
};
