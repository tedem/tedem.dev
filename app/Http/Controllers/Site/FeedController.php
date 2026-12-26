<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Enums\Locale;
use App\Http\Controllers\Controller;
use App\Models\Post;
use Carbon\CarbonImmutable;
use Illuminate\Http\Response;
use XMLWriter;

/**
 * An Atom feed of the latest posts in one language (/feed.xml, /en/feed.xml), with each
 * post's full text, so feed readers can show it without opening the site.
 */
final class FeedController extends Controller
{
    private const int LIMIT = 20;

    /** What the posts page is called: Someone who follows both languages has to tell them apart. */
    private const array TITLES = ['tr' => 'Yazılar', 'en' => 'Posts'];

    /** Keep in step with posts.description in resources/js/i18n/messages. */
    private const array SUBTITLES = [
        'tr' => 'Bir şeyler üretirken fark ettiklerim ve daha net bir yol arayışım üzerine kısa notlar.',
        'en' => 'A few short notes on making, noticing, and finding a clearer way through.',
    ];

    public function __invoke(): Response
    {
        $locale = Locale::current();

        $posts = Post::query()
            ->published()
            ->inLocale($locale)
            ->latest('published_at')
            ->limit(self::LIMIT)
            ->get();

        $xml = new XMLWriter;
        $xml->openMemory();
        $xml->setIndent(true);
        $xml->setIndentString('  ');
        $xml->startDocument('1.0', 'UTF-8');

        $xml->startElement('feed');
        $xml->writeAttribute('xmlns', 'http://www.w3.org/2005/Atom');
        $xml->writeAttribute('xml:lang', $locale->value);

        $xml->writeElement('id', route($locale->route('posts')));
        $xml->writeElement('title', self::TITLES[$locale->value].' - '.config('app.name'));
        $xml->writeElement('subtitle', self::SUBTITLES[$locale->value]);
        $this->link($xml, route($locale->route('feed')), 'self', 'application/atom+xml');
        $this->link($xml, route($locale->route('posts')), 'alternate', 'text/html');
        // A feed must say when it last changed; with no posts yet, that is today, so
        // that it doesn't change with every visit.
        $xml->writeElement('updated', ($posts->map($this->updated(...))->max() ?? CarbonImmutable::today())->toAtomString());

        $xml->startElement('author');
        $xml->writeElement('name', (string) config('app.owner'));
        $xml->writeElement('uri', route($locale->route('about')));
        $xml->endElement();

        foreach ($posts as $post) {
            $this->entry($xml, $post);
        }

        $xml->endElement();
        $xml->endDocument();

        return response($xml->outputMemory())->header('Content-Type', 'application/atom+xml; charset=UTF-8');
    }

    private function entry(XMLWriter $xml, Post $post): void
    {
        $xml->startElement('entry');

        // A tag URI from what never changes, the public ID and the day the post was created: A new
        // slug or a new publication date must not make readers show it again as a new post.
        $host = (string) parse_url((string) config('app.url'), PHP_URL_HOST);
        $xml->writeElement('id', "tag:{$host},{$post->created_at?->toDateString()}:posts/{$post->public_id}");
        $xml->writeElement('title', $this->allowed($post->title));
        $this->link($xml, $post->url(), 'alternate', 'text/html');
        $xml->writeElement('published', (string) $post->published_at?->toAtomString());
        $xml->writeElement('updated', $this->updated($post)->toAtomString());
        $xml->writeElement('summary', $this->allowed($post->description));

        // Relative links and images in the body resolve against the post's own address.
        $xml->startElement('content');
        $xml->writeAttribute('type', 'html');
        $xml->writeAttribute('xml:base', $post->url());
        $xml->text($this->allowed($this->content($post)));
        $xml->endElement();

        $xml->endElement();
    }

    /**
     * The post without the links on its headings: The "#" they show is drawn by the site's own
     * styles, so a reader would have links there without a text.
     */
    private function content(Post $post): string
    {
        return (string) preg_replace('~<a [^>]*class="heading-permalink"[^>]*></a>~', '', $post->html());
    }

    /** Leaves out control characters, which XML doesn't allow: One in a post would break the whole feed. */
    private function allowed(string $text): string
    {
        return (string) preg_replace('/[^\x{9}\x{A}\x{D}\x{20}-\x{D7FF}\x{E000}-\x{FFFD}\x{10000}-\x{10FFFF}]/u', '', $text);
    }

    /**
     * When the post last changed. A draft saved before it went out has an earlier
     * updated_at; the post itself only exists from its publication.
     */
    private function updated(Post $post): CarbonImmutable
    {
        /** @var CarbonImmutable $published */
        $published = $post->published_at;

        return $post->updated_at !== null && $post->updated_at->greaterThan($published) ? $post->updated_at : $published;
    }

    private function link(XMLWriter $xml, string $href, string $rel, string $type): void
    {
        $xml->startElement('link');
        $xml->writeAttribute('rel', $rel);
        $xml->writeAttribute('type', $type);
        $xml->writeAttribute('href', $href);
        $xml->endElement();
    }
}
