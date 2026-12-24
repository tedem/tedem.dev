<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ReleaseSubscriber;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

/** Takes an address off a project's list, for someone who no longer wants the email. */
final class ReleaseSubscriberController extends Controller
{
    public function destroy(ReleaseSubscriber $subscriber): RedirectResponse
    {
        $subscriber->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Address deleted.')]);

        return back();
    }
}
