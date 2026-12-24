<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * The public site's languages. Turkish is the default: Its URLs have no prefix (/about).
 * English lives under /en (/en/about). Page names in URLs are English in both languages;
 * only the copy is translated. Route names follow the prefix rule: "about" for Turkish,
 * "en.about" for English. The admin area isn't localized.
 */
enum Locale: string
{
    case Turkish = 'tr';
    case English = 'en';

    /**
     * Fixed pages of the site, by their language-neutral key.
     *
     * @var list<string>
     */
    public const array PAGES = ['home', 'about', 'projects', 'projects.settiny', 'projects.alpine', 'posts', 'workshop', 'ask', 'contact', 'terms', 'privacy'];

    public static function default(): self
    {
        return self::Turkish;
    }

    /**
     * The language of the current request. SetLocale sets it on the public routes; pages
     * outside them (admin, auth, unknown URLs) run in config('app.locale') and fall back
     * to English if that isn't one of the site's languages.
     */
    public static function current(): self
    {
        return self::tryFrom(app()->getLocale()) ?? self::English;
    }

    /**
     * The language a route belongs to, from its name ("en.about" is English).
     */
    public static function fromRouteName(?string $name): self
    {
        foreach (self::cases() as $locale) {
            if ($locale !== self::default() && str_starts_with((string) $name, $locale->value.'.')) {
                return $locale;
            }
        }

        return self::default();
    }

    /**
     * The language a URL path belongs to, for requests no route matched (an unknown
     * URL's error page): "en" and "en/..." are English, the admin area is English too
     * (it isn't localized), and everything else is the default language.
     */
    public static function fromPath(string $path): self
    {
        $first = explode('/', mb_trim($path, '/'))[0];

        return match ($first) {
            self::English->value, 'admin' => self::English,
            default => self::default(),
        };
    }

    /**
     * URL prefix: none for the default language.
     */
    public function prefix(): string
    {
        return $this === self::default() ? '' : $this->value;
    }

    /**
     * Route name prefix: none for the default language, "en." for English.
     */
    public function routePrefix(): string
    {
        return $this === self::default() ? '' : $this->value.'.';
    }

    /**
     * Route name of a page in this language: "about" or "en.about".
     */
    public function route(string $page): string
    {
        return $this->routePrefix().$page;
    }
}
