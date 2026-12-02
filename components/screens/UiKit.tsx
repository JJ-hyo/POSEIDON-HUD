/* eslint-disable @next/next/no-img-element */
import type { CSSProperties, ReactNode } from "react";

/**
 * Figma "HUD 이외 UI · iPad Pro 12.9 (1366×1024)" 화면 공통 요소.
 * 화면 안 요소는 Figma px 그대로 쓰고 s()로 변환한다 (--s = 화면에 맞춘 Figma 1px 길이).
 */
export const UI_W = 1366;
export const UI_H = 1024;
export const s = (px: number) => `calc(var(--s) * ${px})`;
export const sp = (percent: number, px: number) => `calc(${percent}% + var(--s) * ${px})`;

const ROOT_STYLE = { "--s": `min(100vw / ${UI_W}, 100dvh / ${UI_H})` } as CSSProperties;
/**
 * 배경은 화면을 꽉 채우는(cover) 배율로 따로 깐다. 내용과 같은 contain 배율을 쓰면
 * 화면 비율이 4:3이 아닐 때 배경 이미지 밖(위·아래 또는 양옆)이 검게 잘려 보인다.
 */
const BACKDROP_STYLE = {
  "--s": `max(100vw / ${UI_W}, 100dvh / ${UI_H})`,
  width: `calc(var(--s) * ${UI_W})`,
  height: `calc(var(--s) * ${UI_H})`,
} as CSSProperties;

/** 화면 전체(배경은 화면 끝까지 채움) + 가운데 1366×1024 디자인 프레임 */
export function UiScreen({
  children,
  backdrop,
  onClick,
}: {
  children: ReactNode;
  backdrop: ReactNode;
  onClick?: () => void;
}) {
  return (
    <div
      className="absolute inset-0 z-30 overflow-hidden bg-[#121417] leading-[normal] text-ui-text animate-[ui-fade-in_0.5s_ease-out]"
      style={ROOT_STYLE}
      onClick={onClick}
      data-no-drag
    >
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={BACKDROP_STYLE}>
        {backdrop}
      </div>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: s(UI_W), height: s(UI_H) }}>
        {children}
      </div>
    </div>
  );
}

/**
 * 공통 배경 (Figma "암석합성진행중 모션블러 보정 1" + 오버레이 + 어둠 그라데이션).
 * guide: 표지·종료 화면의 가이드 라인 그래픽, dim: 본문 화면의 어두운 그라데이션
 */
export function Backdrop({ guide, dim = true }: { guide?: "cover" | "end"; dim?: boolean }) {
  return (
    <>
      {/* 프레임보다 크게 깔아 화면 비율이 달라도 빈 곳이 없게 */}
      <div className="absolute" style={{ left: s(-247.13), top: s(-201.96), width: s(1840.356), height: s(1239.23) }}>
        <img alt="" src="/figma/ui/bg-cave.png" className="absolute inset-0 size-full max-w-none object-cover" />
      </div>
      {guide !== "cover" && (
        // mix-blend는 transform이 걸린 래퍼 자신에 줘야 아래 배경과 섞인다 (img에 주면 래퍼 안에 갇힘)
        <div className="absolute -translate-x-1/2 mix-blend-overlay" style={{ left: sp(50, 1.9), top: 0, width: s(1824.237), height: s(1031.585) }}>
          <img alt="" src="/figma/ui/bg-overlay.png" className="absolute inset-0 size-full max-w-none object-bottom" />
        </div>
      )}
      {/* Figma '블러 띠' (32:655·32:807): 흰색 + darken은 색 변화가 없고, Figma 렌더에선 아래쪽 배경만 흐려진다.
          가이드 라인은 선명하게 보이므로 그 아래에 둔다. 위 가장자리는 마스크로 부드럽게 이어 띠가 보이지 않게 */}
      <div
        className="absolute -translate-x-1/2"
        style={{
          left: sp(50, 0.47),
          top: s(394.43),
          width: s(1819.496),
          height: s(629.57),
          backdropFilter: `blur(${s(13.037)})`,
          WebkitBackdropFilter: `blur(${s(13.037)})`,
          maskImage: "linear-gradient(180deg, transparent 0%, #000 22%)",
          WebkitMaskImage: "linear-gradient(180deg, transparent 0%, #000 22%)",
        }}
      />
      {guide && (
        <div
          className="absolute -translate-x-1/2"
          style={{ left: guide === "cover" ? sp(45.83, 27.05) : sp(50, -0.47), top: 0, width: s(2041.363), height: s(1024) }}
        >
          <img alt="" src={`/figma/ui/${guide}-guide.svg`} className="absolute inset-0 block size-full max-w-none" />
        </div>
      )}
      {guide === "cover" && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: sp(54.17, -41.09), top: sp(43.75, -4.37), width: s(185.255), height: s(276.656) }}
        >
          <img alt="" src="/figma/ui/logo-mark.svg" className="absolute inset-0 block size-full max-w-none" />
        </div>
      )}
      {dim && (
        <div
          className="absolute -translate-x-1/2"
          style={{
            left: sp(50, 1.9),
            top: 0,
            width: s(1824.237),
            height: s(1031.585),
            backgroundImage:
              "linear-gradient(180deg, rgba(18,20,23,0.18) 0%, rgba(18,20,23,0.9) 18.269%, rgba(18,20,23,0.9) 81.731%, rgba(18,20,23,0.18) 100%)",
          }}
        />
      )}
    </>
  );
}

/** 오른쪽 절반 탭 영역 + 다음 화살표 (Figma "Nav / Next": 탭 영역과 함께 사용) */
export function NextNav({ onNext }: { onNext: () => void }) {
  return (
    <>
      <button
        type="button"
        aria-label="다음"
        className="absolute cursor-pointer bg-transparent"
        style={{ left: "50%", top: 0, width: s(683), height: s(1024) }}
        onClick={(e) => {
          e.stopPropagation();
          onNext();
        }}
      />
      <div
        className="pointer-events-none absolute"
        style={{ left: sp(91.67, -11.37), top: sp(87.5, 2.8), width: s(61.2), height: s(61.2), filter: `drop-shadow(0 0 ${s(6.12)} rgba(71,228,250,0.55))` }}
      >
        <img alt="" src="/figma/ui/chevron-right.svg" className="absolute inset-0 block size-full max-w-none" />
      </div>
    </>
  );
}

/** 왼쪽 위 탭 영역 + 이전 화살표 (Figma "Nav / Back") */
export function BackNav({ onBack }: { onBack: () => void }) {
  return (
    <button
      type="button"
      aria-label="이전"
      className="absolute cursor-pointer bg-transparent"
      style={{ left: 0, top: 0, width: s(170), height: s(170) }}
      onClick={(e) => {
        e.stopPropagation();
        onBack();
      }}
    >
      <img
        alt=""
        src="/figma/ui/chevron-left.svg"
        className="absolute block max-w-none opacity-80"
        style={{ left: s(64), top: s(60.7), width: s(47.6), height: s(47.6) }}
      />
    </button>
  );
}

/** 화면 제목 (Chakra Petch SemiBold 40, #E8E8E8, 기본 위에서 64px, 가운데) */
export function Title({ children, lh = "normal", top = 64 }: { children: ReactNode; lh?: string; top?: number }) {
  return (
    <p
      className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-chakra font-semibold"
      style={{ top: s(top), fontSize: s(40), lineHeight: lh }}
    >
      {children}
    </p>
  );
}
