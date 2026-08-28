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
        Schema::create('lib_barangays', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->integer('population_2020')->default(0);
            $table->string('classification')->default('Rural');
            $table->string('captain')->nullable();
            $table->string('contact_number')->nullable();
            $table->string('color')->nullable();
            $table->json('center')->nullable();
            $table->json('coordinates')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lib_barangays');
    }
};
