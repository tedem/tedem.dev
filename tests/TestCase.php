<?php

declare(strict_types=1);

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Http;
use Laravel\Fortify\Features;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Render pages without a Vite manifest or dev server, so tests never depend on built assets.
        $this->withoutVite();

        // Sign-in and password resets wait 200ms against timing attacks; tests need no such guard.
        config(['auth.timebox_duration' => 0]);

        // Pages are not server-rendered in tests: the result would depend on whether an SSR or
        // Vite dev server happens to be running.
        config(['inertia.ssr.enabled' => false]);

        // Nothing leaves the machine: a test that reaches out without Http::fake() fails.
        Http::preventStrayRequests();
    }

    protected function skipUnlessFortifyHas(string $feature, ?string $message = null): void
    {
        if (! Features::enabled($feature)) {
            $this->markTestSkipped($message ?? "Fortify feature [{$feature}] is not enabled.");
        }
    }
}
