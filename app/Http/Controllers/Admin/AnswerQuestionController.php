<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\QuestionAnswered;
use App\Models\Question;
use App\Support\EditVersion;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Throwable;

/**
 * Answers a question, or corrects its answer. An answered question is on the site at once,
 * unless it's private. When its asker left an address, they get the answer by email, once:
 * The address is removed as soon as the mail is out, and kept when it couldn't be sent, so
 * saving the answer again tries once more.
 */
final class AnswerQuestionController extends Controller
{
    public function __invoke(Request $request, Question $question): RedirectResponse
    {
        $validated = $request->validate([
            'answer' => ['required', 'string', 'min:2', 'max:'.Question::MAX_ANSWER_LENGTH],
        ]);

        $question = DB::transaction(function () use ($request, $question, $validated): Question {
            // Locked, so the second of two answers at the same moment sees the first.
            $current = Question::query()->lockForUpdate()->findOrFail($question->id);

            $current->forceFill([
                'answer' => $validated['answer'],
                'answered_at' => $current->answered_at ?? Date::now(),
            ]);

            if ($current->isDirty('answer')) {
                EditVersion::check($request, $current->answerVersion());
            }

            $current->save();

            return $current;
        });

        Inertia::flash('toast', $this->notify($question));

        return back();
    }

    /**
     * @return array{type: string, message: string}
     */
    private function notify(Question $question): array
    {
        if ($question->email === null) {
            return ['type' => 'success', 'message' => __('Answer saved.')];
        }

        try {
            Mail::to($question->email)->send(new QuestionAnswered(
                question: $question->body,
                answer: (string) $question->answer,
                language: $question->locale->value,
                url: $question->url(),
            ));
        } catch (Throwable $throwable) {
            report($throwable);

            return ['type' => 'error', 'message' => __("Answer saved, but the email couldn't be sent. Save it again to retry.")];
        }

        $question->forceFill(['email' => null])->save();

        return ['type' => 'success', 'message' => __('Answer saved and sent by email.')];
    }
}
