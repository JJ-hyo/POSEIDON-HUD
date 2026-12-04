"use client";

import { useState } from "react";
import { race } from "@/lib/race/raceStore";
import { useRafLoop } from "@/lib/useRafLoop";
import { u } from "@/lib/format";

/** 이 시간(초) 동안 다음 체크포인트를 못 지나면 안내를 띄운다 */
const HINT_AFTER_SEC = 20;

/**
 * 체크포인트를 한동안 못 지나고 있으면 위쪽 바이탈(배터리·심박·체온) 바로 아래에 "체크포인트를 통과하세요"를 깜빡여 보여 준다.
 * HeadLayer의 위쪽 DesignFrame 안에 둔다.
 * 게이트를 지나면 바로 사라진다.
 */
export default function CheckpointHint() {
  const [show, setShow] = useState(false);
  useRafLoop(() => {
    const next = race.sinceGateSec >= HINT_AFTER_SEC;
    if (next !== show) setShow(next);
  });
  if (!show) return null;
  return (
    <div className="absolute inset-x-0 flex justify-center" style={{ top: u(64) }}>
      <p
        // 표지의 TAP ANYWHERE TO START처럼 흰 글자만 깜빡인다
        className="animate-[cb-tap-blink_1.6s_ease-in-out_infinite] whitespace-nowrap font-kr font-semibold text-white"
        // 글자 크기는 표지의 TAP ANYWHERE TO START와 같게 (화면 UI 기준 1366×1024의 20px)
        style={{ fontSize: "calc(min(100vw / 1366, 100dvh / 1024) * 20)", textShadow: `0 ${u(1)} ${u(4)} rgba(0,0,0,0.6)` }}
      >
        체크포인트를 통과하세요
      </p>
    </div>
  );
}
