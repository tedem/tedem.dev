<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Question;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

/**
 * Gives up on an answer's email that can't be sent (AnswerQuestionController): The address is
 * removed, as it is after a sent one, and the question stops waiting.
 */
final class QuestionEmailController extends Controller
{
    public function destroy(Question $question): RedirectResponse
    {
        // Before the answer, the address is still needed for it.
        abort_unless($question->isAnswered(), 404);

        $question->forceFill(['email' => null])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Address deleted.')]);

        return back();
    }
}
