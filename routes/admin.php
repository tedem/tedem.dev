<?php

declare(strict_types=1);

use App\Http\Controllers\Admin\AnnounceReleaseController;
use App\Http\Controllers\Admin\AnswerQuestionController;
use App\Http\Controllers\Admin\ApproveCommentController;
use App\Http\Controllers\Admin\CommentController;
use App\Http\Controllers\Admin\CommentReplyController;
use App\Http\Controllers\Admin\CurrentWorkController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\PostController;
use App\Http\Controllers\Admin\PostPreviewController;
use App\Http\Controllers\Admin\QuestionController;
use App\Http\Controllers\Admin\QuestionEmailController;
use App\Http\Controllers\Admin\ReleaseSubscriberController;
use App\Http\Controllers\Admin\Settings\ProfileController;
use App\Http\Controllers\Admin\Settings\SecurityController;
use App\Http\Controllers\Admin\StatusController;
use App\Http\Controllers\Admin\WorkshopController;
use App\Http\Controllers\Admin\WorkshopNoteController;
use Illuminate\Auth\Middleware\RequirePassword;
use Illuminate\Support\Facades\Route;

/*
| The admin area: Everything behind a login lives under /admin, with route names
| prefixed `admin.`. Fortify's own routes (login, registration, password reset,
| two-factor, passkeys) use the same /admin prefix through config/fortify.php.
*/

Route::prefix('admin')->name('admin.')->group(function (): void {
    Route::middleware(['auth'])->group(function (): void {
        Route::redirect('settings', '/admin/settings/profile')->name('settings');

        Route::get('settings/profile', [ProfileController::class, 'edit'])->name('profile.edit');
        // Throttled, as another email address takes the password; on a count of its own (`profile`).
        Route::patch('settings/profile', [ProfileController::class, 'update'])
            ->middleware('throttle:6,1,profile')
            ->name('profile.update');
    });

    Route::middleware(['auth', 'verified'])->group(function (): void {
        Route::get('/', DashboardController::class)->name('dashboard');

        Route::delete('settings/profile', [ProfileController::class, 'destroy'])
            ->middleware('throttle:6,1,delete-account')
            ->name('profile.destroy');

        Route::get('settings/security', [SecurityController::class, 'edit'])
            ->middleware(RequirePassword::class)
            ->name('security.edit');

        Route::put('settings/password', [SecurityController::class, 'update'])
            ->middleware('throttle:6,1')
            ->name('user-password.update');

        Route::inertia('settings/appearance', 'admin/settings/appearance')->name('appearance.edit');

        // IDs that fit the database's: Anything else is a 404, not a server error.
        $id = '[0-9]{1,18}';

        Route::middleware('can:manage-posts')->where(array_fill_keys(['post', 'status', 'comment', 'question', 'subscriber', 'note'], $id))->group(function (): void {
            Route::post('posts/preview', PostPreviewController::class)->name('posts.preview');
            Route::resource('posts', PostController::class)->except('show');
            Route::resource('statuses', StatusController::class)->only(['index', 'store', 'destroy']);
            Route::put('current-work', [CurrentWorkController::class, 'update'])->name('current-work.update');
            Route::delete('current-work', [CurrentWorkController::class, 'destroy'])->name('current-work.destroy');

            Route::get('comments', [CommentController::class, 'index'])->name('comments.index');
            Route::patch('comments/{comment}/approve', ApproveCommentController::class)->name('comments.approve');
            Route::post('comments/{comment}/replies', CommentReplyController::class)->name('comments.reply');
            Route::patch('comments/{comment}', [CommentController::class, 'update'])->name('comments.update');
            Route::delete('comments/{comment}', [CommentController::class, 'destroy'])->name('comments.destroy');

            Route::resource('questions', QuestionController::class)->only(['index', 'update', 'destroy']);
            Route::put('questions/{question}/answer', AnswerQuestionController::class)->name('questions.answer');
            Route::delete('questions/{question}/email', [QuestionEmailController::class, 'destroy'])->name('questions.email.destroy');

            Route::get('workshop', [WorkshopController::class, 'index'])->name('workshop.index');
            Route::put('workshop/projects/{project}', [WorkshopController::class, 'update'])->name('workshop.update');
            Route::post('workshop/projects/{project}/announcement', AnnounceReleaseController::class)->name('workshop.announce');
            Route::delete('workshop/subscribers/{subscriber}', [ReleaseSubscriberController::class, 'destroy'])->name('workshop.subscribers.destroy');
            Route::post('workshop/notes', [WorkshopNoteController::class, 'store'])->name('workshop.notes.store');
            Route::put('workshop/notes/{note}', [WorkshopNoteController::class, 'update'])->name('workshop.notes.update');
            Route::delete('workshop/notes/{note}', [WorkshopNoteController::class, 'destroy'])->name('workshop.notes.destroy');
        });
    });
});
