<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * The platforms whose bio links to a welcome page of its own: tedem.dev/x, /en/x, and so on
 * (Site\WelcomeController). A message sent from such a page says where its sender came from
 * (Site\ContactController). To add a platform, add a case here and its copy under `welcome`
 * in resources/js/i18n/messages.
 */
enum WelcomePlatform: string
{
    case X = 'x';
    case Threads = 'threads';
    case Bluesky = 'bluesky';
    case Instagram = 'instagram';
    case GitHub = 'github';

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_map(fn (self $platform): string => $platform->value, self::cases());
    }

    /** The platform's name as it writes it, for the owner's mail. */
    public function label(): string
    {
        return match ($this) {
            self::X => 'X',
            self::Threads => 'Threads',
            self::Bluesky => 'Bluesky',
            self::Instagram => 'Instagram',
            self::GitHub => 'GitHub',
        };
    }
}
