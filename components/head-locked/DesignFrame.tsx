import type { ReactNode } from "react";
import { DESIGN_H, DESIGN_W, u } from "@/lib/format";

/** 프레임을 화면 어디에 붙일지. 화면이 16:9보다 세로로 길면(iPad 4:3 등) 위/아래 묶음이 화면 끝까지 벌어진다 */
export type FrameAnchor = "top" | "center" | "bottom";

const ANCHOR_CLASS: Record<FrameAnchor, string> = {
  top: "top-0",
  center: "top-1/2 -translate-y-1/2",
  bottom: "bottom-0",
};

/**
 * Figma HUD 프레임(940.8 × 529.2)과 같은 비율의 상자. 가로는 화면 중앙에 맞춘다.
 * 안쪽 요소는 Figma의 위치(%, px)를 그대로 쓰고, px은 u()로 변환한다.
 * 비율이 고정이라 속도계처럼 %로 그린 요소도 찌그러지지 않는다.
 */
export default function DesignFrame({ children, anchor = "center" }: { children: ReactNode; anchor?: FrameAnchor }) {
  return (
    <div
      className={`pointer-events-none absolute left-1/2 -translate-x-1/2 ${ANCHOR_CLASS[anchor]}`}
      style={{ width: u(DESIGN_W), height: u(DESIGN_H) }}
    >
      {children}
    </div>
  );
}
