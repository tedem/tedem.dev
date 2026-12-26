<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * The owner's products, by their key in resources/js/content/projects.ts, which holds everything
 * else about them. The server only needs to know where each one stands, on /workshop and as
 * "Coming soon" everywhere else, and who wants to hear when it's out.
 */
enum Project: string
{
    case Settiny = 'settiny';
    case Defter = 'defter';
    case Alpine = 'alpine';
    case Verim = 'verim';
    case Zipure = 'zipure';
    case Netwend = 'netwend';
    case Solo = 'solo';
    case Aven = 'aven';

    /** Where it stands until the admin says otherwise. */
    public function defaultStage(): Stage
    {
        return match ($this) {
            self::Verim, self::Zipure => Stage::Build,
            default => Stage::Live,
        };
    }
}
