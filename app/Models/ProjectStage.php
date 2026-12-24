<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Project;
use App\Enums\Stage;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * Where a project stands on /workshop, once the admin has moved it; until then it stands at its
 * default (App\Enums\Project::defaultStage()).
 *
 * @property int $id
 * @property Project $project
 * @property Stage $stage
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['project', 'stage'])]
final class ProjectStage extends Model
{
    /**
     * Every project's stop, by its key.
     *
     * @return array<string, Stage>
     */
    public static function current(): array
    {
        $moved = self::query()->get()->keyBy(fn (self $row): string => $row->project->value);
        $stages = [];

        foreach (Project::cases() as $project) {
            $stages[$project->value] = $moved->get($project->value)->stage ?? $project->defaultStage();
        }

        return $stages;
    }

    /**
     * The keys of the projects that aren't out yet: the ones to wait for.
     *
     * @return list<string>
     */
    public static function upcoming(): array
    {
        return array_keys(array_filter(self::current(), fn (Stage $stage): bool => $stage !== Stage::Live));
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'project' => Project::class,
            'stage' => Stage::class,
        ];
    }
}
