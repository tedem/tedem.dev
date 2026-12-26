<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\Locale;
use App\Models\Post;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

final class PostRequest extends FormRequest
{
    /**
     * Str::slug, with two changes for titles like "tedem.dev’i nasıl kurdum": Apostrophes are
     * dropped, so a Turkish suffix stays on its word ("dev’i" -> "devi"), and other punctuation
     * separates words instead of vanishing ("tedem.dev" -> "tedem-dev", not "tedemdev").
     * Turkish letters become their Latin look-alikes ("nasıl" -> "nasil").
     */
    public static function slug(string $text): string
    {
        $text = str_replace(["'", '’', 'ʼ'], '', $text);
        $text = preg_replace('/[^\p{L}\p{N}\s-]+/u', ' ', $text) ?? $text;

        return Str::slug($text);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $post = $this->route('post');
        $locale = $this->input('locale');

        return [
            'locale' => ['required', Rule::enum(Locale::class)],
            'title' => ['required', 'string', 'max:200'],
            'slug' => [
                'required', 'string', 'max:200', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                // Within its language, so a post and its translation can share one.
                Rule::unique('posts', 'slug')->where('locale', is_string($locale) ? $locale : '')->ignore($post instanceof Post ? $post->id : null),
            ],
            'description' => ['required', 'string', 'max:300'],
            'body' => ['required', 'string'],
            // Empty: draft. A date in the future schedules the post.
            'published_at' => ['nullable', 'date'],
        ];
    }

    /**
     * An empty slug comes from the title; any slug is normalized ("Hello World!" -> "hello-world").
     * Keep in step with slugify() in resources/js/components/admin/post-form.tsx.
     */
    protected function prepareForValidation(): void
    {
        $slug = $this->input('slug');
        $source = is_string($slug) && $slug !== '' ? $slug : $this->input('title');

        $this->merge(['slug' => self::slug(is_string($source) ? $source : '')]);
    }
}
