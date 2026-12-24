{{-- Plain text, so nothing is escaped: Escaping would turn an apostrophe into "&#039;". --}}
@if ($language === 'tr')
Merhaba,

tedem.dev’de beklediğin proje çıktı: {!! $project !!} artık yayında.

Buradan bakabilirsin: {!! $url !!}

Bu, bu proje için gönderilen tek e-posta; adresin listeden silindi. Adresini sen bırakmadıysan bu iletiyi dikkate alma.

Medet
@else
Hi,

The project you were waiting for on tedem.dev is here: {!! $project !!} is out.

Have a look: {!! $url !!}

This is the only email sent for this project; your address has been deleted from the list. If you didn’t leave it, you can ignore this message.

Medet
@endif
