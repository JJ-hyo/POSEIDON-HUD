"use client";

import { useState } from "react";
import { course, raceConfig } from "@/lib/data";
import { formatRaceTime, u } from "@/lib/format";
import { race } from "@/lib/race/raceStore";
import { NEON_GLOW } from "../head-locked/HudText";

/**
 * 결과 화면. Figma 시안이 없어 HUD 톤으로 구성.
 * TODO: 코스 맵(MAP 참고 1:6964) 위에 체크포인트별 통과 시간 표시
 */
export default function ResultScreen({ onRestart }: { onRestart: () => void }) {
  const [result] = useState(() => {
    const frame = race.hudFrame(0);
    return {
      time: race.finishTime,
      rank: frame.leaderboard.findIndex((e) => e.isPlayer) + 1,
    };
  });
  const isBest = result.time < raceConfig.bestTime;

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 text-hud-white" style={{ gap: u(24) }}>
      <div className="font-label tracking-[0.4em] text-hud-label" style={{ fontSize: u(9) }}>
        {course.name} · FINISH
      </div>
      <div className="flex text-center" style={{ gap: u(48) }}>
        <Stat label="POSITION" value={String(result.rank)} />
        <Stat label="LAP TIME" value={formatRaceTime(result.time)} />
        <Stat label={isBest ? "NEW BEST" : "BEST TIME"} value={formatRaceTime(isBest ? result.time : raceConfig.bestTime)} />
      </div>
      <button
        type="button"
        onClick={onRestart}
        className="pointer-events-auto rounded-full border-2 border-hud-neon font-chakra font-bold tracking-[0.3em] text-hud-neon active:bg-hud-neon active:text-black"
        style={{ fontSize: u(12), paddingInline: u(32), paddingBlock: u(8) }}
      >
        다시 시작
      </button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-label text-hud-label" style={{ fontSize: u(7) }}>
        {label}
      </div>
      <div className="font-chakra font-bold tabular-nums" style={{ fontSize: u(30), textShadow: NEON_GLOW }}>
        {value}
      </div>
    </div>
  );
}
