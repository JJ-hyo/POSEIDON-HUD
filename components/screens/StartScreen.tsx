import { course } from "@/lib/data";
import { u } from "@/lib/format";

/**
 * 시작 화면. Figma에 시안이 없어 HUD 톤(Chakra Petch, #CFFF55)으로 구성.
 * "시작" 버튼의 클릭 핸들러 안에서 센서 권한/전체화면을 요청해야 한다(iOS 제약).
 */
export default function StartScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 text-hud-white" style={{ gap: u(28) }}>
      <div className="text-center">
        <div className="font-chakra font-bold tracking-[0.3em]" style={{ fontSize: u(40) }}>
          POSEIDON
        </div>
        <div className="font-label tracking-[0.4em] text-hud-label" style={{ fontSize: u(9) }}>
          {course.name}
        </div>
      </div>
      <button
        type="button"
        onClick={onStart}
        className="rounded-full border-2 border-hud-neon font-chakra font-bold tracking-[0.3em] text-hud-neon active:bg-hud-neon active:text-black"
        style={{ fontSize: u(14), paddingInline: u(40), paddingBlock: u(10), textShadow: `0 0 ${u(3.92)} #cfff55` }}
      >
        시작
      </button>
      <div className="text-center font-label leading-relaxed text-hud-label" style={{ fontSize: u(7.5) }}>
        <p>iPad를 얼굴 앞에 들고, 가고 싶은 방향을 바라보세요</p>
        <p>화면을 누르고 있으면 부스트 · 체크포인트 링 5개를 통과해 결승선으로</p>
      </div>
    </div>
  );
}
