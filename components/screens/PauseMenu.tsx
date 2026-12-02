import type { CSSProperties } from "react";

/**
 * 체험 중 더블 탭하면 뜨는 메뉴: 홈(표지)으로 나가거나 계속하기.
 * Figma에 시안이 없어 "HUD 이외 UI" 톤(Chakra Petch, #47E4FA, 어두운 반투명)으로 구성.
 */
const ROOT = { "--s": "min(100vw / 1366, 100dvh / 1024)" } as CSSProperties;
const s = (px: number) => `calc(var(--s) * ${px})`;

export default function PauseMenu({ onResume, onHome }: { onResume: () => void; onHome: () => void }) {
  return (
    <div
      className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[rgba(18,20,23,0.78)] text-ui-text animate-[ui-fade-in_0.2s_ease-out]"
      style={{ ...ROOT, gap: s(40), backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}
      data-no-drag
      onPointerDown={(e) => e.stopPropagation()}
    >
      <p className="font-chakra font-semibold" style={{ fontSize: s(40) }}>
        PAUSED
      </p>
      <div className="flex" style={{ gap: s(24) }}>
        <MenuButton label="계속하기" onClick={onResume} />
        <MenuButton label="홈으로" onClick={onHome} primary />
      </div>
    </div>
  );
}

function MenuButton({ label, onClick, primary }: { label: string; onClick: () => void; primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`font-kr font-semibold ${primary ? "bg-ui-cyan text-black" : "text-ui-cyan"}`}
      style={{
        fontSize: s(22),
        width: s(220),
        paddingBlock: s(18),
        borderRadius: s(16.821),
        border: `${s(1.5)} solid #47e4fa`,
        boxShadow: `0 0 ${s(18)} rgba(71,228,250,0.35)`,
      }}
    >
      {label}
    </button>
  );
}
