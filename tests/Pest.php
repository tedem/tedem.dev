<?php

declare(strict_types=1);

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Feature tests run on the app (Tests\TestCase) with a fresh in-memory database each.
pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');
