"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import type { SavedRecord } from "@/types/record";
import { s } from "./UiKit";

export type RecordState =
  | { status: "saving" }
  /** 저장소가 연결되지 않았거나 저장 실패: 순위·닉네임을 숨긴다 */
  | { status: "off" }
  | { status: "saved"; saved: SavedRecord; named?: boolean };

const NAME_MAX = 12;

/**
 * 완주 화면 액션 바 왼쪽: 전체 순위만 보여 준다 (닉네임은 NEXT 뒤 팝업에서).
 * Figma에 없는 요소라 Cyber Brutalism v5 톤(직각, #2A2E2A 선, #47E4FA 강조, Chakra Petch)을 따른다.
 */
export function RankSummary({ record }: { record: RecordState }) {
  if (record.status === "off") return null;
  if (record.status === "saving") {
    return (
      <p className="whitespace-nowrap font-chakra font-semibold text-cb-sub" style={{ fontSize: s(16), letterSpacing: s(0.96) }}>
        SAVING RECORD…
      </p>
    );
  }
  return (
    <div className="flex items-baseline whitespace-nowrap font-chakra font-semibold" style={{ gap: s(16) }}>
      <p className="text-cb-sub" style={{ fontSize: s(16), letterSpacing: s(0.96) }}>
        OVERALL RANK
      </p>
      <p className="flex items-baseline" style={{ gap: s(8) }}>
        <span className="italic leading-none text-ui-cyan tabular-nums" style={{ fontSize: s(40) }}>
          {record.saved.rank}
        </span>
        <span className="text-cb-sub" style={{ fontSize: s(16), letterSpacing: s(0.64) }}>
          / {record.saved.total}
        </span>
      </p>
    </div>
  );
}

/**
 * 완주 화면에서 NEXT를 누르면 뜨는 닉네임 입력 팝업. 저장하거나 건너뛰면 onDone(→ 종료 화면 순위표).
 * 기록이 아직 저장 중이면 입력칸을 잠시 막아 둔다.
 */
export function NicknamePopup({
  record,
  onRename,
  onDone,
}: {
  record: RecordState;
  onRename: (name: string) => Promise<boolean>;
  onDone: () => void;
}) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = record.status === "saved";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy || !ready) return;
    setBusy(true);
    setFailed(false);
    const ok = await onRename(trimmed);
    setBusy(false);
    if (!ok) {
      setFailed(true);
      return;
    }
    // iPad: 키보드 닫기
    (document.activeElement as HTMLElement | null)?.blur();
    onDone();
  };

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center bg-[rgba(10,11,10,0.62)] animate-[ui-fade-in_0.2s_ease-out]"
      style={{ backdropFilter: `blur(${s(12)})`, WebkitBackdropFilter: `blur(${s(12)})` }}
      onClick={(e) => e.stopPropagation()}
      data-no-drag
    >
      <form
        onSubmit={submit}
        className="relative flex flex-col items-start border border-cb-line bg-cb-bg font-chakra"
        style={{ width: s(640), gap: s(32), padding: s(48) }}
      >
        <p className="whitespace-nowrap font-semibold" style={{ fontSize: s(48), lineHeight: 0.92, letterSpacing: s(-0.96) }}>
          ENTER YOUR NAME
        </p>
        {ready && (
          <p className="flex items-baseline whitespace-nowrap font-semibold" style={{ gap: s(12) }}>
            <span className="text-cb-sub" style={{ fontSize: s(14), letterSpacing: s(0.84) }}>
              OVERALL RANK
            </span>
            <span className="italic leading-none text-ui-cyan tabular-nums" style={{ fontSize: s(32) }}>
              {record.saved.rank}
            </span>
            <span className="text-cb-sub" style={{ fontSize: s(14) }}>/ {record.saved.total}</span>
          </p>
        )}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={NAME_MAX}
          placeholder={ready ? record.saved.name : "SAVING RECORD…"}
          disabled={!ready}
          autoFocus
          aria-label="닉네임"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          className="w-full border border-[rgba(237,239,236,0.35)] bg-cb-bg font-chakra text-cb-text caret-ui-cyan outline-none placeholder:text-[rgba(237,239,236,0.55)] focus:border-ui-cyan disabled:opacity-50"
          style={{
            height: s(64),
            paddingInline: s(20),
            // iPad Safari는 16px 미만 입력칸에 포커스하면 화면을 확대하므로 최소 16px
            fontSize: `max(16px, ${s(24)})`,
            letterSpacing: s(0.96),
          }}
        />
        {failed && (
          <p className="font-kr text-[#ff6b6b]" style={{ fontSize: s(14), marginTop: s(-16) }}>
            저장하지 못했어요. 다시 눌러 주세요.
          </p>
        )}
        <div className="flex w-full items-stretch justify-end" style={{ gap: s(12) }}>
          <PopupButton onClick={onDone}>SKIP</PopupButton>
          <PopupButton submit primary disabled={!ready || !name.trim() || busy}>
            {busy ? "SAVING…" : "SAVE"}
          </PopupButton>
        </div>
      </form>
    </div>
  );
}

function PopupButton({
  children,
  onClick,
  submit,
  primary,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  submit?: boolean;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type={submit ? "submit" : "button"}
      onClick={onClick}
      disabled={disabled}
      className={`font-chakra font-semibold transition-opacity disabled:opacity-40 ${
        primary ? "bg-ui-cyan text-cb-ink" : "border border-[rgba(237,239,236,0.35)] text-cb-text"
      }`}
      style={{ width: s(180), height: s(56), fontSize: s(20), letterSpacing: s(0.8) }}
    >
      {children}
    </button>
  );
}
