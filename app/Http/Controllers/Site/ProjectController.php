<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Support\GitHubContributions;
use App\Support\GitHubRepositories;
use Inertia\Inertia;
use Inertia\Response;

/**
 * /projects: the products the owner runs (written in resources/js/content/projects.ts) and
 * their public GitHub repositories, with the GitHub contribution calendar above them.
 */
final class ProjectController extends Controller
{
    public function __invoke(GitHubRepositories $repositories, GitHubContributions $contributions): Response
    {
        return Inertia::render('site/projects', [
            'repositories' => $repositories->all(),
            'githubUrl' => $repositories->profileUrl(),
            'contributions' => $contributions->calendar(),
        ]);
    }
}
