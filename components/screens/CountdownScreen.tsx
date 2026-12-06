"use client";

import { useEffect, useState, type CSSProperties } from "react";

/**
 * 출발 전 안내 + 3·2·1 카운트다운 (Figma "04-0 안내 1·2" 112:2082 / 112:2076, "04-1~3 · Countdown · CB v5" 71:1711~).
 * HUD 체험 화면 위에 겹쳐(오버레이) 보인다. 1366×1024 프레임 기준 수치.
 *
 *   안내 1 (PICKUP_SEC) "iPad를 거치대에서 꺼내, 양손으로 들어주세요."
 *   안내 2-① 1번 문장 100%로 두 번 깜빡임 · 2번 문장 40%
 *   안내 2-② 1번 문장 40% · 2번 문장 100%로 두 번 깜빡임
 *     (안내 2는 시간이 아니라 깜빡임으로 넘어간다: 40% → 밝게 → 어둡게 → 밝게 → 어둡게, 두 번째로 어두워진 순간 다음으로.
 *      깜빡임 모양은 Figma 모션과 같다: 어두워지는 데 1.2초, 밝아지는 데 0.8초. 문장당 3.5초)
 *   3 · 2 · 1 → onDone (출발)
 *
 * 안내 단계(안내 1, 2-①, 2-②)는 화면을 터치해도 바로 다음 단계로 넘어간다(자동 진행은 그대로).
 * 3·2·1 중의 터치는 무시한다.
 *
 * 거치대에 둔 iPad를 들고 체험해야 한다는 걸 출발 전에 먼저 알려 준다(현장 피드백).
 * 안내 1은 Figma 모션대로 깜빡인다(2초, 투명도 1 → 0.2 → 1). 안내 2는 같은 리듬이되 어두울 때 대기 문장과 같은 40%.
 */
const ROOT = { "--s": "min(100vw / 1366, 100dvh / 1024)" } as CSSProperties;
const s = (px: number) => `calc(var(--s) * ${px})`;

const PICKUP_SEC = 5;
const COUNT_FROM = 3;

type Step = { kind: "pickup" } | { kind: "rules"; active: 0 | 1 } | { kind: "count"; n: number };

/** 단계 순서와 각 단계 시간(초). null이면 시간 대신 깜빡임이 끝날 때 넘어간다 */
const STEPS: { step: Step; sec: number | null }[] = [
  { step: { kind: "pickup" }, sec: PICKUP_SEC },
  { step: { kind: "rules", active: 0 }, sec: null },
  { step: { kind: "rules", active: 1 }, sec: null },
  ...Array.from({ length: COUNT_FROM }, (_, i) => ({ step: { kind: "count", n: COUNT_FROM - i } as Step, sec: 1 })),
];

const RULES = ["1. 눌러서 전진, 손을 떼서 정지", "2. 몸을 돌려 방향 전환"];

/** Figma 안내 글자: Chakra Petch Medium 24, #E8E8E8, 자간 1.44, 흰 글로우. 한글은 Pretendard로 */
const GUIDE_TEXT: CSSProperties = {
  fontFamily: "var(--nf-chakra), 'Pretendard Variable', Pretendard, ui-sans-serif, sans-serif",
  fontWeight: 500,
  fontSize: s(24),
  letterSpacing: s(1.44),
  color: "#e8e8e8",
  textShadow: `0 0 ${s(8.701)} #edefec`,
};

export default function CountdownScreen({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);

  // from 단계에서만 다음으로. 터치·타이머·깜빡임 끝이 겹치거나 양손 엄지로 동시에 눌러도 한 단계만 넘어간다
  const advanceFrom = (from: number) => setIndex((i) => (i === from ? i + 1 : i));

  useEffect(() => {
    if (index >= STEPS.length) {
      onDone();
      return;
    }
    const sec = STEPS[index].sec;
    if (sec === null) return;
    const id = window.setTimeout(() => setIndex((i) => (i === index ? i + 1 : i)), sec * 1000);
    return () => window.clearTimeout(id);
  }, [index, onDone]);

  const step = STEPS[Math.min(index, STEPS.length - 1)].step;
  // 안내 단계에서만 터치를 받는다 (3·2·1 중에는 아래 HUD 쪽으로 그대로 통과)
  const tappable = index < STEPS.length && step.kind !== "count";

  return (
    <div
      className={`absolute inset-0 z-20 ${tappable ? "pointer-events-auto" : "pointer-events-none"}`}
      style={ROOT}
      onPointerDown={tappable ? () => advanceFrom(index) : undefined}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(180deg, rgba(18,20,23,0.18) 0%, rgba(18,20,23,0.9) 18.269%, rgba(18,20,23,0.9) 81.731%, rgba(18,20,23,0.18) 100%)",
        }}
      />

      {step.kind === "pickup" && (
        <p
          key="pickup"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center animate-[ui-fade-in_0.3s_ease-out]"
          style={GUIDE_TEXT}
        >
          <span className="block cb-guide-blink">iPad를 거치대에서 꺼내, 양손으로 들어주세요.</span>
        </p>
      )}

      {step.kind === "rules" && (
        // 두 문장은 Figma처럼 가운데에서 위(-28.5)·아래(+29.5)에 둔다. 지금 차례인 문장만 밝아져 두 번 깜빡이고
        // 두 번째로 어두워지면 다음으로 넘어간다. 차례가 아닌 문장은 40%
        <div key="rules" className="absolute inset-0 animate-[ui-fade-in_0.3s_ease-out]">
          {RULES.map((text, i) => (
            <p
              key={text}
              className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center"
              style={{ ...GUIDE_TEXT, top: `calc(50% + ${s(i === 0 ? -28.5 : 29.5)})` }}
            >
              {/* 깜빡임 키프레임(3.5초)은 app/globals.css의 cb-rule-blink */}
              <span
                className={`block transition-opacity duration-300 ${step.active === i ? "animate-[cb-rule-blink_3.5s_ease-in-out_forwards]" : ""}`}
                style={step.active === i ? undefined : { opacity: 0.4 }}
                onAnimationEnd={step.active === i ? () => advanceFrom(index) : undefined}
              >
                {text}
              </span>
            </p>
          ))}
        </div>
      )}

      {step.kind === "count" && (
        <p
          key={step.n}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center font-chakra font-semibold leading-none text-hud-white animate-[ui-fade-in_0.25s_ease-out]"
          style={{ fontSize: s(184), textShadow: `0 0 ${s(8.701)} #edefec` }}
        >
          {step.n}
        </p>
      )}
    </div>
  );
}
