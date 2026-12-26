<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\Client\Pool;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * The social preview images uploaded to the owner's GitHub repositories (a repository's
 * "Settings", "Social preview"), for the projects page.
 *
 * GitHub's REST API doesn't give them, and its GraphQL API needs a token, so the address is
 * read from the repository's own page (og:image). Only an uploaded image counts: The one
 * GitHub draws for the rest is on another host and is left out, and the page draws a cover
 * of its own instead. The images are copied to storage/app/og/repositories and served from
 * here (GitHubSocialImageController), so visitors' browsers never talk to GitHub.
 *
 * A file is named after the repository and a hash of the image's address. A new upload has a
 * new address, so it gets a new file name, and the images can be cached for good.
 */
final class GitHubSocialImages
{
    /** Where GitHub keeps uploaded images; nothing is downloaded from anywhere else. */
    private const string UPLOADED = '~<meta property="og:image" content="(https://repository-images\.githubusercontent\.com/[\w/-]+)"~';

    /** GitHub takes these, up to 1 MB. */
    private const array EXTENSIONS = [IMAGETYPE_PNG => 'png', IMAGETYPE_JPEG => 'jpg', IMAGETYPE_GIF => 'gif'];

    private const int MAX_BYTES = 2_000_000;

    /**
     * File names by repository, copying the images that are new. A repository without an
     * uploaded image has none; one GitHub didn't answer for keeps the file it had.
     *
     * @param  list<string>  $repositories
     * @return array<string, string>
     */
    public function sync(string $owner, array $repositories): array
    {
        $files = [];
        $wanted = [];

        foreach ($this->get(array_combine($repositories, array_map(fn (string $name): string => "https://github.com/{$owner}/{$name}", $repositories))) as $name => $page) {
            if ($page === null) {
                $files[$name] = $this->existing("{$name}-*");
            } elseif (preg_match(self::UPLOADED, $page, $match) === 1) {
                $files[$name] = $this->existing($this->stem($name, $match[1]).'.*');

                if ($files[$name] === null) {
                    $wanted[$name] = $match[1];
                }
            }
        }

        foreach ($this->get($wanted) as $name => $image) {
            $files[$name] = $this->store($name, $wanted[$name], $image) ?? $this->existing("{$name}-*");
        }

        return array_filter($files);
    }

    /** The path of a stored image, or null when there is none of that name. */
    public function path(string $file): ?string
    {
        $path = $this->directory().'/'.basename($file);

        return File::isFile($path) ? $path : null;
    }

    /**
     * The bodies of several addresses, asked for at once; null for one that failed.
     *
     * @param  array<string, string>  $urls
     * @return array<string, string|null>
     */
    private function get(array $urls): array
    {
        if ($urls === []) {
            return [];
        }

        $responses = Http::pool(fn (Pool $pool): array => array_map(
            fn (string $name, string $url) => $pool->as($name)->timeout(5)->get($url),
            array_keys($urls),
            $urls,
        ));

        $bodies = [];

        foreach (array_keys($urls) as $name) {
            $response = $responses[$name] ?? null;
            $bodies[$name] = $response instanceof Response && $response->successful() ? $response->body() : null;
        }

        if (in_array(null, $bodies, true)) {
            Log::warning("GitHub social images couldn't all be fetched.", ['repositories' => array_keys($bodies, null, true)]);
        }

        return $bodies;
    }

    private function store(string $name, string $url, ?string $image): ?string
    {
        if ($image === null || mb_strlen($image, '8bit') > self::MAX_BYTES) {
            return null;
        }

        $size = @getimagesizefromstring($image);
        $extension = $size === false ? null : (self::EXTENSIONS[$size[2]] ?? null);

        if ($extension === null) {
            return null;
        }

        $file = $this->stem($name, $url).'.'.$extension;

        try {
            File::ensureDirectoryExists($this->directory());
            File::replace("{$this->directory()}/{$file}", $image);
        } catch (Throwable $throwable) {
            Log::warning("A GitHub social image couldn't be saved.", ['exception' => $throwable->getMessage()]);

            return null;
        }

        // Earlier images of this repository are no longer linked from anywhere.
        foreach ($this->matching("{$name}-*") as $old) {
            if (basename($old) !== $file) {
                File::delete($old);
            }
        }

        return $file;
    }

    private function stem(string $name, string $url): string
    {
        return $name.'-'.mb_substr(hash('xxh128', $url), 0, 12);
    }

    private function existing(string $pattern): ?string
    {
        $path = $this->matching($pattern)[0] ?? null;

        return $path === null ? null : basename($path);
    }

    /**
     * Files of one repository. The hash's length is checked, as "alpine-*" also matches the
     * files of a repository named "alpine-docs", and so is the extension: Another request may be
     * saving an image right now, under a longer name until it's whole.
     *
     * @return list<string>
     */
    private function matching(string $pattern): array
    {
        $stem = preg_quote(mb_strstr($pattern, '*', true) ?: $pattern, '~');
        $extension = implode('|', self::EXTENSIONS);
        $rest = str_ends_with($pattern, '-*') ? "[0-9a-f]{12}\\.(?:{$extension})" : "(?:{$extension})";

        return array_values(array_filter(
            File::glob("{$this->directory()}/{$pattern}"),
            fn (string $path): bool => preg_match("~^{$stem}{$rest}$~", basename($path)) === 1,
        ));
    }

    private function directory(): string
    {
        return storage_path('app/og/repositories');
    }
}
