import { useEffect, useRef, useState } from 'react';
/** The real width of an element, so chart text keeps its size on every screen. */
export function useWidth<T extends Element>(first: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(first);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(Math.max(240, Math.round(e.contentRect.width))));
    if (ref.current) watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  return [ref, width] as const;
}
