<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Locale;
use App\Support\EditVersion;
use Carbon\CarbonImmutable;
use Database\Factories\QuestionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * A visitor's question from /ask. Only the text is required: A name is optional, and so is an
 * email address, which is used once, to say that there's an answer, and then removed. The
 * question shows on the site together with its answer, unless its asker wanted it private.
 *
 * @property int $id
 * @property Locale $locale
 * @property string|null $name
 * @property string|null $email
 * @property string $body
 * @property string $color
 * @property bool $is_private
 * @property string|null $answer
 * @property CarbonImmutable|null $answered_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['name', 'email', 'body', 'color', 'is_private'])]
final class Question extends Model
{
    /** @use HasFactory<QuestionFactory> */
    use HasFactory;

    /** Keep these three in step with resources/js/components/site/ask/form.tsx. */
    public const int MIN_LENGTH = 5;

    public const int MAX_LENGTH = 500;

    /** @var list<string> */
    public const array COLORS = ['yellow', 'pink', 'violet', 'blue', 'green'];

    public const int MAX_ANSWER_LENGTH = 5000;

    public function isAnswered(): bool
    {
        return $this->answered_at !== null;
    }

    /** Which answer an answer form was opened with, for EditVersion. */
    public function answerVersion(): string
    {
        return EditVersion::of($this, ['answer']);
    }

    /** Where it stands on the site, or null while it isn't there: unanswered, or private. */
    public function url(): ?string
    {
        if (! $this->isAnswered() || $this->is_private) {
            return null;
        }

        return route($this->locale->route('ask')).'#question-'.$this->id;
    }

    /**
     * What the public page shows: never the email address.
     *
     * @return array{id: int, name: string|null, body: string, color: string, answer: string, answeredAt: string|null}
     */
    public function toPublic(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'body' => $this->body,
            'color' => $this->color,
            'answer' => (string) $this->answer,
            // The day only, as the site writes dates.
            'answeredAt' => $this->answered_at?->toDateString(),
        ];
    }

    /**
     * Answered, and not private: what everyone may read.
     *
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function published(Builder $query): void
    {
        $query->whereNotNull('answered_at')->where('is_private', false);
    }

    /**
     * Answered, with nothing left to do.
     *
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function answered(Builder $query): void
    {
        $query->whereNotNull('answered_at')->whereNull('email');
    }

    /**
     * Waiting for the owner: unanswered, or answered with an email that couldn't be sent. A sent
     * one takes the address with it.
     *
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function pending(Builder $query): void
    {
        $query->where(fn (Builder $query): Builder => $query->whereNull('answered_at')->orWhereNotNull('email'));
    }

    /**
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function inLocale(Builder $query, Locale $locale): void
    {
        $query->where('locale', $locale);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'locale' => Locale::class,
            'is_private' => 'boolean',
            'answered_at' => 'immutable_datetime',
        ];
    }
}
