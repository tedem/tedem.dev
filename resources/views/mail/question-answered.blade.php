{{-- Plain text, so nothing is escaped: Escaping would turn an apostrophe into "&#039;". --}}
@if ($language === 'tr')
Merhaba,

tedem.dev'de sorduğun soruya cevap verdim.

Sorun:
{!! $question !!}

Cevabım:
{!! $answer !!}

@if ($url)
Sitede: {!! $url !!}
@else
Bu soru ve cevap sitede yayımlanmadı.
@endif

Bu, bu soru için gönderilen tek e-posta; adresin sorudan silindi. Soruyu sen sormadıysan bu iletiyi dikkate alma.

Medet
@else
Hi,

I answered the question you asked on tedem.dev.

Your question:
{!! $question !!}

My answer:
{!! $answer !!}

@if ($url)
On the site: {!! $url !!}
@else
This question and its answer aren't published on the site.
@endif

This is the only email sent for this question; your address has been removed from it. If you didn't ask it, you can ignore this message.

Medet
@endif
