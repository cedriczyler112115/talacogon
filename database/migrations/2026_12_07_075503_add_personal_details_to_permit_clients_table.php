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
        Schema::table('permit_clients', function (Blueprint $table): void {
            $table->date('birthdate')->nullable()->after('tin');
            $table->string('gender', 50)->nullable()->after('birthdate');
            $table->string('nationality', 100)->nullable()->after('gender');
            $table->string('marital_status', 50)->nullable()->after('nationality');
            $table->string('place_of_birth')->nullable()->after('marital_status');
            $table->string('email')->nullable()->after('place_of_birth');

            $table->index('email');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('permit_clients', function (Blueprint $table): void {
            $table->dropIndex(['email']);
            $table->dropColumn([
                'birthdate',
                'gender',
                'nationality',
                'marital_status',
                'place_of_birth',
                'email',
            ]);
        });
    }
};
