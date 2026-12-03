"use client";

import { useEffect, useState, type CSSProperties } from "react";

/**
 * 3·2·1 카운트다운 (Figma "04-1~3 · Countdown · CB v5" 71:1711 / 71:1714 / 71:1717).
 * HUD 체험 화면 위에 겹쳐(오버레이) 보인다. 1366×1024 프레임 기준 수치.
 */
const ROOT = { "--s": "min(100vw / 1366, 100dvh / 1024)" } as CSSProperties;
const s = (px: number) => `calc(var(--s) * ${px})`;

export default function CountdownScreen({ onDone }: { onDone: () => void }) {
  const [count, setCount] = useState(3);

  useEffect(() => {
    if (count === 0) {
      onDone();
      return;
    }
    const id = window.setTimeout(() => setCount((n) => n - 1), 1000);
    return () => window.clearTimeout(id);
  }, [count, onDone]);

  return (
    <div className="pointer-events-none absolute inset-0 z-20" style={ROOT}>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(180deg, rgba(18,20,23,0.18) 0%, rgba(18,20,23,0.9) 18.269%, rgba(18,20,23,0.9) 81.731%, rgba(18,20,23,0.18) 100%)",
        }}
      />
      <p
        key={count}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center font-chakra font-semibold leading-none text-hud-white animate-[ui-fade-in_0.25s_ease-out]"
        style={{ fontSize: s(184), textShadow: `0 0 ${s(8.701)} #edefec` }}
      >
        {count > 0 ? count : ""}
      </p>
      {/* 조작 안내: 숫자만 바뀌고 안내는 3·2·1 내내 고정 */}
      <div
        className="absolute left-1/2 flex -translate-x-1/2 items-center whitespace-nowrap font-kr font-semibold text-hud-white"
        style={{ top: `calc(50% + ${s(180)})`, gap: s(28), fontSize: s(26) }}
      >
        <span className="flex items-center" style={{ gap: s(12) }}>
          <PressIcon />
          <span className="animate-[cb-tap-blink_1.6s_ease-in-out_infinite]">눌러서 전진</span>
        </span>
        <span className="opacity-40">·</span>
        <span className="flex items-center" style={{ gap: s(12) }}>
          <TiltIcon />
          <span className="animate-[cb-tap-blink_1.6s_ease-in-out_infinite]">기울여 방향 전환</span>
        </span>
      </div>
    </div>
  );
}

/** 손가락으로 누르기: 점 + 퍼지는 고리 */
function PressIcon() {
  return (
    <svg viewBox="0 0 32 32" style={{ width: s(32), height: s(32) }} fill="none" aria-hidden>
      <circle cx="16" cy="16" r="5" fill="#47e4fa" />
      {/* 누를 때 퍼지는 고리: 글자 깜빡임(1.6초)과 같은 주기로, 글자가 가장 밝을 때 퍼지기 시작 */}
      {[0, 0.25].map((delay) => (
        <circle
          key={delay}
          cx="16"
          cy="16"
          r="13"
          stroke="#47e4fa"
          strokeWidth="2"
          className="animate-[cb-press-ring_1.6s_ease-out_infinite]"
          style={{ transformBox: "fill-box", transformOrigin: "center", animationDelay: `${delay}s` }}
        />
      ))}
    </svg>
  );
}

/** 패드 기울이기: 기울어진 패드 + 회전 화살표 */
function TiltIcon() {
  return (
    <svg viewBox="0 0 32 32" style={{ width: s(32), height: s(32) }} fill="none" aria-hidden>
      {/* 패드가 좌우로 기울어진다 */}
      <g className="animate-[cb-tilt_1.6s_ease-in-out_infinite]" style={{ transformBox: "view-box", transformOrigin: "16px 16.5px" }}>
        <rect x="9" y="7" width="14" height="19" rx="2.5" stroke="#47e4fa" strokeWidth="2" />
      </g>
      <path d="M4 12.5a13 13 0 0 1 6-7.5" stroke="#47e4fa" strokeWidth="2" strokeLinecap="round" />
      <path d="M10.6 2.6 10 5.2l2.6.8" stroke="#47e4fa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M28 20a13 13 0 0 1-6 7.5" stroke="#47e4fa" strokeWidth="2" strokeLinecap="round" />
      <path d="M21.4 29.9l.6-2.6-2.6-.8" stroke="#47e4fa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
