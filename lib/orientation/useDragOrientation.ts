"use client";

import { useEffect, type RefObject } from "react";
import { viewStore } from "./viewStore";

/** 드래그 1px 당 회전 각도(degree) */
const DEG_PER_PX = 0.15;

/**
 * 센서를 쓸 수 없을 때의 대체 입력. 터치/마우스 드래그로 viewStore를 갱신한다.
 * 손가락을 오른쪽으로 끌면 시야가 왼쪽으로 돈다(콘텐츠를 잡아 끄는 느낌).
 */
export function useDragOrientation(
  targetRef: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useEffect(() => {
    const el = targetRef.current;
    if (!enabled || !el) return;

    let activeId: number | null = null;
    let lastX = 0;
    let lastY = 0;

    const down = (e: PointerEvent) => {
      if (activeId !== null || !e.isPrimary) return;
      // 버튼·입력 위에서는 드래그를 시작하지 않는다 (포인터 캡처가 클릭을 가로채지 않도록)
      if ((e.target as Element | null)?.closest?.("button, input, a, [data-no-drag]")) return;
      activeId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== activeId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      viewStore.addDragDelta(-dx * DEG_PER_PX, dy * DEG_PER_PX);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId === activeId) activeId = null;
    };

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [targetRef, enabled]);
}
