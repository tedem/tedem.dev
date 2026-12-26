<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Enums\Locale;
use App\Models\Comment;
use App\Models\ProjectStage;
use App\Models\Question;
use App\Models\Status;
use App\Support\CookieConsent;
use App\Support\FormInput;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Middleware;
use Override;

final class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    #[Override]
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * Another one than the browser's makes it load the page from scratch, and a text that is being
     * written with it. A request that asks to stay on its page (from the post editor, or beside
     * half-written text) needs none of the new files as long as its answer is that same page, so
     * it goes on with the version it has. The next page still loads anew.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        if ($request->hasHeader('X-Stay-On-Page') && $request->header('referer') === $request->fullUrl()) {
            return $request->header('X-Inertia-Version');
        }

        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            // Absolute base for canonical and Open Graph URLs; the page `url` prop is only the path.
            'appUrl' => config('app.url'),
            'auth' => [
                'user' => $request->user(),
            ],
            // The visitor's cookie choices, or null while the consent banner is still due.
            'cookieConsent' => fn (): ?array => CookieConsent::fromRequest($request),
            // Comments waiting for approval, for the admin sidebar's badge; null outside the admin.
            'pendingComments' => fn (): ?int => $request->routeIs('admin.*') && $request->user()?->can('manage-posts')
                ? Comment::query()->pending()->count()
                : null,
            // Questions waiting for an answer, or for its email, for the badge beside them there.
            'pendingQuestions' => fn (): ?int => $request->routeIs('admin.*') && $request->user()?->can('manage-posts')
                ? Question::query()->pending()->count()
                : null,
            // The owner's statuses still up, for the story on the header's logo; none in the admin.
            'statuses' => fn (): array => $request->routeIs('admin.*')
                ? []
                : Status::query()->active()->get()->map(fn (Status $status): array => $status->toPublic(Locale::current()))->all(),
            // The projects that aren't out yet, for "Coming soon" beside them; none in the admin.
            'upcoming' => fn (): array => $request->routeIs('admin.*') ? [] : ProjectStage::upcoming(),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            // What was typed into a form that the server refused, for a page that opens anew, so it
            // isn't lost (use-early-form.ts); null otherwise, and outside the site.
            'typed' => fn (): ?array => $this->typed($request),
            // Lazy: The site routes set the language in SetLocale, which runs after this middleware.
            'locale' => fn (): string => Locale::current()->value,
            // The current page in each language, for the language switcher; null outside the site.
            'alternates' => fn (): ?array => $this->alternates($request),
            // The site owner's clock (see use-owner-time.ts): IANA time zone and its current
            // offset from UTC in minutes. The client keeps time itself from there.
            'time' => fn (): array => [
                'timezone' => config('app.timezone'),
                'offset' => now()->utcOffset(),
            ],
        ];
    }

    /**
     * @return array<string, string>|null
     */
    private function typed(Request $request): ?array
    {
        if ($request->inertia() || ! $request->hasSession() || $this->alternates($request) === null) {
            return null;
        }

        return FormInput::texts((array) $request->session()->getOldInput()) ?: null;
    }

    /**
     * Where the language switcher leads from this page: the same page in every language.
     * A post exists in one language only, so from a post it leads to the other language's
     * post list. A welcome page leads to the same platform's page.
     *
     * @return array<string, string>|null
     */
    private function alternates(Request $request): ?array
    {
        $name = (string) $request->route()?->getName();
        $page = Str::after($name, Locale::fromRouteName($name)->routePrefix());

        // A welcome page leads to the same platform's page in the other language.
        if ($page === 'welcome') {
            $platform = $request->route('platform');
            $alternates = [];

            foreach (Locale::cases() as $locale) {
                $alternates[$locale->value] = route($locale->route('welcome'), ['platform' => $platform]);
            }

            return $alternates;
        }

        $target = match (true) {
            in_array($page, Locale::PAGES, true) => $page,
            $page === 'posts.show' => 'posts',
            default => null,
        };

        if ($target === null) {
            return null;
        }

        $alternates = [];

        foreach (Locale::cases() as $locale) {
            $alternates[$locale->value] = route($locale->route($target));
        }

        return $alternates;
    }
}
