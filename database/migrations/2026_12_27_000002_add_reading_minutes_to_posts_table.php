<?php

declare(strict_types=1);

use App\Models\Post;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table): void {
            // Counted when the body is saved (App\Models\Post), so that lists don't render it.
            $table->unsignedSmallInteger('reading_minutes')->default(1);
        });

        // Past the model's events and dates: The posts themselves haven't changed.
        Post::query()->each(function (Post $post): void {
            DB::table('posts')->where('id', $post->id)->update(['reading_minutes' => $post->countReadingMinutes()]);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table): void {
            $table->dropColumn('reading_minutes');
        });
    }
};
