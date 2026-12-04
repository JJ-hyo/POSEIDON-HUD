/* eslint-disable @next/next/no-img-element */
import { u } from "@/lib/format";

/**
 * 체크포인트 링 (Figma "Checkpoint" 1:2170). 다음 체크포인트의 공간 위치에 고정(world-locked).
 * WorldLayer가 위치/크기를 매 프레임 갱신하고, 숫자는 data 속성 대신 children으로 받는다.
 */
/** total = 결승선까지 센 전체 포인트 수(6). 결승선 링은 숫자 대신 F */
export default function CheckpointRing({ index, total, finish }: { index: number; total: number; finish: boolean }) {
  return (
    <div className="relative" style={{ width: u(62.72), height: u(62.72) }}>
      <img alt="" src="/figma/hud/checkpoint-ring.svg" className="absolute inset-0 size-full opacity-80" />
      <div
        className="absolute left-1/2 flex -translate-x-1/2 flex-col items-center leading-[1.2] opacity-80"
        style={{ top: u(18.13), width: u(36.26), gap: u(0.98), textShadow: `0 ${u(1.96)} ${u(1.96)} rgba(0,0,0,0.25)` }}
      >
        <p className="w-full whitespace-nowrap text-center font-chakra text-hud-white" style={{ fontSize: u(5.88) }}>
          {finish ? "FINISH" : "CHECK POINT"}
        </p>
        <div className="flex items-end justify-center" style={{ height: u(22.54) }}>
          <p className="font-chakra font-bold text-hud-neon" style={{ fontSize: u(23.52) }}>
            {finish ? "F" : index}
          </p>
          {!finish && (
            <p className="font-chakra text-[rgba(248,248,248,0.6)]" style={{ fontSize: u(7.84) }}>
              /{total}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
