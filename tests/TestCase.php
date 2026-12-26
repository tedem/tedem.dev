<?php

declare(strict_types=1);

namespace Tests;

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Http;
use Laravel\Fortify\Features;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Render pages without a Vite manifest or dev server, so tests never depend on built assets.
        $this->withoutVite();

        // Sign-in and password resets wait 200 ms against timing attacks; tests need no such guard.
        config(['auth.timebox_duration' => 0]);

        // Pages aren't server-rendered in tests: The result would depend on whether an SSR or
        // Vite dev server happens to be running.
        config(['inertia.ssr.enabled' => false]);

        // What tests provoke doesn't belong in the log of the site on this computer.
        config(['logging.default' => 'null']);

        // Nothing leaves the machine: A test that reaches out without Http::fake() fails.
        Http::preventStrayRequests();
    }

    /**
     * With cached settings, Laravel reads none from phpunit.xml: The tests would empty the
     * database that the site on this computer uses.
     */
    final public function createApplication(): Application
    {
        $app = parent::createApplication();

        if ($app->configurationIsCached()) {
            throw new RuntimeException('The settings are cached. Run "php artisan config:clear" before the tests.');
        }

        return $app;
    }

    protected function skipUnlessFortifyHas(string $feature, ?string $message = null): void
    {
        if (! Features::enabled($feature)) {
            $this->markTestSkipped($message ?? "Fortify feature [{$feature}] is not enabled.");
        }
    }
}
