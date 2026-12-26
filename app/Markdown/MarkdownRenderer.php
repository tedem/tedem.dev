<?php

declare(strict_types=1);

namespace App\Markdown;

use App\Enums\Locale;
use League\CommonMark\Environment\Environment;
use League\CommonMark\Event\DocumentParsedEvent;
use League\CommonMark\Extension\CommonMark\CommonMarkCoreExtension;
use League\CommonMark\Extension\CommonMark\Node\Block\Heading;
use League\CommonMark\Extension\ExternalLink\ExternalLinkExtension;
use League\CommonMark\Extension\Footnote\FootnoteExtension;
use League\CommonMark\Extension\GithubFlavoredMarkdownExtension;
use League\CommonMark\Extension\HeadingPermalink\HeadingPermalinkExtension;
use League\CommonMark\MarkdownConverter;
use League\CommonMark\Node\NodeIterator;
use Phiki\Adapters\CommonMark\PhikiExtension;
use Phiki\Theme\Theme;

/**
 * Turns a post's Markdown into HTML, close to what GitHub renders for a .md file:
 * GitHub Flavored Markdown (tables, task lists, strikethrough, autolinks), footnotes,
 * linkable headings, and highlighted code blocks.
 *
 * A "#" heading comes out as an h2: The page has its h1 already, the post's title.
 *
 * Raw HTML is allowed, because only admins (users with `is_admin`) can write posts;
 * `javascript:` and similar links are still dropped.
 *
 * Markdown links to other sites open in a new tab with rel="noopener noreferrer". They are
 * the author's own picks, so they are followed (no nofollow). Links written as raw HTML
 * are left as written.
 */
final class MarkdownRenderer
{
    /**
     * Part of the cache key for rendered posts (Post::html()): Bump it when the HTML this
     * class produces changes, so cached posts are rendered again.
     */
    public const int VERSION = 6;

    /**
     * IDs that the post page itself uses: A heading "Comments" gets "comments-1". Those of the
     * comments, "comment-12", are left to HeadingSlugNormalizer.
     */
    private const array PAGE_IDS = [
        'app', 'comments', 'comments-title', 'footer-cta-title', 'footer-subscribe', 'main-content', 'more-posts-title',
        'post-title', 'rail-reading', 'sidebar-author', 'sidebar-outline', 'sidebar-share', 'sidebar-subscribe', 'top',
    ];

    /** The tooltip of the "#" link on a heading. */
    private const array PERMALINK_TITLES = ['tr' => 'Bu bölümün bağlantısı', 'en' => 'Link to this section'];

    /** @var array<string, MarkdownConverter> By language. */
    private array $converters = [];

    /**
     * @param  list<non-empty-string>  $internalHosts  The site's own hosts: Links to them aren't external.
     */
    public function __construct(private readonly array $internalHosts = []) {}

    /** The language is the post's; the editor's preview is in English, like the rest of the admin. */
    public function render(string $markdown, Locale $language = Locale::English): string
    {
        return $this->converter($language)->convert($markdown)->getContent();
    }

    private function converter(Locale $language): MarkdownConverter
    {
        return $this->converters[$language->value] ??= $this->newConverter($language);
    }

    private function newConverter(Locale $language): MarkdownConverter
    {
        $environment = new Environment([
            'html_input' => 'allow',
            'allow_unsafe_links' => false,
            'slug_normalizer' => [
                'instance' => new HeadingSlugNormalizer,
                'reserved' => self::PAGE_IDS,
            ],
            // Tables scroll sideways inside a wrapper on narrow screens, so the table itself
            // can keep its full width and table layout.
            'table' => [
                'wrap' => [
                    'enabled' => true,
                    'tag' => 'div',
                    'attributes' => ['class' => 'table-wrap'],
                ],
            ],
            'external_link' => [
                'internal_hosts' => $this->internalHosts,
                'open_in_new_window' => true,
                'noopener' => 'external',
                'noreferrer' => 'external',
                'nofollow' => '',
            ],
            'heading_permalink' => [
                'html_class' => 'heading-permalink',
                // The ID goes on the heading, not on the "#" link: The link is hidden from
                // assistive tech, and a link to #id would otherwise move focus into it.
                'apply_id_to_heading' => true,
                'id_prefix' => '',
                'fragment_prefix' => '',
                'insert' => 'after',
                // Drawn by app.css, so that it isn't copied along with the heading.
                'symbol' => '',
                'title' => self::PERMALINK_TITLES[$language->value],
                'min_heading_level' => 2,
            ],
        ]);

        $environment->addExtension(new CommonMarkCoreExtension);
        $environment->addExtension(new GithubFlavoredMarkdownExtension);
        $environment->addExtension(new FootnoteExtension);
        $environment->addExtension(new ExternalLinkExtension);
        $environment->addExtension(new HeadingPermalinkExtension);
        // Before the permalinks (-100), which go on headings from h2.
        $environment->addEventListener(DocumentParsedEvent::class, $this->lowerTopHeadings(...));
        // The "default" themes: The comments of the older ones are too faint to read.
        // Light colors inline, dark colors as --phiki-dark-* variables that app.css switches to.
        $environment->addExtension(new PhikiExtension(['light' => Theme::GithubLightDefault, 'dark' => Theme::GithubDarkDefault]));

        return new MarkdownConverter($environment);
    }

    private function lowerTopHeadings(DocumentParsedEvent $event): void
    {
        foreach ($event->getDocument()->iterator(NodeIterator::FLAG_BLOCKS_ONLY) as $node) {
            if ($node instanceof Heading && $node->getLevel() === 1) {
                $node->setLevel(2);
            }
        }
    }
}
