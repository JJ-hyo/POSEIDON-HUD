"use client";
/* eslint-disable @next/next/no-img-element */

import { useRef } from "react";
import { pu, u } from "@/lib/format";
import { viewStore } from "@/lib/orientation/viewStore";
import { useRafLoop } from "@/lib/useRafLoop";

/**
 * Dynamic Angle Guide (Figma "수평계" 1:2122). 화면에 고정(head-locked)된 수평계이며,
 * 기기를 기울이면(roll) 반대로 회전해 수평을 유지한다. 60fps가 필요해 DOM을 직접 갱신.
 * 급격한 기울기/회전 중에는 확대된다(Figma 슬라이드 27).
 */
export default function AngleGuide({ expanded }: { expanded: boolean }) {
  const ref = useRef<HTMLImageElement>(null);

  useRafLoop(() => {
    if (ref.current) ref.current.style.transform = `rotate(${-viewStore.current.roll}deg)`;
  });

  return (
    <div
      className={`absolute transition-transform duration-500 ${expanded ? "scale-[2.2]" : "scale-100"}`}
      style={{ left: pu(40, 68.09), top: pu(20, 112.21), width: u(53.322), height: u(42.196) }}
    >
      <img ref={ref} alt="" src="/figma/hud/horizon.svg" className="block size-full" />
    </div>
  );
}
