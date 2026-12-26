<?php

declare(strict_types=1);

use App\Enums\Locale;
use App\Enums\WelcomePlatform;
use App\Http\Controllers\Site\CommentController;
use App\Http\Controllers\Site\ConfirmReleaseController;
use App\Http\Controllers\Site\ContactController;
use App\Http\Controllers\Site\ContactWhatsAppController;
use App\Http\Controllers\Site\FeedController;
use App\Http\Controllers\Site\GitHubSocialImageController;
use App\Http\Controllers\Site\HomeController;
use App\Http\Controllers\Site\PostController;
use App\Http\Controllers\Site\PostImageController;
use App\Http\Controllers\Site\PostReadController;
use App\Http\Controllers\Site\ProjectController;
use App\Http\Controllers\Site\QuestionController;
use App\Http\Controllers\Site\RobotsController;
use App\Http\Controllers\Site\SitemapController;
use App\Http\Controllers\Site\WelcomeController;
use App\Http\Controllers\Site\WorkshopController;
use App\Http\Middleware\SetLocale;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\Route;
use Illuminate\View\Middleware\ShareErrorsFromSession;

/*
| The public site, once per language (see App\Enums\Locale): Turkish without a prefix
| (/about, route "about"), English under /en (/en/about, route "en.about").
*/
foreach (Locale::cases() as $locale) {
    Route::prefix($locale->prefix())
        ->name($locale->routePrefix())
        ->middleware(SetLocale::class.':'.$locale->value)
        ->group(function (): void {
            Route::get('/', HomeController::class)->name('home');
            Route::inertia('about', 'site/about')->name('about');
            Route::get('projects', ProjectController::class)->name('projects');
            // A product's story; the copy lives in resources/js/i18n/messages (productPages).
            Route::inertia('projects/settiny', 'site/products/settiny')->name('projects.settiny');
            Route::inertia('projects/alpine', 'site/products/alpine')->name('projects.alpine');
            Route::get('posts', [PostController::class, 'index'])->name('posts');
            // The public ID finds the post; the slug is for people and is corrected if it's out of date.
            Route::get('posts/{slug}/{publicId}', [PostController::class, 'show'])
                ->where(['slug' => '[a-z0-9]+(?:-[a-z0-9]+)*', 'publicId' => '[A-Za-z0-9]+'])
                ->name('posts.show');
            Route::post('posts/{slug}/{publicId}/comments', [CommentController::class, 'store'])
                ->where(['slug' => '[a-z0-9]+(?:-[a-z0-9]+)*', 'publicId' => '[A-Za-z0-9]+'])
                ->name('posts.comments.store');
            Route::get('workshop', [WorkshopController::class, 'index'])->name('workshop');
            Route::post('workshop', [WorkshopController::class, 'store'])->name('workshop.store');
            Route::get('workshop/confirm/{token}', [ConfirmReleaseController::class, 'show'])->name('workshop.confirm');
            Route::post('workshop/confirm/{token}', [ConfirmReleaseController::class, 'store'])->name('workshop.confirm.store');
            Route::get('ask', [QuestionController::class, 'index'])->name('ask');
            Route::post('ask', [QuestionController::class, 'store'])->name('ask.store');
            Route::get('contact', [ContactController::class, 'show'])->name('contact');
            Route::post('contact', [ContactController::class, 'store'])->name('contact.store');
            // Posted, not linked: The number is only ever in this answer (see the controller).
            Route::post('contact/whatsapp', ContactWhatsAppController::class)
                ->middleware('throttle:whatsapp')
                ->name('contact.whatsapp');
            // Both legal pages share one component; the copy lives in resources/js/i18n/legal.
            Route::inertia('terms-of-service', 'site/legal', ['document' => 'terms'])->name('terms');
            Route::inertia('privacy-policy', 'site/legal', ['document' => 'privacy'])->name('privacy');
            // The page a platform's bio links to (tedem.dev/x); only the platforms listed match.
            Route::get('{platform}', WelcomeController::class)
                ->whereIn('platform', WelcomePlatform::values())
                ->name('welcome');
            // The same for everyone, like the crawler files below: no session, no cookies. Readers ask
            // for it again and again: With an ETag, one that hasn't changed is answered with a 304.
            Route::get('feed.xml', FeedController::class)
                ->withoutMiddleware([StartSession::class, ShareErrorsFromSession::class, PreventRequestForgery::class])
                ->middleware('cache.headers:etag')
                ->name('feed');
        });
}

/*
| Files for crawlers and link previews, the same for everyone: no session, so no cookies.
| A response with a cookie is never stored by Cloudflare's cache, and each bot visit would
| otherwise leave an empty session row behind.
*/
Route::withoutMiddleware([StartSession::class, ShareErrorsFromSession::class, PreventRequestForgery::class])
    ->group(function (): void {
        Route::get('sitemap.xml', SitemapController::class)->name('sitemap');
        Route::get('robots.txt', RobotsController::class)->name('robots');
        // A post's share image; one address whatever the post's language.
        Route::get('og/posts/{publicId}.png', PostImageController::class)
            ->where('publicId', '[A-Za-z0-9]+')
            ->name('posts.image');
        // A GitHub repository's social preview image, shown on the projects page.
        Route::get('og/repositories/{file}', GitHubSocialImageController::class)
            ->where('file', '[A-Za-z0-9._-]+\.(?:png|jpg|gif)')
            ->name('repositories.image');
    });

// The browser reports a real read of a post here (App\Support\PostReads).
Route::post('posts/{publicId}/reads', PostReadController::class)
    ->where('publicId', '[A-Za-z0-9]+')
    ->middleware('throttle:reads')
    ->name('posts.reads.store');
