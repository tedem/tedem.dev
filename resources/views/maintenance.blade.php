{{--
  Shown while deploy:update runs (`php artisan down --render=maintenance`). Laravel renders
  it once when the site goes down and serves the stored HTML.

  The browser loads the page again by the Refresh header Laravel sends with it, from the
  --refresh of App\Console\Commands\DeployUpdateCommand.
--}}
<x-static-page command="php artisan deploy:update">
  <x-slot:turkish>
    <h1>Birazdan buradayım.</h1>
    <p>Site güncelleniyor; bir dakika içinde geri döner. Sayfa kendini yenileyecek.</p>
  </x-slot>
  <x-slot:english>
    <h2>Back in a moment.</h2>
    <p>The site is being updated and will be back within a minute. This page reloads on its own.</p>
  </x-slot>
</x-static-page>
