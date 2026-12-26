<!DOCTYPE html>
<html lang="{{ str(app()->getLocale())->replace('_', '-') }}" @class(['dark' => ($appearance ?? 'system') == 'dark'])>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">

    {{-- Inline script to detect system dark mode preference and apply it immediately --}}
    <script>
      (function() {
        const appearance = '{{ $appearance ?? "system" }}';

        if (appearance === 'system') {
          const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

          if (prefersDark) {
            document.documentElement.classList.add('dark');
          }
        }
      })();
    </script>

    {{-- The page's own background as soon as app.css is there, which also shows past the page's
         ends when it's pulled further; until then, a color close to it. --}}
    <style>
      html {
        background-color: var(--background, oklch(0.972 0.002 286));
        color-scheme: light;
      }

      html.dark {
        background-color: var(--background, oklch(0.125 0 0));
        color-scheme: dark;
      }
    </style>

    {{-- The canvas for the browser's own bars; use-appearance.tsx keeps it in step with the theme. --}}
    @if (($appearance ?? 'system') === 'system')
      <meta name="theme-color" content="#f5f5f7" media="(prefers-color-scheme: light)">
      <meta name="theme-color" content="#060606" media="(prefers-color-scheme: dark)">
    @else
      <meta name="theme-color" content="{{ $appearance === 'dark' ? '#060606' : '#f5f5f7' }}">
    @endif

    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <link rel="manifest" href="/site.webmanifest">

    {{-- The body font, fetched with the page instead of after app.css is parsed. Turkish letters
         are in latin-ext, which English pages do without. --}}
    @foreach (app()->getLocale() === 'tr' ? ['latin', 'latin-ext'] : ['latin'] as $subset)
      @php($font = Vite::asset("node_modules/@fontsource-variable/google-sans-flex/files/google-sans-flex-{$subset}-wght-normal.woff2"))
      @if ($font)
        <link rel="preload" href="{{ $font }}" as="font" type="font/woff2" crossorigin>
      @endif
    @endforeach

    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/i18n/messages/{$page['props']['locale']}.ts", "resources/js/pages/{$page['component']}.tsx"])
    <x-inertia::head>
      <title>{{ config('app.name', 'Laravel') }}</title>
    </x-inertia::head>
  </head>
  <body class="font-sans antialiased">
    <x-inertia::app />
  </body>
</html>
