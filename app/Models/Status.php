<?php

declare(strict_types=1);

namespace App\Models;

use Carbon\CarbonImmutable;
use Database\Factories\StatusFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * A short status from the site owner, shown on the home page like a story: a line or two
 * of text that stays up for a day (LIFETIME_HOURS) and then disappears from the site.
 *
 * @property int $id
 * @property string $body
 * @property CarbonImmutable $expires_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['body', 'expires_at'])]
final class Status extends Model
{
    /** @use HasFactory<StatusFactory> */
    use HasFactory;

    public const int MAX_LENGTH = 280;

    public const int LIFETIME_HOURS = 24;

    public function isActive(): bool
    {
        return $this->expires_at->isFuture();
    }

    /**
     * What the site shows.
     *
     * @return array{id: int, body: string, createdAt: string|null, expiresAt: string}
     */
    public function toPublic(): array
    {
        return [
            'id' => $this->id,
            'body' => $this->body,
            'createdAt' => $this->created_at?->toIso8601String(),
            'expiresAt' => $this->expires_at->toIso8601String(),
        ];
    }

    /**
     * Statuses still on the site, oldest first (the order a story plays in).
     *
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function active(Builder $query): void
    {
        $query->where('expires_at', '>', now())->oldest();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'expires_at' => 'immutable_datetime',
        ];
    }
}
