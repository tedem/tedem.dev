{{--
  Shown while deploy:update runs (`php artisan down --render=maintenance`). Laravel renders
  it once when the site goes down and serves the stored HTML, so it must not depend on the
  built assets, the database, or the session: Everything is inline, colors included (the
  site's own, from resources/css/app.css). Both languages, side by side, since the request's
  language is unknown here.

  The browser loads the page again by the Refresh header Laravel sends with it, from the
  --refresh of App\Console\Commands\DeployUpdateCommand. The bar only says that work goes on:
  Nobody knows how long is left, and it has to look the same after each of those reloads.
--}}
@php
    // The "//." mark as resources/og/icons.mjs draws it, for the page and for the tab's icon.
    $mark = '<rect class="square" width="512" height="512" rx="143.36"/><path class="sign" d="M178.07 361.44H148.18L214.51 148.48H243.95ZM262.69 361.44H232.8L299.13 148.48H328.57ZM341.51 363.52Q332.14 363.52 325.75 357.05Q319.35 350.58 319.35 341.21Q319.35 332.14 325.75 325.75Q332.14 319.35 341.51 319.35Q350.88 319.35 357.35 325.75Q363.82 332.14 363.82 341.21Q363.82 350.58 357.35 357.05Q350.88 363.52 341.51 363.52Z"/>';
    $icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><style>.square{fill:#171717}.sign{fill:#f5f5f5}@media (prefers-color-scheme:dark){.square{fill:#eee}.sign{fill:#262626}}</style>'.$mark.'</svg>';
@endphp
<!DOCTYPE html>
<html lang="tr">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="robots" content="noindex">
    <meta name="color-scheme" content="light dark">
    <title>{{ config('app.name') }}</title>
    <link rel="icon" href="data:image/svg+xml,{{ rawurlencode($icon) }}" type="image/svg+xml">
    <style>
      :root {
        color-scheme: light dark;
        --canvas: oklch(0.972 0.002 286);
        --surface: oklch(1 0 0);
        --text: oklch(0.145 0 0);
        --quiet: oklch(0.52 0 0);
        --line: oklch(0.145 0 0 / 0.06);
        --track: oklch(0.145 0 0 / 0.08);
        --square: oklch(0.205 0 0);
        --sign: oklch(0.97 0 0);
        --shadow: 0 1px 2px rgb(0 0 0 / 0.03), 0 12px 32px -18px rgb(0 0 0 / 0.12);
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --canvas: oklch(0.125 0 0);
          --surface: oklch(0.175 0 0);
          --text: oklch(0.95 0 0);
          --quiet: oklch(0.708 0 0);
          --line: oklch(0.95 0 0 / 0.08);
          --track: oklch(0.95 0 0 / 0.12);
          --square: oklch(0.95 0 0);
          --sign: oklch(0.269 0 0);
          --shadow: inset 0 1px 0 rgb(255 255 255 / 0.04);
        }
      }
      @media (prefers-contrast: more) {
        :root { --quiet: var(--text); --line: var(--text); --track: color-mix(in oklab, var(--text) 35%, var(--surface)); }
      }

      * { box-sizing: border-box; margin: 0; }
      html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
      body {
        min-height: 100vh;
        min-height: 100svh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1.25rem;
        padding: max(1.5rem, env(safe-area-inset-top)) min(1.5rem, 6.5vw) max(1.5rem, env(safe-area-inset-bottom));
        background: var(--canvas);
        color: var(--text);
        font-family: ui-rounded, system-ui, sans-serif;
        overflow-wrap: break-word;
        -webkit-font-smoothing: antialiased;
      }
      main {
        width: 100%;
        max-width: 44rem;
        padding: min(2.5rem, 8vw);
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 28px;
        box-shadow: var(--shadow);
      }
      .mark { display: block; width: 3.5rem; height: 3.5rem; }
      .square { fill: var(--square); }
      .sign { fill: var(--sign); }
      .languages {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
        gap: 2rem 2.5rem;
        margin-top: 2.5rem;
      }
      h1, h2 { font-size: min(1.625rem, 11vw); font-weight: 500; line-height: 1.2; letter-spacing: -0.03em; text-wrap: balance; }
      .languages p { margin-top: 0.625rem; font-size: 1rem; line-height: 1.6; color: var(--quiet); text-wrap: pretty; }
      .wait { margin-top: 2.5rem; height: 4px; border-radius: 4px; background: var(--track); overflow: hidden; }
      .wait::before { content: ''; display: block; width: 25%; height: 100%; border-radius: inherit; background: var(--text); animation: wait 2.5s ease-in-out infinite; }
      .command { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.75rem; line-height: 1.5; color: var(--quiet); text-align: center; }
      /* A short piece glides through, from outside the track to outside it. */
      @keyframes wait { from { transform: translateX(-100%); } to { transform: translateX(400%); } }
      @media (prefers-reduced-motion: reduce) { .wait { display: none; } }
    </style>
  </head>
  <body>
    <main>
      <svg class="mark" viewBox="0 0 512 512" aria-hidden="true">{!! $mark !!}</svg>

      <div class="languages">
        <div>
          <h1>Birazdan buradayım.</h1>
          <p>Site güncelleniyor; bir dakika içinde geri döner. Sayfa kendini yenileyecek.</p>
        </div>
        <div lang="en">
          <h2>Back in a moment.</h2>
          <p>The site is being updated and will be back within a minute. This page reloads on its own.</p>
        </div>
      </div>

      <div class="wait" aria-hidden="true"></div>
    </main>

    <p class="command" aria-hidden="true">$ php artisan deploy:update</p>
  </body>
</html>
