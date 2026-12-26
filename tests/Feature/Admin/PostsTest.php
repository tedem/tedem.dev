<?php

declare(strict_types=1);

use App\Enums\Locale;
use App\Models\Post;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are sent to the login page', function (): void {
    $this->get(route('admin.posts.index'))->assertRedirect(route('login'));
});

test("users without admin rights can't manage posts", function (): void {
    $this->actingAs(User::factory()->create());

    $this->get(route('admin.posts.index'))->assertForbidden();
    $this->post(route('admin.posts.store'), [])->assertForbidden();
    $this->post(route('admin.posts.preview'), ['body' => '# Hi'])->assertForbidden();
});

test('admins see every post with its status', function (): void {
    Post::factory()->create(['title' => 'Live']);
    Post::factory()->draft()->create(['title' => 'Draft']);
    Post::factory()->scheduled()->create(['title' => 'Later']);

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.posts.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/posts/index')
            ->has('posts', 3)
            ->where('posts', fn ($posts): bool => collect($posts)->pluck('status', 'title')->sortKeys()->all() === [
                'Draft' => 'draft', 'Later' => 'scheduled', 'Live' => 'published',
            ]));
});

test('the page for a new post opens', function (): void {
    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.posts.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page->component('admin/posts/create'));
});

test('the page for editing a post has what the form shows', function (): void {
    $post = Post::factory()->create(['title' => 'Hello', 'slug' => 'hello', 'body' => '## Hi', 'published_at' => '2026-12-01 09:30:00']);

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.posts.edit', $post))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/posts/edit')
            ->where('post', [
                'id' => $post->id,
                'locale' => 'tr',
                'title' => 'Hello',
                'slug' => 'hello',
                'description' => $post->description,
                'body' => '## Hi',
                'publishedAt' => '2026-12-01T09:30',
                'status' => 'published',
                'version' => $post->editVersion(),
                'url' => $post->url(),
            ]));
});

test('a post that is not out has no address on its page for editing', function (string $state, string $status): void {
    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.posts.edit', Post::factory()->{$state}()->create()))
        ->assertInertia(fn (Assert $page): Assert => $page->where('post.status', $status)->where('post.url', null));
})->with([['draft', 'draft'], ['scheduled', 'scheduled']]);

test('admins can create a post, with the slug taken from the title', function (): void {
    $this->actingAs(User::factory()->admin()->create());

    $response = $this->post(route('admin.posts.store'), [
        'locale' => 'tr',
        'title' => 'Hello World!',
        'slug' => '',
        'description' => 'A first post.',
        'body' => '## Hi',
        'published_at' => '',
    ]);

    $post = Post::query()->sole();

    expect($post->slug)->toBe('hello-world')
        ->and($post->published_at)->toBeNull();

    $response->assertRedirect(route('admin.posts.edit', $post));
});

test("the public ID can't be set from the form", function (): void {
    $post = Post::factory()->create();
    $code = $post->public_id;
    $this->actingAs(User::factory()->admin()->create());

    $this->put(route('admin.posts.update', $post), [
        'locale' => 'tr',
        'title' => $post->title,
        'slug' => $post->slug,
        'description' => $post->description,
        'body' => $post->body,
        'public_id' => 'hacked',
        'version' => $post->editVersion(),
    ])->assertSessionHasNoErrors();

    expect($post->refresh()->public_id)->toBe($code);
});

test('slugs from Turkish titles keep their words', function (string $title, string $slug): void {
    $this->actingAs(User::factory()->admin()->create());

    $this->post(route('admin.posts.store'), [
        'locale' => 'tr',
        'title' => $title,
        'slug' => '',
        'description' => 'A post.',
        'body' => '## Hi',
        'published_at' => '',
    ])->assertSessionHasNoErrors();

    expect(Post::query()->sole()->slug)->toBe($slug);
})->with([
    'suffix after an apostrophe, dot between words' => ['tedem.dev’i nasıl kurdum', 'tedem-devi-nasil-kurdum'],
    'straight apostrophe' => ["Laravel'de kuyruklar", 'laravelde-kuyruklar'],
    'dotted and dotless i' => ['İzleyici yok, ılık çay', 'izleyici-yok-ilik-cay'],
    'other Turkish letters' => ['Çağrı Şükrü Ödül', 'cagri-sukru-odul'],
    'version numbers' => ['PHP 8.6 & Laravel 13', 'php-8-6-laravel-13'],
]);

test('a typed slug is normalized by the same rules', function (): void {
    $this->actingAs(User::factory()->admin()->create());

    $this->post(route('admin.posts.store'), [
        'locale' => 'tr',
        'title' => 'Anything',
        'slug' => 'Nasıl Kurdum?',
        'description' => 'A post.',
        'body' => '## Hi',
        'published_at' => '',
    ])->assertSessionHasNoErrors();

    expect(Post::query()->sole()->slug)->toBe('nasil-kurdum');
});

test('slugs must be unique within a language', function (): void {
    Post::factory()->create(['slug' => 'taken']);
    $this->actingAs(User::factory()->admin()->create());

    $this->post(route('admin.posts.store'), [
        'locale' => 'tr',
        'title' => 'Another',
        'slug' => 'taken',
        'description' => 'x',
        'body' => 'x',
    ])->assertSessionHasErrors('slug');

    $this->post(route('admin.posts.store'), [
        'locale' => 'en',
        'title' => 'Its translation',
        'slug' => 'taken',
        'description' => 'x',
        'body' => 'x',
    ])->assertSessionHasNoErrors();

    $translation = Post::query()->firstWhere('locale', 'en');

    $this->put(route('admin.posts.update', $translation), [
        ...$translation->only(['title', 'slug', 'description', 'body']),
        'locale' => 'tr',
        'version' => $translation->editVersion(),
    ])->assertSessionHasErrors('slug');
});

test('admins can update and publish a post', function (): void {
    $post = Post::factory()->draft()->create();
    $this->actingAs(User::factory()->admin()->create());

    $this->from(route('admin.posts.edit', $post))
        ->put(route('admin.posts.update', $post), [
            'locale' => 'tr',
            'title' => 'Renamed',
            'slug' => $post->slug,
            'description' => 'Updated.',
            'body' => 'New body',
            'published_at' => '2026-01-01T10:00',
            'version' => $post->editVersion(),
        ])
        ->assertRedirect(route('admin.posts.edit', $post));

    $post->refresh();

    expect($post->title)->toBe('Renamed')
        ->and($post->isPublished())->toBeTrue();
});

test("a save over a newer version is refused, unless it's meant", function (): void {
    $post = Post::factory()->create(['title' => 'First']);
    $this->actingAs(User::factory()->admin()->create());

    $this->get(route('admin.posts.edit', $post))
        ->assertInertia(fn (Assert $page): Assert => $page->where('post.version', $post->editVersion()));

    $opened = $post->editVersion();
    $save = fn (string $title, array $extra = []) => $this->put(route('admin.posts.update', $post), [
        'locale' => 'tr',
        'title' => $title,
        'slug' => $post->slug,
        'description' => $post->description,
        'body' => $post->body,
        'published_at' => '',
        ...$extra,
    ]);

    $save('From the other tab', ['version' => $opened])->assertSessionHasNoErrors();
    // Sent again, as after an answer that got lost, it's no conflict.
    $save('From the other tab', ['version' => $opened])->assertSessionHasNoErrors();
    // Within the same second, so a time of the last change wouldn't tell them apart.
    $save('From this tab', ['version' => $opened])->assertSessionHasErrors('version');
    $save('Without a version')->assertSessionHasErrors('version');
    expect($post->fresh()->title)->toBe('From the other tab');

    $save('From this tab', ['version' => $opened, 'overwrite' => true])->assertSessionHasNoErrors();
    expect($post->fresh()->title)->toBe('From this tab');
});

test("the editor is told when it's signed out, instead of being led away", function (): void {
    $post = Post::factory()->create();

    $this->put(route('admin.posts.update', $post), [], ['X-Stay-On-Page' => 'true'])->assertUnauthorized();
    $this->put(route('admin.posts.update', $post))->assertRedirect(route('login'));
});

test('the editor stays as it is when a new version of the site went out meanwhile', function (): void {
    $post = Post::factory()->create();
    $this->actingAs(User::factory()->admin()->create());
    $edit = route('admin.posts.edit', $post);
    $old = ['X-Inertia' => 'true', 'X-Inertia-Version' => 'before'];

    $this->get($edit, [...$old, 'X-Stay-On-Page' => 'true', 'Referer' => $edit])
        ->assertOk()
        ->assertJsonPath('version', 'before');

    // Another page may need the new files.
    $this->get($edit, [...$old, 'X-Stay-On-Page' => 'true', 'Referer' => route('admin.posts.create')])->assertStatus(409);
    $this->get($edit, [...$old, 'Referer' => $edit])->assertStatus(409);
});

test('a post is written in one of the site languages', function (mixed $locale): void {
    $this->actingAs(User::factory()->admin()->create());

    $this->post(route('admin.posts.store'), [
        'locale' => $locale,
        'title' => 'Hello',
        'description' => 'x',
        'body' => 'x',
    ])->assertSessionHasErrors('locale');
})->with([null, 'de', 'TR', [['tr']]]);

test('admins can write a post in English', function (): void {
    $this->actingAs(User::factory()->admin()->create());

    $this->post(route('admin.posts.store'), [
        'locale' => 'en',
        'title' => 'Hello',
        'description' => 'x',
        'body' => 'x',
        'published_at' => '2026-01-01T10:00',
    ])->assertSessionHasNoErrors();

    $post = Post::query()->sole();

    expect($post->locale)->toBe(Locale::English)
        ->and($post->url())->toBe(url("/en/posts/hello/{$post->public_id}"));
});

test('the post list shows the language and address of each post', function (): void {
    $post = Post::factory()->english()->create();
    $this->actingAs(User::factory()->admin()->create());

    $this->get(route('admin.posts.index'))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('posts.0.locale', 'en')
            ->where('posts.0.path', "/en/posts/{$post->slug}/{$post->public_id}"));
});

test('admins can delete a post', function (): void {
    $post = Post::factory()->create();
    $this->actingAs(User::factory()->admin()->create());

    $this->delete(route('admin.posts.destroy', $post))->assertRedirect(route('admin.posts.index'));

    expect(Post::query()->count())->toBe(0);
});

test('the preview renders Markdown like the public page', function (): void {
    $this->actingAs(User::factory()->admin()->create());

    $this->postJson(route('admin.posts.preview'), ['body' => "## Title\n\n- [x] done\n\n```php\necho 1;\n```"])
        ->assertOk()
        ->assertJsonPath('html', fn (string $html): bool => str_contains($html, '<h2 id="title">Title')
            && str_contains($html, 'type="checkbox"')
            && str_contains($html, 'class="phiki language-php'));
});

test('admins can narrow the list to one status and one language, with counts that follow the language', function (): void {
    Post::factory()->create(['title' => 'Live tr', 'locale' => 'tr']);
    Post::factory()->create(['title' => 'Live en', 'locale' => 'en']);
    Post::factory()->draft()->create(['title' => 'Draft en', 'locale' => 'en']);
    Post::factory()->scheduled()->create(['title' => 'Later tr', 'locale' => 'tr']);

    $this->actingAs(User::factory()->admin()->create());

    $this->get(route('admin.posts.index'))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('filter', ['status' => 'all', 'locale' => null])
            ->has('posts', 4)
            ->where('counts', ['all' => 4, 'draft' => 1, 'scheduled' => 1, 'published' => 2]));

    $this->get(route('admin.posts.index', ['status' => 'published', 'locale' => 'en']))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('filter', ['status' => 'published', 'locale' => 'en'])
            ->where('posts', fn ($posts): bool => collect($posts)->pluck('title')->all() === ['Live en'])
            ->where('counts', ['all' => 2, 'draft' => 1, 'scheduled' => 0, 'published' => 1]));

    $this->get(route('admin.posts.index', ['status' => 'scheduled']))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('posts', fn ($posts): bool => collect($posts)->pluck('title')->all() === ['Later tr']));
});

test('unknown filters fall back to every post', function (): void {
    Post::factory()->count(2)->create();

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.posts.index', ['status' => 'deleted', 'locale' => 'de']))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('filter', ['status' => 'all', 'locale' => null])
            ->has('posts', 2));
});

test('an address with something other than an ID is not found', function (string $id): void {
    $this->actingAs(User::factory()->admin()->create())->get("/admin/posts/{$id}/edit")->assertNotFound();
})->with(['12x', '99999999999999999999']);
