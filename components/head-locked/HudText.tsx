import { u } from "@/lib/format";

/**
 * Figma HUD 공통 텍스트 스타일 (Metric Label / DepthText 컴포넌트)
 *  - 라벨: Roboto Condensed 5.88px, rgba(255,255,255,0.6), 그림자 0 1.96 1.96 rgba(0,0,0,.25)
 *  - 값: Chakra Petch Bold, #F8F8F8, 네온 글로우 0 0 3.92px #CFFF55
 *  - 단위: Chakra Petch Regular 9.8px
 */

const LABEL_SHADOW = `0 ${u(1.96)} ${u(1.96)} rgba(0,0,0,0.25)`;
export const NEON_GLOW = `0 0 ${u(3.92)} #cfff55`;

export function MetricLabel({ text, dot }: { text: string; dot?: "cyan" }) {
  return (
    <div className="flex items-center" style={{ gap: u(1.96) }}>
      <p
        className="whitespace-nowrap font-label leading-[1.2] text-hud-label"
        style={{ fontSize: u(5.88), textShadow: LABEL_SHADOW }}
      >
        {text}
      </p>
      <div className="shrink-0" style={{ width: u(3.92), height: u(3.92) }}>
        {dot === "cyan" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="" src="/figma/hud/dot-cyan.svg" className="block size-full" />
        )}
      </div>
    </div>
  );
}

export function MetricValue({
  value,
  unit,
  size = 17.64,
  unitSize = 9.8,
  unitPad = 1.47,
  glow = true,
  gap = 0.98,
}: {
  value: string;
  unit?: string;
  size?: number;
  unitSize?: number;
  unitPad?: number;
  glow?: boolean;
  gap?: number;
}) {
  return (
    <div className="flex items-end" style={{ gap: u(gap) }}>
      <p
        className="whitespace-nowrap font-chakra font-bold leading-[1.2] text-hud-white tabular-nums"
        style={{ fontSize: u(size), textShadow: glow ? NEON_GLOW : undefined }}
      >
        {value}
      </p>
      {unit && (
        <div className="flex flex-col items-center justify-center" style={{ paddingBlock: u(unitPad) }}>
          <p className="font-chakra leading-[1.2] text-hud-white" style={{ fontSize: u(unitSize) }}>
            {unit}
          </p>
        </div>
      )}
    </div>
  );
}
