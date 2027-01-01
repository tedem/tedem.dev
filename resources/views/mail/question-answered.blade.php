{{--
  Plain text, so nothing is escaped: Escaping would turn an apostrophe into "&#039;". The question
  itself isn't in it: Nobody confirmed that the address is its asker's, and a visitor's text
  must not reach a stranger in the site's name.
--}}
@if ($language === 'tr')
Merhaba,

tedem.dev'de {!! $asked !!} tarihinde sorduğun soruya cevap verdim.

Cevabım:
{!! $answer !!}

@if ($url)
Sorunla birlikte sitede: {!! $url !!}
@else
Bu soru ve cevap sitede yayımlanmadı.
@endif

Bu, bu soru için gönderilen tek e-posta; adresin sorudan silindi. Soruyu sen sormadıysan bu iletiyi dikkate alma.

Medet
@else
Hi,

I answered the question you asked on tedem.dev on {!! $asked !!}.

My answer:
{!! $answer !!}

@if ($url)
On the site, with your question: {!! $url !!}
@else
This question and its answer aren't published on the site.
@endif

This is the only email sent for this question; your address has been removed from it. If you didn't ask it, you can ignore this message.

Medet
@endif
