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
        Schema::table('users', function (Blueprint $table) {
            $table->string('position')->nullable()->after('name');
            $table->string('department')->nullable()->after('position');
            $table->string('office')->nullable()->after('department');
            $table->string('contact_number')->nullable()->after('office');
            $table->string('employee_id')->nullable()->after('contact_number');
            $table->string('employment_type')->nullable()->after('employee_id');
            $table->string('location')->nullable()->after('employment_type');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'position',
                'department',
                'office',
                'contact_number',
                'employee_id',
                'employment_type',
                'location',
            ]);
        });
    }
};
