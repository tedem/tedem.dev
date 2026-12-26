{{-- Plain text, so nothing is escaped: Escaping would turn an apostrophe into "&#039;". --}}
{!! $senderName !!} <{!! $senderEmail !!}> wrote through the contact form.

Topic: {!! $topic !!}
Language: {!! $language !!}
@if ($source)
Source: {!! $source !!}
@endif

{!! $body !!}
