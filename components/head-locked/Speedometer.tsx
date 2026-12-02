/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import { pu, u } from "@/lib/format";

/**
 * 하단 중앙 속도계 (Figma "Speedometer" 1:2188 + "Speed Display" 1:2231). 계기판이라 항상 100%.
 * DesignFrame 안에 배치하며, Figma의 위치(프레임 기준 %)를 그대로 쓴다.
 *
 * 동적 표현:
 *  - 굵은 바깥 호(speedo-0, speedo-1)는 현재 속도까지만 밝게(conic mask), 나머지는 20%
 *  - 눈금(5km/h 간격)은 현재 속도 이하 100%, 초과 35% (Figma: 80km/h 기준 상태)
 *  - 삼각형 바늘은 호를 따라 이동
 */

const MAX_KMH = 120;
// 호의 중심(프레임 좌표)과 0 / 120km/h 각도 (위쪽 기준 시계방향)
const ARC_CX = 50; // %
const ARC_CY = 109.73; // %
const ARC_START = -51.6;
const ARC_SWEEP = 103.2;
const angleOf = (kmh: number) => ARC_START + (ARC_SWEEP * Math.min(Math.max(kmh, 0), MAX_KMH)) / MAX_KMH;

// [top, right, bottom, left] (%), 안쪽 inset, 눈금이 나타내는 속도
const TICKS: { box: [number, number, number, number]; inset: string; kmh: number }[] = [
  { box: [89.44, 64.22, 9.44, 35], inset: "-9.76% -6.25%" },
  { box: [87.52, 63.8, 11.93, 35.84], inset: "-9.66% -7.06%" },
  { box: [85.62, 62.83, 13.8, 36.84], inset: "-8.42%" },
  { box: [83.85, 61.79, 15.51, 37.91], inset: "-7.06% -9.66%" },
  { box: [82.25, 60.33, 16.25, 39.06], inset: "-5.42% -10.39%" },
  { box: [80.81, 59.48, 18.48, 40.27], inset: "-5.07% -13.62%" },
  { box: [79.54, 58.24, 19.72, 41.54], inset: "-4.28% -16.28%" },
  { box: [78.45, 56.95, 20.78, 42.87], inset: "-3.43% -20.41%" },
  { box: [77.56, 55.44, 20.68, 44.24], inset: "-2.45% -23%" },
  { box: [76.85, 54.25, 22.34, 45.65], inset: "-2.02% -34.72%" },
  { box: [76.34, 52.85, 22.83, 47.08], inset: "-1.31% -52.92%" },
  { box: [76.04, 51.44, 23.13, 48.53], inset: "-0.65% -106.82%" },
  { box: [75.94, 50.02, 22.21, 49.98], inset: `0 ${u(-0.73)}` },
  { box: [76.04, 48.56, 23.13, 51.41], inset: "-0.65% -106.82%" },
  { box: [76.34, 47.11, 22.83, 52.82], inset: "-1.31% -52.92%" },
  { box: [76.85, 45.68, 22.34, 54.21], inset: "-2.02% -34.72%" },
  { box: [77.56, 44.27, 20.68, 55.41], inset: "-2.45% -23%" },
  { box: [78.45, 42.9, 20.78, 56.92], inset: "-3.43% -20.41%" },
  { box: [79.54, 41.57, 19.72, 58.21], inset: "-4.28% -16.28%" },
  { box: [80.81, 40.3, 18.48, 59.45], inset: "-5.07% -13.62%" },
  { box: [82.25, 39.09, 16.25, 60.3], inset: "-5.42% -10.39%" },
  { box: [83.85, 37.94, 15.51, 61.76], inset: "-7.06% -9.66%" },
  { box: [85.65, 36.86, 13.77, 62.81], inset: "-8.42%" },
  { box: [87.52, 35.88, 11.93, 63.77], inset: "-9.66% -7.06%" },
  { box: [89.44, 35.03, 9.49, 64.22], inset: "-10.22% -6.43%" },
].map((t, i) => ({ ...t, box: t.box as [number, number, number, number], kmh: i * 5 }));

const LABELS: { kmh: number; left: string; top: string }[] = [
  { kmh: 0, left: pu(20, 152.92), top: pu(100, -50.96) },
  { kmh: 20, left: pu(20, 189.71), top: pu(100, -83.79) },
  { kmh: 40, left: pu(40, 44.18), top: pu(80, -1.47) },
  { kmh: 60, left: pu(40, 94.16), top: pu(80, -7.84) },
  { kmh: 80, left: pu(40, 142.67), top: pu(80, -1.47) },
  { kmh: 100, left: pu(60, -0.86), top: pu(100, -83.79) },
  { kmh: 120, left: pu(60, 31.48), top: pu(100, -50.96) },
];

// 삼각형 바늘: Figma에서 80km/h 위치(중심 531.5, 389.3 / 프레임 940.8×529.2), 회전 -161.72°
const NEEDLE_R_X = 200.9 / 940.8; // 프레임 너비 대비
const NEEDLE_R_Y = 200.9 / 529.2;
const NEEDLE_BASE_ANGLE = 17.7;

const boxStyle = ([t, r, b, l]: [number, number, number, number]): CSSProperties => ({
  top: `${t}%`,
  right: `${r}%`,
  bottom: `${b}%`,
  left: `${l}%`,
});

export default function Speedometer({ speed }: { speed: number }) {
  const angle = angleOf(speed);
  const arcMask = `conic-gradient(from ${ARC_START}deg at ${ARC_CX}% ${ARC_CY}%, #000 0deg, #000 ${
    angle - ARC_START
  }deg, transparent ${angle - ARC_START + 0.5}deg)`;
  const rad = (angle * Math.PI) / 180;
  const needleX = ARC_CX + Math.sin(rad) * NEEDLE_R_X * 100;
  const needleY = ARC_CY - Math.cos(rad) * NEEDLE_R_Y * 100;

  return (
    <div className="absolute inset-0">
      {/* 바깥 호: 흐린 바탕 + 현재 속도까지 밝게 */}
      <Arcs opacity={0.2} />
      <div className="absolute inset-0" style={{ maskImage: arcMask, WebkitMaskImage: arcMask }}>
        <Arcs opacity={1} />
      </div>

      {TICKS.map((t, i) => (
        <div key={i} className="absolute" style={{ ...boxStyle(t.box), opacity: speed >= t.kmh ? 1 : 0.35 }}>
          <div className="absolute" style={{ inset: t.inset }}>
            <img alt="" src={`/figma/hud/speedo-${i + 2}.svg`} className="block size-full max-w-none" />
          </div>
        </div>
      ))}

      {LABELS.map((l) => (
        <p
          key={l.kmh}
          className="absolute -translate-x-1/2 whitespace-nowrap text-center font-label leading-[1.2] text-hud-white"
          style={{ left: l.left, top: l.top, fontSize: u(7.84), opacity: speed >= l.kmh || l.kmh <= 80 ? 1 : 0.35 }}
        >
          {l.kmh}
        </p>
      ))}

      {/* 삼각형 바늘 */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{
          left: `${needleX}%`,
          top: `${needleY}%`,
          width: u(15.316),
          height: u(16.251),
          transform: `translate(-50%, -50%) rotate(${-161.72 + (angle - NEEDLE_BASE_ANGLE)}deg)`,
        }}
      >
        <img alt="" src="/figma/hud/triangle.svg" className="block size-full" />
      </div>

      {/* 속도 숫자 */}
      <div
        className="absolute flex flex-col items-center text-center leading-[1.2] text-hud-white"
        style={{
          left: pu(40, 55.86),
          top: pu(80, -0.49),
          width: u(75.95),
          filter: `drop-shadow(0 ${u(1.96)} ${u(0.98)} rgba(0,0,0,0.25))`,
        }}
      >
        <p className="w-full font-chakra font-bold tabular-nums" style={{ fontSize: u(58.8), marginBottom: u(-9.8) }}>
          {Math.round(speed)}
        </p>
        <p className="w-full font-chakra" style={{ fontSize: u(11.76) }}>
          km/h
        </p>
      </div>
    </div>
  );
}

function Arcs({ opacity }: { opacity: number }) {
  return (
    <>
      <div className="absolute" style={{ ...boxStyle([74.27, 43.98, 11.42, 34.18]), opacity }}>
        <div className="absolute" style={{ inset: "-7.11% -0.81% -4.18% -2.12%" }}>
          <img alt="" src="/figma/hud/speedo-0.svg" className="block size-full max-w-none" />
        </div>
      </div>
      <div className="absolute" style={{ ...boxStyle([75.97, 34.21, 11.42, 56.02]), opacity }}>
        <div className="absolute" style={{ inset: "-7.68% -4.75% -4.75% -1.81%" }}>
          <img alt="" src="/figma/hud/speedo-1.svg" className="block size-full max-w-none" />
        </div>
      </div>
    </>
  );
}
