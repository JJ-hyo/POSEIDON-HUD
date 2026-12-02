import type { ReactNode } from "react";
import { DESIGN_H, DESIGN_W, u } from "@/lib/format";

/**
 * Figma HUD 프레임(940.8 × 529.2)과 같은 비율의 상자를 화면 중앙에 둔다.
 * 안쪽 요소는 Figma의 위치(%, px)를 그대로 쓰고, px은 u()로 변환한다.
 */
export default function DesignFrame({ children }: { children: ReactNode }) {
  return (
    <div
      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      style={{ width: u(DESIGN_W), height: u(DESIGN_H) }}
    >
      {children}
    </div>
  );
}
