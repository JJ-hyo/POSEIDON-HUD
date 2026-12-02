"use client";

import { useRef, useState } from "react";
import { viewStore } from "@/lib/orientation/viewStore";
import { race } from "@/lib/race/raceStore";
import { useRafLoop } from "@/lib/useRafLoop";
import type { InputMode } from "@/types/view";

/**
 * 시연자용 디버그 패널. 우상단 모서리를 3번 연속 탭하면 열린다.
 * FPS, 시야/위치 값, 입력 모드 전환, 정면 재보정, 자동 조종.
 */
export default function DebugPanel({
  mode,
  onModeChange,
}: {
  mode: InputMode;
  onModeChange: (m: InputMode) => void;
}) {
  const [open, setOpen] = useState(false);
  const [autopilot, setAutopilot] = useState(false);

  // 자동 조종: 다음 체크포인트를 바라보게 해 코스를 저절로 돈다 (시연 리허설·성능 확인용)
  useRafLoop(() => {
    if (!autopilot) return;
    const t = race.autopilotTarget();
    viewStore.setTarget(t.yaw, t.pitch);
    race.setThrottle(true); // 자동 조종 중에는 스로틀도 계속 누름
  });
  const taps = useRef<number[]>([]);
  const statsRef = useRef<HTMLPreElement>(null);
  const fps = useRef({ frames: 0, acc: 0, value: 0 });

  useRafLoop((dt) => {
    if (!open) return;
    const f = fps.current;
    f.frames++;
    f.acc += dt;
    if (f.acc >= 0.5) {
      f.value = Math.round(f.frames / f.acc);
      f.frames = 0;
      f.acc = 0;
    }
    const v = viewStore.current;
    const p = race.pos;
    if (statsRef.current) {
      statsRef.current.textContent =
        `fps   ${f.value}\n` +
        `time  ${race.elapsed.toFixed(1)}s  cp→${race.target}\n` +
        `speed ${(race.speed * 3.6).toFixed(0)} km/h\n` +
        `pos   ${p.x.toFixed(0)}, ${p.y.toFixed(1)}, ${p.z.toFixed(0)}\n` +
        `yaw   ${v.yaw.toFixed(1)}\npitch ${v.pitch.toFixed(1)}\nroll  ${v.roll.toFixed(1)}`;
    }
  });

  const onCornerTap = () => {
    const now = performance.now();
    taps.current = [...taps.current.filter((t) => now - t < 600), now];
    if (taps.current.length >= 3) {
      taps.current = [];
      setOpen((o) => !o);
    }
  };

  return (
    <>
      <div className="absolute right-0 top-0 z-40 h-16 w-16" onPointerDown={onCornerTap} />
      {open && (
        <div className="absolute right-4 top-16 z-40 w-64 space-y-3 rounded-lg bg-black/80 p-4 font-mono text-xs text-white">
          <pre ref={statsRef} className="leading-5" />
          <div className="flex gap-2">
            {(["sensor", "drag"] as const).map((m) => (
              <button
                key={m}
                type="button"
                className={`rounded border px-2 py-1 ${mode === m ? "bg-white text-black" : ""}`}
                onClick={() => onModeChange(m)}
              >
                {m}
              </button>
            ))}
            <button type="button" className="rounded border px-2 py-1" onClick={() => viewStore.calibrate()}>
              정면 재보정
            </button>
          </div>
          <button
            type="button"
            className={`rounded border px-2 py-1 ${autopilot ? "bg-white text-black" : ""}`}
            onClick={() => setAutopilot((a) => !a)}
          >
            자동 조종 {autopilot ? "ON" : "OFF"}
          </button>
        </div>
      )}
    </>
  );
}
