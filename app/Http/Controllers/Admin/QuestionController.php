<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Question;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\Paginator;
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
            'pagination' => $this->pagination($questions),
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
     * Corrects a question: a typo, or something personal that shouldn't be on the site. What
     * its asker chose (private or not, the address) stays theirs.
     */
    public function update(Request $request, Question $question): RedirectResponse
    {
        $question->update($request->validate([
            'name' => ['nullable', 'string', 'max:80'],
            'body' => ['required', 'string', 'min:'.Question::MIN_LENGTH, 'max:'.Question::MAX_LENGTH],
        ], [], ['body' => 'question']));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Question updated.')]);

        return back();
    }

    public function destroy(Question $question): RedirectResponse
    {
        $question->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Question deleted.')]);

        return back();
    }

    /**
     * Where the list stands, for the pager under it.
     *
     * @param  LengthAwarePaginator<int, Question>  $paginator
     * @return array{page: int, lastPage: int, from: int|null, to: int|null, total: int, previous: string|null, next: string|null}
     */
    private function pagination(LengthAwarePaginator $paginator): array
    {
        return [
            'page' => $paginator->currentPage(),
            'lastPage' => $paginator->lastPage(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
            'total' => $paginator->total(),
            'previous' => $paginator->previousPageUrl(),
            'next' => $paginator->nextPageUrl(),
        ];
    }
}
