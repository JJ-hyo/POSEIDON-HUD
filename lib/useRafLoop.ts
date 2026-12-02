"use client";

import { useEffect, useRef } from "react";

/**
 * requestAnimationFrame 루프. callback은 매 프레임 (dt초, now ms)로 호출된다.
 * callback이 바뀌어도 루프를 재시작하지 않도록 ref로 보관한다.
 */
export function useRafLoop(
  callback: (dt: number, now: number) => void,
  enabled = true,
) {
  const cbRef = useRef(callback);
  useEffect(() => {
    cbRef.current = callback;
  });

  useEffect(() => {
    if (!enabled) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1); // 탭 전환 등 큰 공백은 잘라냄
      last = now;
      cbRef.current(dt, now);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [enabled]);
}
