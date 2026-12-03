/* eslint-disable @next/next/no-img-element */
import { formatGap, pu, u } from "@/lib/format";
import type { HudElementId, LeaderboardEntry } from "@/types/race";
import HudWidget from "./HudWidget";
import { MetricLabel, MetricValue } from "./HudText";

const ORDINAL = ["st", "nd", "rd", "th", "th"];

/** 우하단 POSITION + 순위표 (Figma "Leaderboard" 1:2258, 하이라이트 1:2234) */
export default function Leaderboard({
  entries,
  emphasized,
  onTap,
}: {
  entries: LeaderboardEntry[];
  emphasized: boolean;
  onTap: (id: HudElementId) => void;
}) {
  const rank = entries.findIndex((e) => e.isPlayer) + 1;
  return (
    <HudWidget
      id="position"
      emphasized={emphasized}
      onTap={onTap}
      className="flex flex-col items-start"
      style={{ left: pu(80, 23.52), top: pu(80, -53.41), gap: u(6.37) }}
    >
      <div style={{ width: u(49), filter: `drop-shadow(0 ${u(1.96)} ${u(0.98)} rgba(0,0,0,0.25))` }}>
        <MetricLabel text="POSITION" />
        <MetricValue value={String(rank)} unit={ORDINAL[rank - 1]} size={23.52} gap={1.96} unitPad={3.92} />
      </div>
      <div className="flex flex-col font-chakra leading-[1.2]" style={{ width: u(117.6), gap: u(2.94) }}>
        {entries.map((e, i) => (
          <div key={e.name} className="relative flex items-center justify-between">
            {e.isPlayer && (
              <>
                <img
                  alt=""
                  src="/figma/hud/leaderboard-highlight.svg"
                  className="absolute top-1/2 max-w-none -translate-y-1/2"
                  style={{ left: u(-7.84), width: u(134.015), height: u(13.72) }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 rotate-180 -scale-y-100 bg-black"
                  style={{
                    left: u(-7.84),
                    width: u(2.94),
                    height: u(13.72),
                    maskImage: 'url("/figma/hud/leaderboard-mask.svg")',
                    maskPosition: `${u(-0.001)} ${u(-81.729)}`,
                    maskSize: `${u(2.94)} ${u(99.862)}`,
                    maskRepeat: "no-repeat",
                  }}
                />
              </>
            )}
            <div
              className={`relative flex items-center ${e.isPlayer ? "font-bold text-black" : "text-hud-white"}`}
              style={{ gap: u(9.8) }}
            >
              <p style={{ fontSize: u(9.8), width: u(9.8) }}>{i + 1}</p>
              {/* 상대 이름은 실제 체험 기록의 닉네임(최대 12자)이라 길면 말줄임 */}
              <p className="truncate whitespace-nowrap" style={{ fontSize: u(7.84), maxWidth: u(64) }}>
                {e.isPlayer ? "YOU" : e.name}
              </p>
            </div>
            {!e.isPlayer && (
              <p className="relative whitespace-nowrap text-right text-hud-white tabular-nums" style={{ fontSize: u(7.84) }}>
                {formatGap(e.gap)}
              </p>
            )}
          </div>
        ))}
      </div>
    </HudWidget>
  );
}
