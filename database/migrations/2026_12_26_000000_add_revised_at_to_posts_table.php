<?php

declare(strict_types=1);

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
            // When the text last changed while the post was on the site. Null: not since it went out.
            $table->timestamp('revised_at')->nullable()->after('published_at');
        });

        // What the site has shown until now, except on posts that were never saved again: Those
        // were entered with a date in the past.
        DB::table('posts')
            ->whereColumn('updated_at', '>', 'published_at')
            ->whereColumn('updated_at', '>', 'created_at')
            ->update(['revised_at' => DB::raw('updated_at')]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table): void {
            $table->dropColumn('revised_at');
        });
    }
};
