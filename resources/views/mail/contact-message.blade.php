{{ $senderName }} <{{ $senderEmail }}> wrote through the contact form.

Topic: {{ $topic }}
Language: {{ $language }}
@if ($source)
Source: {{ $source }}
@endif

{{ $body }}
