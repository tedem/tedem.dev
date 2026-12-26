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
        // A post and its translation may share a slug: Their addresses differ by "/en".
        Schema::table('posts', function (Blueprint $table): void {
            $table->dropUnique(['slug']);
            $table->unique(['locale', 'slug']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Fails while two languages share a slug: Give one of the two another one first.
        Schema::table('posts', function (Blueprint $table): void {
            $table->dropUnique(['locale', 'slug']);
            $table->unique('slug');
        });
    }
};
