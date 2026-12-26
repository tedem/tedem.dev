/**
 * An address that mail can reach: nothing but ASCII before the @, and a dot in the domain.
 * Close to what the server accepts (App\Rules\ReachableEmail); it has the last word.
 */
export const EMAIL_SHAPE = /^[\x21-\x3f\x41-\x7e]+@[^\s@]+\.(?!\d+$)[\p{L}\p{M}\p{N}-]{2,}$/u;
