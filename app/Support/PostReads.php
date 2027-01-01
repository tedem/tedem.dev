<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;

/**
 * Counts real reads of a post, without cookies and without keeping who read it.
 *
 * The browser reports a read only after the reader has spent a while on the post and
 * scrolled into it (resources/js/hooks/use-read-tracker.ts). Here a reader is a hash of
 * their IP address, browser, and the post, keyed with a random secret that is used for one
 * day: The same reader counts once a day, and once the secret is gone nobody, this site
 * included, can tell who a hash belonged to. The hashes are deleted after two days.
 */
final class PostReads
{
    /** User agents of crawlers, link previews, and scripts: never counted. */
    private const string BOTS = '/bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless|lighthouse|curl|wget|python|httpclient|okhttp|java\//i';

    /** Days the visitor hashes are kept; a day is all deduplication needs, plus a margin. */
    private const int KEEP_DAYS = 2;

    /**
     * Reads of one post that count in a day from one network (ClientNetwork): Many readers can share
     * one, but a script that names another browser each time is no crowd.
     */
    private const int A_NETWORK = 20;

    /**
     * Records a read, once a day per reader. Returns whether it counted.
     */
    public function record(Post $post, Request $request): bool
    {
        if ($this->ignores($request)) {
            return false;
        }

        $inserted = DB::table('post_reads')->insertOrIgnore([
            'post_id' => $post->id,
            'visitor' => $this->visitor($post, $request),
            'created_at' => now(),
        ]);

        if ($inserted === 0 || RateLimiter::hit($this->network($post, $request), 86400) > self::A_NETWORK) {
            return false;
        }

        // On the query builder, so the post's updated_at (its version) stays as it is.
        Post::query()->whereKey($post->id)->toBase()->increment('reads');

        return true;
    }

    /** Deletes the hashes that are no longer needed; every day (DailyCleanup). */
    public function prune(): void
    {
        DB::table('post_reads')->where('created_at', '<', today()->subDays(self::KEEP_DAYS - 1))->delete();
    }

    /** Bots, requests without a user agent, and the site's admins reading their own posts. */
    private function ignores(Request $request): bool
    {
        $agent = (string) $request->userAgent();

        return $agent === '' || preg_match(self::BOTS, $agent) === 1 || $request->user()?->is_admin === true;
    }

    private function visitor(Post $post, Request $request): string
    {
        return hash_hmac('sha256', implode('|', [$request->ip(), $request->userAgent(), $post->id]), $this->secret());
    }

    /** The reader's network and the post, hashed like the reader: The count doesn't tell who read what. */
    private function network(Post $post, Request $request): string
    {
        return 'post-reads|'.hash_hmac('sha256', ClientNetwork::of($request).'|'.$post->id, $this->secret());
    }

    /**
     * Today's random secret. Yesterday's is deleted with the day's cleanup (DailyCleanup).
     */
    private function secret(): string
    {
        return Cache::remember('post-reads.secret', now()->endOfDay(), fn (): string => bin2hex(random_bytes(32)));
    }
}
