<?php

namespace Database\Factories;

use App\Models\PermitClient;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PermitClient>
 */
class PermitClientFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'last_name' => fake()->lastName(),
            'first_name' => fake()->firstName(),
            'middle_initial' => strtoupper(fake()->randomLetter()).'.',
            'tin' => fake()->numerify('###-###-###-000'),
            'birthdate' => fake()->date('Y-m-d', '-18 years'),
            'gender' => fake()->randomElement(['Male', 'Female']),
            'nationality' => 'Filipino',
            'marital_status' => fake()->randomElement(['Single', 'Married', 'Widowed']),
            'place_of_birth' => 'Talacogon, Agusan del Sur',
            'email' => fake()->safeEmail(),
            'profile_photo_path' => null,
            'house_no' => fake()->buildingNumber(),
            'street' => fake()->streetName(),
            'subdivision' => fake()->optional()->word().' Subdivision',
            'barangay' => 'San Nicolas',
            'city_municipality' => 'Talacogon',
            'province' => 'Agusan del Sur',
            'zip_code' => '8510',
            'contact_number' => fake()->numerify('09#########'),
        ];
    }
}
