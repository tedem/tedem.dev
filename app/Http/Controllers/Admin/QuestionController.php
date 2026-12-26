<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\Locale;
use App\Http\Controllers\Controller;
use App\Models\Question;
use App\Support\Pages;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\Paginator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Visitors' questions from /ask: They wait here until answered (AnswerQuestionController),
 * and can be corrected or deleted at any time.
 */
final class QuestionController extends Controller
{
    private const array FILTERS = ['pending', 'answered', 'all'];

    /** Questions per page; the filter's count says how many there are in all. */
    private const int PER_PAGE = 50;

    public function index(Request $request): Response|RedirectResponse
    {
        $filter = in_array($request->query('status'), self::FILTERS, true) ? $request->query('status') : 'pending';

        $questions = Question::query()
            ->when($filter === 'pending', fn ($query) => $query->pending())
            ->when($filter === 'answered', fn ($query) => $query->answered())
            ->latest()
            ->latest('id')
            ->paginate(self::PER_PAGE, page: min(Paginator::resolveCurrentPage(), 1_000_000))
            ->withQueryString();

        // Past the last page (the last questions there were answered or deleted): Go to the
        // last page that has any, rather than showing an empty list.
        if ($questions->isEmpty() && $questions->currentPage() > 1) {
            return to_route('admin.questions.index', array_filter([
                'status' => $request->query('status'),
                'page' => $questions->lastPage() > 1 ? $questions->lastPage() : null,
            ]));
        }

        return Inertia::render('admin/questions/index', [
            'questions' => $questions->getCollection()->map(fn (Question $question): array => [
                'id' => $question->id,
                'locale' => $question->locale->value,
                'name' => $question->name,
                'email' => $question->email,
                'body' => $question->body,
                'isPrivate' => $question->is_private,
                'answer' => $question->answer,
                'createdAt' => $question->created_at?->toIso8601String(),
                'answeredAt' => $question->answered_at?->toIso8601String(),
                'url' => $question->url(),
                'answerVersion' => $question->answerVersion(),
            ]),
            'pagination' => Pages::of($questions),
            'filter' => $filter,
            'counts' => [
                'pending' => Question::query()->pending()->count(),
                'answered' => Question::query()->answered()->count(),
                'all' => Question::query()->count(),
            ],
            'limits' => ['question' => Question::MAX_LENGTH, 'answer' => Question::MAX_ANSWER_LENGTH],
        ]);
    }

    /**
     * Corrects a question: a typo, something personal that shouldn't be on the site, or the
     * language, when it was asked on the other one's page. What its asker chose (private or not,
     * the address) stays theirs.
     */
    public function update(Request $request, Question $question): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['nullable', 'string', 'max:80'],
            'body' => ['required', 'string', 'min:'.Question::MIN_LENGTH, 'max:'.Question::MAX_LENGTH],
            'locale' => ['required', Rule::enum(Locale::class)],
        ], [], ['body' => 'question']);

        $question->fill($validated)->forceFill(['locale' => $validated['locale']])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Question updated.')]);

        return back();
    }

    public function destroy(Question $question): RedirectResponse
    {
        $question->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Question deleted.')]);

        return back();
    }
}
