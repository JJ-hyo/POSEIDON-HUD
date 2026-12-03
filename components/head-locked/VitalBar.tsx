/* eslint-disable @next/next/no-img-element */
import { pu, u } from "@/lib/format";
import type { HudElementId, HudFrame } from "@/types/race";
import HudWidget from "./HudWidget";

/** 상단 중앙 Vital System (Figma "Vital" 1:2154). DesignFrame 안에 배치 */
export default function VitalBar({
  vital,
  emphasized,
  onTap,
}: {
  vital: HudFrame["vital"];
  emphasized: boolean;
  onTap: (id: HudElementId) => void;
}) {
  const items = [
    { icon: "icon-battery.svg", text: `${Math.round(vital.battery)}%` },
    { icon: "icon-heart.svg", text: `${Math.round(vital.heart)}` },
    { icon: "icon-temp.svg", text: vital.temp.toFixed(1) },
  ];
  return (
    <HudWidget emphasized={emphasized} className="inset-0">
      <div
        className="pointer-events-auto absolute flex -translate-x-1/2 -translate-y-1/2 items-center"
        onPointerDown={() => onTap("vital")}
        style={{
          left: pu(50, 0.74),
          top: u(41.16),
          gap: u(17.64),
          filter: `drop-shadow(0 ${u(1.96)} ${u(0.98)} rgba(0,0,0,0.25))`,
        }}
      >
        {items.map((it) => (
          <div key={it.icon} className="flex items-center" style={{ gap: u(3.92) }}>
            <img alt="" src={`/figma/hud/${it.icon}`} style={{ width: u(11.76), height: u(11.76) }} />
            <p className="whitespace-nowrap font-chakra leading-[1.2] text-hud-white tabular-nums" style={{ fontSize: u(9.8) }}>
              {it.text}
            </p>
          </div>
        ))}
      </div>

      <VitalLines />
    </HudWidget>
  );
}

/*
 * 양옆 장식선 (Figma 1:2166~2169). CSS 회전으로 그리면 iPad Safari에서 사선·오른쪽 선이 사라져서
 * 회전 없이 Figma 좌표를 그대로 옮긴 SVG 다각형으로 그린다. 좌표 원점 = 프레임 가로 중앙(470.4), 단위 = Figma px.
 *   긴 선: x 151.41~102.41, y 35.28, 바깥쪽 끝이 가늘고(0.55) 안쪽 끝이 굵다(1.47)
 *   사선: 위(94.57, 35.28) → 아래(85.75, 50.56), 위가 굵고(0.98) 아래가 가늘다(0.37)
 */
const Y = 35.28;
const half = (n: [number, number], w: number) => [n[0] * w, n[1] * w];
function lineShapes(sign: 1 | -1) {
  const x = (v: number) => sign * v;
  const long = [
    [x(151.41), Y - 0.28],
    [x(102.41), Y - 0.73],
    [x(102.41), Y + 0.73],
    [x(151.41), Y + 0.28],
  ];
  // 사선의 법선 방향(단위 벡터)으로 두께를 준다
  const top: [number, number] = [x(94.57), Y];
  const bottom: [number, number] = [x(85.75), Y + 15.28];
  const dx = bottom[0] - top[0];
  const dy = bottom[1] - top[1];
  const len = Math.hypot(dx, dy);
  const n: [number, number] = [-dy / len, dx / len];
  const [tx, ty] = half(n, 0.49);
  const [bx, by] = half(n, 0.19);
  const slash = [
    [top[0] + tx, top[1] + ty],
    [bottom[0] + bx, bottom[1] + by],
    [bottom[0] - bx, bottom[1] - by],
    [top[0] - tx, top[1] - ty],
  ];
  return [long, slash].map((pts) => pts.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" "));
}
const SHAPES = [...lineShapes(-1), ...lineShapes(1)];

function VitalLines() {
  return (
    <svg
      viewBox="-153 33 306 20"
      className="pointer-events-none absolute block overflow-visible"
      style={{
        left: pu(50, -153),
        top: u(33),
        width: u(306),
        height: u(20),
        filter: `drop-shadow(0 ${u(1.96)} ${u(0.98)} rgba(0,0,0,0.25))`,
      }}
      aria-hidden
    >
      {SHAPES.map((pts) => (
        <polygon key={pts} points={pts} fill="#F8F8F8" />
      ))}
    </svg>
  );
}
