<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Locale;
use App\Enums\Project;
use Carbon\CarbonImmutable;
use Database\Factories\WorkshopNoteFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * A line in the workshop's journal (/workshop): what was finished or changed, in both languages,
 * about one project or, without one, about this site.
 *
 * @property int $id
 * @property Project|null $project
 * @property string $body_tr
 * @property string $body_en
 * @property CarbonImmutable $noted_on
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['project', 'body_tr', 'body_en', 'noted_on'])]
final class WorkshopNote extends Model
{
    /** @use HasFactory<WorkshopNoteFactory> */
    use HasFactory;

    public const int MAX_LENGTH = 160;

    /**
     * @return array{id: int, project: string|null, body: string, date: string}
     */
    public function toPublic(Locale $locale): array
    {
        return [
            'id' => $this->id,
            'project' => $this->project?->value,
            'body' => $locale === Locale::Turkish ? $this->body_tr : $this->body_en,
            'date' => $this->noted_on->toDateString(),
        ];
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'project' => Project::class,
            'noted_on' => 'immutable_date',
        ];
    }
}
