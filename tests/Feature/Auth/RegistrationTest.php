<?php

declare(strict_types=1);

use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;

beforeEach(function (): void {
    $this->skipUnlessFortifyHas(Features::registration());
});

test('registration screen can be rendered', function (): void {
    $response = $this->get(route('register'));

    $response->assertOk();
});

test('new users can register', function (): void {
    $response = $this->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('admin.dashboard', absolute: false));
});

test('the login page offers sign-up only while it is open', function (): void {
    $this->get(route('login'))->assertInertia(fn (Assert $page): Assert => $page->where('registerUrl', route('register')));

    config(['fortify.features' => array_values(array_diff(config('fortify.features'), [Features::registration()]))]);

    $this->get(route('login'))->assertInertia(fn (Assert $page): Assert => $page->where('registerUrl', null));
});
