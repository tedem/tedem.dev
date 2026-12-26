{{-- Plain text, so nothing is escaped: Escaping would turn an apostrophe into "&#039;". --}}
@if ($language === 'tr')
Merhaba,

tedem.dev'de {!! $project !!} yayına çıkınca haber almak için bu adres bırakıldı. Bunu istiyorsan şu bağlantıyı aç ve onayla:

{!! $url !!}

Bağlantı {!! $days !!} gün geçerli. Bunu sen istemediysen bir şey yapmana gerek yok: Adresin kaydedilmedi.

Medet
@else
Hi,

This address was left on tedem.dev to hear when {!! $project !!} is out. If you want that, open this link and confirm it:

{!! $url !!}

It works for {!! $days !!} days. If you didn't ask for this, there's nothing to do: Your address wasn't saved.

Medet
@endif
