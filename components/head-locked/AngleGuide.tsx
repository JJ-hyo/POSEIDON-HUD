"use client";
/* eslint-disable @next/next/no-img-element */

import { useRef } from "react";
import { pu, u } from "@/lib/format";
import { viewStore } from "@/lib/orientation/viewStore";
import { useRafLoop } from "@/lib/useRafLoop";

/** 확대 배율: 급격한 기울기/회전 중 (예전 2.2배는 너무 커서 1.5배로) */
const EXPANDED_SCALE = 1.5;

/**
 * Dynamic Angle Guide (Figma "수평계" 1:2122, 동작 예시는 섹션 75:1643).
 * 원과 가운데 가로선(회색)은 화면에 고정되고, 앞의 형광 선만 기기 기울기(roll)의 반대로 돌아
 * 실제 수평을 가리킨다. 60fps가 필요해 DOM을 직접 갱신. 급격한 기울기/회전 중에는 확대된다(Figma 슬라이드 27).
 */
export default function AngleGuide({ expanded }: { expanded: boolean }) {
  const lineRef = useRef<HTMLImageElement>(null);

  useRafLoop(() => {
    if (lineRef.current) lineRef.current.style.transform = `rotate(${-viewStore.current.roll}deg)`;
  });

  return (
    <div
      className="absolute transition-transform duration-500"
      style={{
        left: pu(40, 68.09),
        top: pu(20, 112.21),
        width: u(53.322),
        height: u(42.196),
        transform: `scale(${expanded ? EXPANDED_SCALE : 1})`,
      }}
    >
      <img alt="" src="/figma/hud/horizon-base.svg" className="absolute inset-0 block size-full" />
      {/* 회전 중심 = 원의 중심 (26.508, 21.099) */}
      <img
        ref={lineRef}
        alt=""
        src="/figma/hud/horizon-line.svg"
        className="absolute inset-0 block size-full overflow-visible"
        style={{ transformOrigin: "49.71% 50%" }}
      />
    </div>
  );
}
