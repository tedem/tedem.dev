{{-- Plain text, so nothing is escaped: Escaping would turn an apostrophe into "&#039;". --}}
@if ($kind === 'comment')
A new comment on {!! config('app.name') !!} is waiting for your approval.
@else
A new question on {!! config('app.name') !!} is waiting for your answer.
@endif

{!! $url !!}
@if ($last)

This was the last of {!! $limit !!} such emails within 24 hours. More may arrive without one until then: The admin area shows them all.
@endif
