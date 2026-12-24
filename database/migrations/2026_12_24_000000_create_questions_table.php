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
        Schema::create('questions', function (Blueprint $table): void {
            $table->id();
            // The language of the page it was asked on; its answer shows on that page only.
            $table->string('locale', 2);
            // Null: asked without a name.
            $table->string('name', 80)->nullable();
            // Where to say that there's an answer. Emptied once that mail is sent.
            $table->string('email')->nullable();
            $table->text('body');
            // The paper it was written on.
            $table->string('color', 10);
            // The answer is for the asker's email only; never shown on the site.
            $table->boolean('is_private')->default(false);
            $table->text('answer')->nullable();
            // Null: waiting for an answer. Questions appear on the site once answered.
            $table->timestamp('answered_at')->nullable()->index();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('questions');
    }
};
