<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\Locale;
use App\Models\Question;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Question>
 */
final class QuestionFactory extends Factory
{
    /**
     * Define the model's default state: an anonymous question waiting for an answer.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'locale' => Locale::default(),
            'name' => null,
            'email' => null,
            'body' => fake()->sentence().'?',
            'color' => fake()->randomElement(Question::COLORS),
            'is_private' => false,
            'answer' => null,
            'answered_at' => null,
        ];
    }

    public function answered(): static
    {
        return $this->state(fn (array $attributes): array => [
            'answer' => fake()->paragraph(),
            'answered_at' => now(),
        ]);
    }

    /** For the asker's eyes only, so there's an address to answer. */
    public function private(): static
    {
        return $this->state(fn (array $attributes): array => [
            'email' => fake()->safeEmail(),
            'is_private' => true,
        ]);
    }

    public function inEnglish(): static
    {
        return $this->state(fn (array $attributes): array => ['locale' => Locale::English]);
    }
}
