<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Models\Post;
use App\Support\PostReads;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * The browser's report that a post has really been read (see App\Support\PostReads).
 * Always answers 204, counted or not, so the answer says nothing about the reader.
 */
final class PostReadController
{
    public function __invoke(Request $request, string $publicId, PostReads $reads): Response
    {
        $post = Post::query()->published()->where('public_id', $publicId)->firstOrFail();

        $reads->record($post, $request);

        return response()->noContent();
    }
}
