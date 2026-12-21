<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Support\GitHubSocialImages;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * The social preview image of one of the owner's GitHub repositories, from this server's own
 * copy. A new image has a new file name, so each can be cached for good.
 */
final class GitHubSocialImageController
{
    public function __invoke(string $file, GitHubSocialImages $images): BinaryFileResponse
    {
        $path = $images->path($file);

        abort_if($path === null, 404);

        return response()->file($path, ['Cache-Control' => 'public, max-age=31536000, immutable']);
    }
}
