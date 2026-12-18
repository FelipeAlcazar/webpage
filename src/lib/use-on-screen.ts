import { RefObject, useEffect, useState } from 'react';

/**
 * Si el elemento esta en pantalla (o a menos de `rootMargin`). Sirve para parar
 * lo que consume sin verse. Sin IntersectionObserver se da siempre por visible.
 */
export const useOnScreen = (ref: RefObject<Element>, rootMargin = '0px'): boolean => {
  const [onScreen, setOnScreen] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { rootMargin }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return onScreen;
};
