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
        Schema::create('gis_map_layers', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('category')->default('Barangay Boundary');
            $table->string('shape_type')->default('polygon');
            $table->string('color')->default('#2563eb');
            $table->string('border_color')->default('#1d4ed8');
            $table->boolean('visible')->default(true);
            $table->text('description')->nullable();
            $table->json('custom_fields')->nullable();
            $table->json('center')->nullable();
            $table->json('coordinates');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('gis_map_layers');
    }
};
