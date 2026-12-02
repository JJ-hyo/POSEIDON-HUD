"use client";

import { useEffect, useState, type CSSProperties } from "react";

/**
 * 3·2·1 카운트다운 (Figma "05 · Start countdown" 14:1542 / 21:3331 / 21:3334).
 * HUD 체험 화면 위에 겹쳐(오버레이) 보인다. 1920×1080 프레임 기준 수치.
 */
const ROOT = { "--c": "min(100vw / 1920, 100dvh / 1080)" } as CSSProperties;
const c = (px: number) => `calc(var(--c) * ${px})`;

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
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center font-chakra font-semibold leading-[1.2] text-hud-white animate-[ui-fade-in_0.25s_ease-out]"
        style={{ fontSize: c(300), textShadow: `0 0 ${c(8.701)} #47e4fa` }}
      >
        {count > 0 ? count : ""}
      </p>
    </div>
  );
}
