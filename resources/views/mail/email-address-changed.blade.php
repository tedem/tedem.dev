{{-- Plain text, so nothing is escaped: Escaping would turn an apostrophe into "&#039;". --}}
The email address of your account on {!! config('app.name') !!} was changed to {!! $newAddress !!}.

If that was you, there's nothing to do.

If it wasn't, someone else is signed in to your account and knows its password. On the server, put your address back in the database, then ask for a new password at {!! route('password.request') !!}: It signs out every session.
