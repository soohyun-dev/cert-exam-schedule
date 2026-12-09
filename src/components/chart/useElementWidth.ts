"use client";

import { useEffect, useRef, useState } from "react";

/** 요소의 실제 폭(px). SVG를 늘리지 않고 글자 크기를 유지한 채 다시 그리기 위함 */
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}
