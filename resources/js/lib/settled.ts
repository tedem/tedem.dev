/**
 * Runs `callback` once a page that has just been shown is where it belongs in the window.
 * Inertia puts the new page in place while the window still stands where the last one was
 * scrolled to, then takes it to the top, or, on Back and Forward, to where the reader left it
 * a frame later. Returns what calls it off.
 */
export function whenSettled(callback: () => void) {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(callback);
  });

  return () => cancelAnimationFrame(frame);
}
