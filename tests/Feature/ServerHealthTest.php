<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Log;
use Inertia\Ssr\SsrErrorType;
use Inertia\Ssr\SsrRenderFailed;

test('a page that is not rendered on the server is logged once', function (): void {
    Log::spy();

    event(new SsrRenderFailed(['component' => 'site/home'], 'refused', SsrErrorType::Connection));
    event(new SsrRenderFailed(['component' => 'site/ask'], 'refused', SsrErrorType::Connection));
    event(new SsrRenderFailed(['component' => 'site/ask'], 'window is not defined', SsrErrorType::BrowserApi));

    Log::shouldHaveReceived('error')->twice();
});

test('a page waits for the SSR server only briefly', function (): void {
    expect(config('inertia.ssr.timeout'))->toBeGreaterThan(0)->toBeLessThan(10);
});
