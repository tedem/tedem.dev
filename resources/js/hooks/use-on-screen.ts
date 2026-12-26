import { type RefObject, useEffect, useState } from 'react';

/** Whether any of the element is on screen, for motion that would be drawn for nobody; false until known. */
export function useOnScreen(element: RefObject<Element | null>) {
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    if (!element.current) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(element.current);
    return () => observer.disconnect();
  }, [element]);

  return onScreen;
}
