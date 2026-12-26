{{--
  Shown when the site's own error page can't be drawn either, for example while the database is
  down (App\Exceptions\RenderErrorPage).
--}}
<x-static-page>
  <x-slot:turkish>
    <h1>Bir şeyler ters gitti.</h1>
    <p>Benim tarafımda bir şey bozuldu, sayfa açılamadı. Biraz sonra tekrar dener misin?</p>
  </x-slot>
  <x-slot:english>
    <h2>Something went wrong.</h2>
    <p>An error on my side stopped this page from loading. Please try again in a moment.</p>
  </x-slot>
</x-static-page>
