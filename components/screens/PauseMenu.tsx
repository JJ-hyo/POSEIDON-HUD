/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";

/**
 * 체험 중 세 손가락으로 터치하면(데스크톱 Esc) 뜨는 메뉴 (Figma "04-P · Paused · CB v5" 65:2184).
 * 멈춘 HUD 화면을 흐리게 + Dim(#0A0B0A 62%) 위에 PAUSED와 버튼 두 개(처음으로 / 계속하기).
 */
const ROOT = { "--s": "min(100vw / 1366, 100dvh / 1024)" } as CSSProperties;
const s = (px: number) => `calc(var(--s) * ${px})`;

export default function PauseMenu({ onResume, onHome }: { onResume: () => void; onHome: () => void }) {
  return (
    <div
      className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[rgba(10,11,10,0.62)] text-cb-text animate-[ui-fade-in_0.2s_ease-out]"
      style={{ ...ROOT, gap: s(40), backdropFilter: `blur(${s(12)})`, WebkitBackdropFilter: `blur(${s(12)})` }}
      data-no-drag
      onPointerDown={(e) => e.stopPropagation()}
    >
      <p className="whitespace-nowrap font-chakra font-semibold" style={{ fontSize: s(96), lineHeight: 0.92 }}>
        PAUSED
      </p>
      <div className="flex items-start" style={{ gap: s(16) }}>
        <MenuButton label="처음으로" icon="/figma/cb/icon-ret.svg" onClick={onHome} />
        <MenuButton label="계속하기" icon="/figma/cb/icon-play.svg" onClick={onResume} primary />
      </div>
    </div>
  );
}

function MenuButton({ label, icon, onClick, primary }: { label: string; icon: string; onClick: () => void; primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-between font-kr font-semibold ${primary ? "bg-ui-cyan text-cb-ink" : "bg-cb-bg text-cb-text"}`}
      style={{ width: s(249), height: s(56), paddingInline: s(24), fontSize: s(16) }}
    >
      {label}
      <img alt="" src={icon} className="block max-w-none" style={{ width: s(20), height: s(20) }} />
    </button>
  );
}
