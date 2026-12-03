"use client";

import { useState, type FormEvent } from "react";
import type { SavedRecord } from "@/types/record";
import { s } from "./UiKit";

export type RecordState =
  | { status: "saving" }
  /** 저장소가 연결되지 않았거나 저장 실패: 패널을 숨긴다 */
  | { status: "off" }
  | { status: "saved"; saved: SavedRecord; named?: boolean };

const NAME_MAX = 12;

/**
 * 완주 화면 액션 바 왼쪽: 전체 순위 + 닉네임 등록.
 * Figma에 없는 요소라 Cyber Brutalism v5 톤(직각, #2A2E2A 선, #47E4FA 강조, Chakra Petch)을 따른다.
 */
export default function RecordPanel({
  record,
  onRename,
}: {
  record: RecordState;
  onRename: (name: string) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (record.status === "off") return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setFailed(false);
    const ok = await onRename(trimmed);
    setBusy(false);
    setFailed(!ok);
    // iPad: 키보드 닫기
    if (ok) (document.activeElement as HTMLElement | null)?.blur();
  };

  return (
    <div
      className="relative z-10 flex items-center whitespace-nowrap font-chakra"
      style={{ gap: s(32) }}
      onClick={(e) => e.stopPropagation()}
      data-no-drag
    >
      {record.status === "saving" ? (
        <p className="font-semibold text-cb-sub" style={{ fontSize: s(16), letterSpacing: s(0.96) }}>
          SAVING RECORD…
        </p>
      ) : (
        <>
          <div className="flex flex-col items-start" style={{ gap: s(4) }}>
            <p className="font-semibold text-cb-sub" style={{ fontSize: s(12), letterSpacing: s(0.72) }}>
              OVERALL RANK
            </p>
            <p className="flex items-baseline font-semibold" style={{ gap: s(8) }}>
              <span className="italic leading-none text-ui-cyan tabular-nums" style={{ fontSize: s(40) }}>
                {record.saved.rank}
              </span>
              <span className="text-cb-sub" style={{ fontSize: s(16), letterSpacing: s(0.64) }}>
                / {record.saved.total}
              </span>
            </p>
          </div>
          {record.named ? (
            <p className="font-semibold" style={{ fontSize: s(20), letterSpacing: s(0.8) }}>
              SAVED AS <span className="text-ui-cyan">{record.saved.name}</span>
            </p>
          ) : (
            <form className="flex flex-col items-start" style={{ gap: s(6) }} onSubmit={submit}>
              {/* 어두운 화면에서도 바로 보이도록: 안내 문구 + 시안 테두리 + 밝은 바탕 + 채워진 저장 버튼 */}
              <label htmlFor="pilot-name" className="flex items-center font-kr font-semibold text-ui-cyan" style={{ gap: s(8), fontSize: s(14) }}>
                <span className="inline-block animate-pulse rounded-full bg-ui-cyan" style={{ width: s(8), height: s(8) }} />
                닉네임을 입력하면 순위표에 이름이 올라가요
              </label>
              <div className="flex items-stretch">
                <input
                  id="pilot-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={NAME_MAX}
                  placeholder={`닉네임 입력 (최대 ${NAME_MAX}자)`}
                  aria-label="닉네임"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  className="border-2 border-ui-cyan bg-[rgba(237,239,236,0.12)] font-chakra font-semibold text-white caret-ui-cyan outline-none placeholder:font-kr placeholder:font-normal placeholder:text-[rgba(237,239,236,0.6)] focus:bg-[rgba(237,239,236,0.2)]"
                  style={{
                    width: s(320),
                    height: s(52),
                    paddingInline: s(18),
                    // iPad Safari는 16px 미만 입력칸에 포커스하면 화면을 확대하므로 최소 16px
                    fontSize: `max(16px, ${s(20)})`,
                    letterSpacing: s(0.8),
                  }}
                />
                <button
                  type="submit"
                  disabled={!name.trim() || busy}
                  className="bg-ui-cyan font-chakra font-semibold text-cb-ink transition-opacity disabled:opacity-50"
                  style={{ height: s(52), paddingInline: s(22), fontSize: s(16), letterSpacing: s(0.96) }}
                >
                  {busy ? "…" : "SAVE"}
                </button>
              </div>
            </form>
          )}
          {failed && (
            <p className="font-kr text-[#ff6b6b]" style={{ fontSize: s(14) }}>
              저장하지 못했어요. 다시 눌러 주세요.
            </p>
          )}
        </>
      )}
    </div>
  );
}
