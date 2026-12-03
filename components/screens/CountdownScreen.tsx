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
    </div>
  );
}
