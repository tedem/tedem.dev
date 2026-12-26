<?php

declare(strict_types=1);

namespace App\Markdown;

use League\CommonMark\Environment\Environment;
use League\CommonMark\Extension\CommonMark\CommonMarkCoreExtension;
use League\CommonMark\Extension\ExternalLink\ExternalLinkExtension;
use League\CommonMark\Extension\Footnote\FootnoteExtension;
use League\CommonMark\Extension\GithubFlavoredMarkdownExtension;
use League\CommonMark\Extension\HeadingPermalink\HeadingPermalinkExtension;
use League\CommonMark\MarkdownConverter;
use Phiki\Adapters\CommonMark\PhikiExtension;
use Phiki\Theme\Theme;

/**
 * Turns a post's Markdown into HTML, close to what GitHub renders for a .md file:
 * GitHub Flavored Markdown (tables, task lists, strikethrough, autolinks), footnotes,
 * linkable headings, and highlighted code blocks.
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
    public const int VERSION = 4;

    private ?MarkdownConverter $converter = null;

    /**
     * @param  list<non-empty-string>  $internalHosts  The site's own hosts: Links to them aren't external.
     */
    public function __construct(private readonly array $internalHosts = []) {}

    public function render(string $markdown): string
    {
        return $this->converter()->convert($markdown)->getContent();
    }

    private function converter(): MarkdownConverter
    {
        if ($this->converter instanceof MarkdownConverter) {
            return $this->converter;
        }

        $environment = new Environment([
            'html_input' => 'allow',
            'allow_unsafe_links' => false,
            'slug_normalizer' => [
                'instance' => new HeadingSlugNormalizer,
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
                'title' => 'Link to this section',
                'min_heading_level' => 2,
            ],
        ]);

        $environment->addExtension(new CommonMarkCoreExtension);
        $environment->addExtension(new GithubFlavoredMarkdownExtension);
        $environment->addExtension(new FootnoteExtension);
        $environment->addExtension(new ExternalLinkExtension);
        $environment->addExtension(new HeadingPermalinkExtension);
        // Light colors inline, dark colors as --phiki-dark-* variables that app.css switches to.
        $environment->addExtension(new PhikiExtension(['light' => Theme::GithubLight, 'dark' => Theme::GithubDark]));

        return $this->converter = new MarkdownConverter($environment);
    }
}
