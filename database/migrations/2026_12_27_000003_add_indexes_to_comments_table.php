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
        // PostgreSQL makes none for a foreign key: Without them, each post page and each deletion
        // of a post, comment, or user reads the whole table.
        Schema::table('comments', function (Blueprint $table): void {
            $table->index('post_id');
            $table->index('parent_id');
            $table->index('user_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('comments', function (Blueprint $table): void {
            $table->dropIndex(['post_id']);
            $table->dropIndex(['parent_id']);
            $table->dropIndex(['user_id']);
        });
    }
};
