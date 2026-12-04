<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Support\GitHubRepositories;
use Inertia\Inertia;
use Inertia\Response;

/**
 * /projects: the products the owner runs (written in resources/js/content/projects.ts) and
 * their public GitHub repositories.
 */
final class ProjectController extends Controller
{
    public function __invoke(GitHubRepositories $repositories): Response
    {
        return Inertia::render('site/projects', [
            'repositories' => $repositories->all(),
            'githubUrl' => $repositories->profileUrl(),
        ]);
    }
}
