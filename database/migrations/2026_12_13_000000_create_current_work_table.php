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
        // One row at most: what the owner is working on now, written in the admin.
        Schema::create('current_work', function (Blueprint $table): void {
            $table->id();
            $table->string('title', 80);
            $table->string('description_tr', 200)->nullable();
            $table->string('description_en', 200)->nullable();
            $table->string('url')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('current_work');
    }
};
