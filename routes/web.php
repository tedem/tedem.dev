<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;

// Where password managers and browsers send people to add or manage a passkey.
// It has to stay at the site root, outside the /admin prefix.
Route::get('.well-known/passkey-endpoints', fn () => response()->json([
    'enroll' => route('admin.security.edit'),
    'manage' => route('admin.security.edit'),
]))->name('well-known.passkeys');

require __DIR__.'/site.php';
require __DIR__.'/admin.php';
