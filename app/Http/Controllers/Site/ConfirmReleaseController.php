<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Enums\Locale;
use App\Http\Controllers\Controller;
use App\Models\ProjectStage;
use App\Models\ReleaseSubscriber;
use App\Support\ReleaseRequest;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

/**
 * The link in ConfirmReleaseRequest. Opening it only asks, on /workshop (release-form.tsx), as
 * mail scanners open links too. The button there puts the address on the project's list.
 */
final class ConfirmReleaseController extends Controller
{
    public function show(string $token): RedirectResponse
    {
        $request = ReleaseRequest::fromToken($token);

        if (! $request instanceof ReleaseRequest) {
            return $this->workshop('confirmed', '');
        }

        return $this->ifOut($request) ?? $this->workshop('confirm', [
            'project' => $request->project->value,
            'url' => route(Locale::current()->route('workshop.confirm.store'), $token),
        ]);
    }

    public function store(string $token): RedirectResponse
    {
        $request = ReleaseRequest::fromToken($token);

        if (! $request instanceof ReleaseRequest) {
            return $this->workshop('confirmed', '');
        }

        if (($out = $this->ifOut($request)) instanceof RedirectResponse) {
            return $out;
        }

        ReleaseSubscriber::query()->createOrFirst(
            ['project' => $request->project, 'email' => $request->email],
            ['locale' => $request->locale],
        );

        return $this->workshop('confirmed', $request->project->value);
    }

    /** What they waited for is out by now: straight to it, where the later email would lead too. */
    private function ifOut(ReleaseRequest $request): ?RedirectResponse
    {
        return in_array($request->project->value, ProjectStage::upcoming(), true)
            ? null
            : redirect(route($request->locale->route('projects')).'#'.$request->project->value);
    }

    /**
     * @param  string|array<string, string>  $value
     */
    private function workshop(string $key, string|array $value): RedirectResponse
    {
        Inertia::flash($key, $value);

        return to_route(Locale::current()->route('workshop'));
    }
}
