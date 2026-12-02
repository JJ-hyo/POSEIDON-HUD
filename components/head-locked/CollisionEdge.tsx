import type { CSSProperties } from "react";

/**
 * 충돌/접촉 위험 인디케이터 엣지 (Figma 슬라이드 25).
 * 위험할수록 빨간 엣지가 진해지고 빠르게 깜빡인다. level 0이면 숨김.
 * TODO: 헬멧 알림음(Web Audio) 동시 출력
 */
export default function CollisionEdge({ level }: { level: number }) {
  if (level <= 0.02) return null;
  const period = 0.9 - level * 0.6;
  return (
    <div
      className="absolute inset-0 animate-[hud-blink_var(--blink)_ease-in-out_infinite]"
      style={
        {
          "--blink": `${period}s`,
          boxShadow: `inset 0 0 ${60 + level * 80}px rgba(221, 31, 66, ${0.35 + level * 0.55})`,
        } as CSSProperties
      }
    />
  );
}
