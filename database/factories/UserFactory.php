<?php

namespace Database\Factories;

use App\Models\LibUserLevel;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'lib_user_level_id' => fn () => LibUserLevel::query()
                ->whereRaw('LOWER(name) = ?', ['staff'])
                ->value('id'),
            'is_approved' => true,
            'approved_at' => now(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
        ];
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    /**
     * Indicate that the user is an administrator (user level Admin or code 1).
     */
    public function admin(): static
    {
        return $this->state(fn (array $attributes) => [
            'lib_user_level_id' => LibUserLevel::query()
                ->where(function ($query): void {
                    $query->where('code', '1')
                        ->orWhereRaw('LOWER(name) = ?', ['admin']);
                })
                ->value('id'),
        ]);
    }
}
