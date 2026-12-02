import { u } from "@/lib/format";

/**
 * 시야 밖 world-locked 대상의 방향 인디케이터 (화면 가장자리).
 * WorldLayer가 대상 방향으로 회전시킨다. 화살표는 +X(오른쪽)를 가리키게 그린다.
 */
export default function OffscreenIndicator({ tone }: { tone: "neon" | "white" }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={tone === "neon" ? "text-hud-neon" : "text-hud-white"}
      style={{ width: u(18), height: u(18), filter: `drop-shadow(0 0 ${u(3.92)} rgba(207,255,85,0.6))` }}
      aria-hidden
    >
      <path d="M6 4 L24 14 L6 24 L11 14 Z" fill="currentColor" />
    </svg>
  );
}
