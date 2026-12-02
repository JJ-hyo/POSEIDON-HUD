import type { CSSProperties, ReactNode } from "react";
import type { HudElementId } from "@/types/race";

/**
 * head-locked 위젯 공통 래퍼: 위치 + 투명도 규칙 (Figma 슬라이드 24)
 * - alwaysFull: 계기판, 체크포인트, AR Guide, Next Turn → 항상 100%
 * - 그 외: 기본 60%, 강조(시선 감지 대체: 자동 이벤트 또는 탭 3초) 시 100%
 */
export default function HudWidget({
  id,
  style,
  className = "",
  alwaysFull = false,
  emphasized = false,
  onTap,
  children,
}: {
  id?: HudElementId;
  style?: CSSProperties;
  className?: string;
  alwaysFull?: boolean;
  emphasized?: boolean;
  onTap?: (id: HudElementId) => void;
  children: ReactNode;
}) {
  const full = alwaysFull || emphasized;
  const tappable = Boolean(id && onTap);
  return (
    <div
      className={`absolute transition-opacity duration-300 ${full ? "opacity-100" : "opacity-60"} ${
        tappable ? "pointer-events-auto" : ""
      } ${className}`}
      style={style}
      onPointerDown={tappable ? () => onTap!(id!) : undefined}
    >
      {children}
    </div>
  );
}
