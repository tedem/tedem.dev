<?php

declare(strict_types=1);

namespace App\Markdown;

use League\CommonMark\Normalizer\SlugNormalizer;
use League\CommonMark\Normalizer\TextNormalizerInterface;
use League\Config\ConfigurationAwareInterface;
use League\Config\ConfigurationInterface;

/**
 * CommonMark's slug normalizer, made safe for Turkish headings. It lowercases with
 * mb_strtolower(), which turns "İ" into "i" plus a combining dot (U+0307), so "İzleyici yok"
 * became "i̇zleyici-yok", and every shared link to it carried "%CC%87". Mapping the dotted
 * capital to a plain "i" first gives "izleyici-yok".
 */
final readonly class HeadingSlugNormalizer implements ConfigurationAwareInterface, TextNormalizerInterface
{
    private SlugNormalizer $slugs;

    public function __construct()
    {
        $this->slugs = new SlugNormalizer;
    }

    public function setConfiguration(ConfigurationInterface $configuration): void
    {
        $this->slugs->setConfiguration($configuration);
    }

    /**
     * @param  array<string, mixed>  $context
     */
    public function normalize(string $text, array $context = []): string
    {
        // Precomposed "İ" (U+0130), and "I" followed by a combining dot above.
        return $this->slugs->normalize(str_replace(['İ', "I\u{0307}"], 'i', $text), $context);
    }
}
