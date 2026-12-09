<?php

namespace Database\Factories;

use App\Models\PermitApplication;
use App\Models\PermitClient;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PermitApplication>
 */
class PermitApplicationFactory extends Factory
{
    private static int $sequence = 0;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        self::$sequence++;

        return [
            'permit_client_id' => PermitClient::factory(),
            'application_number' => 'BP'.now()->format('ym').'-'.self::$sequence,
            'project_title' => fake()->sentence(3),
            'permit_type' => 'Building Permit',
            'scope_of_work' => 'New Construction',
            'occupancy_type' => 'Residential',
            'lot_no' => (string) fake()->numberBetween(1, 500),
            'blk_no' => (string) fake()->numberBetween(1, 50),
            'tct_no' => fake()->numerify('T-#####'),
            'tax_dec_no' => fake()->numerify('TD-2026-####'),
            'construction_street' => fake()->streetName(),
            'construction_barangay' => 'San Nicolas',
            'construction_city_municipality' => 'Talacogon',
            'construction_province' => 'Agusan del Sur',
            'construction_latitude' => 8.4069,
            'construction_longitude' => 125.7951,
            'status' => 'On-Process',
        ];
    }
}
