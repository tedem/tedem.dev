/** Whether the keyboard has a ⌘ key. Only in the browser. */
export const isApple = () => /mac|iphone|ipad/i.test(navigator.platform);
