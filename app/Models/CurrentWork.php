<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Locale;
use App\Support\EditVersion;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;

/**
 * What the owner is working on now, written by hand in the admin (next to statuses) and
 * shown on the welcome pages until it's changed or cleared. Unlike a status, it doesn't
 * expire; unlike the GitHub repositories, it can name private work. There is one at most.
 *
 * @property int $id
 * @property string $title
 * @property string|null $description_tr
 * @property string|null $description_en
 * @property string|null $url
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Table('current_work')]
#[Fillable(['title', 'description_tr', 'description_en', 'url'])]
final class CurrentWork extends Model
{
    public const int TITLE_LENGTH = 80;

    public const int DESCRIPTION_LENGTH = 200;

    /** The one there is, if any. */
    public static function current(): ?self
    {
        return self::query()->latest('id')->first();
    }

    /** What the edit form was opened with, for EditVersion; also when there is none. */
    public static function version(?self $current): string
    {
        return EditVersion::of($current, ['title', 'description_tr', 'description_en', 'url']);
    }

    /**
     * What a page in the given language shows; the Turkish description stands in for a
     * missing English one, and the other way round.
     *
     * @return array{title: string, description: string|null, url: string|null, updatedAt: string|null}
     */
    public function toPublic(Locale $locale): array
    {
        $description = $locale === Locale::English
            ? ($this->description_en ?? $this->description_tr)
            : ($this->description_tr ?? $this->description_en);

        return [
            'title' => $this->title,
            'description' => $description,
            'url' => $this->url,
            // The day only, as the site writes dates ("13 Ara 2026").
            'updatedAt' => $this->updated_at?->toDateString(),
        ];
    }

    /**
     * What the admin edits.
     *
     * @return array{title: string, descriptionTr: string|null, descriptionEn: string|null, url: string|null, updatedAt: string|null, version: string}
     */
    public function toAdmin(): array
    {
        return [
            'title' => $this->title,
            'descriptionTr' => $this->description_tr,
            'descriptionEn' => $this->description_en,
            'url' => $this->url,
            'updatedAt' => $this->updated_at?->toIso8601String(),
            'version' => self::version($this),
        ];
    }
}
