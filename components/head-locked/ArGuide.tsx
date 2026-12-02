/* eslint-disable @next/next/no-img-element */
import { pu, u } from "@/lib/format";

/**
 * AR 가이드 라인 (Figma "가이드 라인 백터" 1:2099, 흰색→#CFFF55 레일과 쉐브론).
 * Figma 투명도 규칙상 AR Guide는 항상 100%.
 * 위치·크기는 Figma 그대로 두고, 다음 게이트가 있는 방향(bearing)으로 레일이 휘어 보이도록
 * 가로로 밀고 기울인다. 게이트가 뒤쪽이면 흐리게.
 */
export default function ArGuide({ bearing }: { bearing: number }) {
  const k = Math.max(-1, Math.min(1, bearing / 50));
  const behind = Math.abs(bearing) > 100;
  return (
    <div
      className="absolute transition-[transform,opacity] duration-300 ease-out"
      style={{
        left: u(-15.38),
        top: pu(20, 56.34),
        width: u(941.962),
        height: u(474.19),
        opacity: behind ? 0.35 : 1,
        transform: `translateX(${u(k * 120)}) skewX(${-k * 14}deg) rotate(0.14deg)`,
        transformOrigin: "50% 100%",
      }}
    >
      <img alt="" src="/figma/hud/ar-guide.svg" className="absolute inset-0 block size-full max-w-none" />
    </div>
  );
}
