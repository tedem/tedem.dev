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
        // Where a project stands on /workshop; one without a row stands at its default.
        Schema::create('project_stages', function (Blueprint $table): void {
            $table->id();
            $table->string('project', 20)->unique();
            $table->string('stage', 10);
            $table->timestamps();
        });

        Schema::create('workshop_notes', function (Blueprint $table): void {
            $table->id();
            // Null: about this site.
            $table->string('project', 20)->nullable();
            $table->string('body_tr', 160);
            $table->string('body_en', 160);
            $table->date('noted_on')->index();
            $table->timestamps();
        });

        // Who wants to hear when a project is out. A row is deleted once its mail is sent.
        Schema::create('release_subscribers', function (Blueprint $table): void {
            $table->id();
            $table->string('project', 20);
            $table->string('email');
            // The language of the page it was left on, for the mail.
            $table->string('locale', 2);
            $table->timestamps();
            $table->unique(['project', 'email']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('release_subscribers');
        Schema::dropIfExists('workshop_notes');
        Schema::dropIfExists('project_stages');
    }
};
