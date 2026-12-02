import { u } from "@/lib/format";

/**
 * 수면 방향 마커 (world-locked). Figma에 디자인이 없어 HUD 톤(Chakra Petch, #F8F8F8)으로 구성.
 * TODO: 시안이 나오면 교체
 */
export default function SurfaceMarker() {
  return (
    <div className="flex flex-col items-center text-hud-white opacity-80">
      <svg viewBox="0 0 28 20" style={{ width: u(18), height: u(13) }} aria-hidden>
        <path d="M2 18 L14 4 L26 18" fill="none" stroke="currentColor" strokeWidth="2.5" />
      </svg>
      <span className="font-label tracking-[0.2em]" style={{ fontSize: u(5.88) }}>
        SURFACE
      </span>
    </div>
  );
}
