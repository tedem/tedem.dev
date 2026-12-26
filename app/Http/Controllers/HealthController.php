<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

/**
 * /up, for the uptime monitor: a server error when the database is down. Laravel's own page for
 * it runs a script from another site, in the same browser as the admin.
 */
final class HealthController extends Controller
{
    public function __invoke(): Response
    {
        DB::select('select 1');

        return response('OK', headers: ['Content-Type' => 'text/plain']);
    }
}
