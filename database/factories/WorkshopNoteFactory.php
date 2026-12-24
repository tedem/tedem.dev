<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\WorkshopNote;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<WorkshopNote>
 */
final class WorkshopNoteFactory extends Factory
{
    /**
     * Define the model's default state: a note about the site itself, from today.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project' => null,
            'body_tr' => fake()->sentence(),
            'body_en' => fake()->sentence(),
            'noted_on' => now()->toDateString(),
        ];
    }
}
