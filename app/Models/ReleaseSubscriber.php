<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Locale;
use App\Enums\Project;
use Carbon\CarbonImmutable;
use Database\Factories\ReleaseSubscriberFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * An email address left on /workshop, and confirmed, to hear when one project is out. Written to
 * once, and deleted as soon as that mail is sent (Admin\AnnounceReleaseController); when it
 * couldn't be sent, `failed_at` says when.
 *
 * @property int $id
 * @property Project $project
 * @property string $email
 * @property Locale $locale
 * @property CarbonImmutable|null $failed_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['project', 'email', 'locale'])]
final class ReleaseSubscriber extends Model
{
    /** @use HasFactory<ReleaseSubscriberFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'project' => Project::class,
            'locale' => Locale::class,
            'failed_at' => 'immutable_datetime',
        ];
    }
}
