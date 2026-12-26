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
        // The account a reply was written with may be deleted, which empties `user_id`.
        Schema::table('comments', function (Blueprint $table): void {
            $table->boolean('from_owner')->default(false);
        });

        DB::table('comments')->whereNotNull('user_id')->update(['from_owner' => true]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('comments', function (Blueprint $table): void {
            $table->dropColumn('from_owner');
        });
    }
};
