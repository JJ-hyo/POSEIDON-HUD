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
          <TurnIcon />
          <span className="animate-[cb-tap-blink_1.6s_ease-in-out_infinite]">몸을 돌려 방향 전환</span>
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

/** 몸을 돌리기: 위에서 본 사람(머리·어깨·바라보는 방향)이 좌우로 돌고, 위쪽에 양방향 회전 화살표 */
function TurnIcon() {
  return (
    <svg viewBox="0 0 32 32" style={{ width: s(32), height: s(32) }} fill="none" aria-hidden>
      <path d="M4.74 9.5A13 13 0 0 1 27.26 9.5" stroke="#47e4fa" strokeWidth="2" strokeLinecap="round" />
      <path d="M4.2 6.2l.54 3.3 3.2-.9" stroke="#47e4fa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27.8 6.2l-.54 3.3-3.2-.9" stroke="#47e4fa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {/* 사람이 좌우로 몸을 돌린다 (글자 깜빡임과 같은 1.6초 주기) */}
      <g className="animate-[cb-turn_1.6s_ease-in-out_infinite]" style={{ transformBox: "view-box", transformOrigin: "16px 21px" }}>
        <ellipse cx="16" cy="21.5" rx="8" ry="3.4" stroke="#47e4fa" strokeWidth="2" />
        <circle cx="16" cy="21" r="3" fill="#47e4fa" />
        <path d="M16 13.2l-2 3.2h4z" fill="#47e4fa" />
      </g>
    </svg>
  );
}
