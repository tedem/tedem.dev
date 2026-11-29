<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table): void {
            // How many times the post has really been read (App\Support\PostReads).
            $table->unsignedInteger('reads')->default(0);
        });

        // Who has read which post today, as one-way hashes that change every day, so a
        // reader counts once a day. Rows are deleted after two days; only the totals stay.
        Schema::create('post_reads', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('post_id')->constrained()->cascadeOnDelete();
            $table->char('visitor', 64);
            $table->timestamp('created_at')->index();
            $table->unique(['post_id', 'visitor']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('post_reads');

        Schema::table('posts', function (Blueprint $table): void {
            $table->dropColumn('reads');
        });
    }
};
