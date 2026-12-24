<?php

declare(strict_types=1);

namespace App\Enums;

/** The stops of the road on /workshop, from an idea to a product that is out. */
enum Stage: string
{
    case Idea = 'idea';
    case Design = 'design';
    case Build = 'build';
    case Polish = 'polish';
    case Live = 'live';
}
