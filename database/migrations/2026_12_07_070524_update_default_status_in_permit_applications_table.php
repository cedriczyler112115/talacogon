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
        Schema::table('permit_applications', function (Blueprint $table) {
            $table->string('status', 50)->default('On-Process')->change();
        });

        DB::table('permit_applications')
            ->where('status', 'Pending')
            ->update(['status' => 'On-Process']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('permit_applications', function (Blueprint $table) {
            $table->string('status', 50)->default('Pending')->change();
        });
    }
};
