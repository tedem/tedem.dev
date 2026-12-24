<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\Locale;
use App\Enums\Project;
use App\Models\ReleaseSubscriber;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ReleaseSubscriber>
 */
final class ReleaseSubscriberFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project' => Project::Verim,
            'email' => fake()->unique()->safeEmail(),
            'locale' => Locale::default(),
        ];
    }
}
