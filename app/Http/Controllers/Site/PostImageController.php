<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Models\Post;
use App\Support\PostImage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * A published post's share image (og:image). The URL carries the post's version
 * (?v=..., see PostController::show), so the image can be cached for good: An edit
 * changes the URL.
 */
final class PostImageController
{
    public function __invoke(string $publicId, PostImage $images): BinaryFileResponse
    {
        $post = Post::query()->published()->where('public_id', $publicId)->firstOrFail();

        return response()->file($images->file($post), [
            'Content-Type' => 'image/png',
            'Cache-Control' => 'public, max-age=31536000, immutable',
        ]);
    }
}
