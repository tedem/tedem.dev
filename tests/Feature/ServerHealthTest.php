<?php

declare(strict_types=1);

test('a page waits for the SSR server only briefly', function (): void {
    expect(config('inertia.ssr.timeout'))->toBeGreaterThan(0)->toBeLessThan(10);
});
