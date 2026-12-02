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
 * 완주 화면 하단: 전체 순위 + 닉네임 등록.
 * Figma에 없는 요소라 완주 화면 하이라이트와 조작 안내 카드의 톤(Chakra Petch, #47E4FA, 반투명 카드)을 따른다.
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
      className="absolute left-1/2 z-10 flex -translate-x-1/2 flex-col items-center"
      style={{ top: s(764), gap: s(18) }}
      onClick={(e) => e.stopPropagation()}
      data-no-drag
    >
      {record.status === "saving" ? (
        <p className="font-chakra text-ui-sub" style={{ fontSize: s(18) }}>
          SAVING RECORD…
        </p>
      ) : (
        <>
          <p className="whitespace-nowrap font-chakra text-ui-sub" style={{ fontSize: s(18) }}>
            OVERALL RANK&nbsp;&nbsp;
            <span className="font-semibold italic text-ui-cyan" style={{ fontSize: s(32), textShadow: `0 0 ${s(7.4)} #47e4fa` }}>
              {record.saved.rank}
            </span>
            &nbsp;/ {record.saved.total}
          </p>
          {record.named ? (
            <p className="whitespace-nowrap font-chakra font-semibold text-ui-cyan" style={{ fontSize: s(20) }}>
              SAVED AS {record.saved.name}
            </p>
          ) : (
            <form className="flex items-center" style={{ gap: s(12) }} onSubmit={submit}>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={NAME_MAX}
                placeholder={record.saved.name}
                aria-label="닉네임"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                className="font-chakra text-ui-text outline-none placeholder:text-ui-sub/60 focus:border-ui-cyan"
                style={{
                  width: s(320),
                  height: s(56),
                  paddingInline: s(20),
                  // iPad Safari는 16px 미만 입력칸에 포커스하면 화면을 확대하므로 최소 16px
                  fontSize: `max(16px, ${s(22)})`,
                  borderRadius: s(16.821),
                  border: `${s(1)} solid rgba(71,228,250,0.35)`,
                  backgroundImage: "linear-gradient(180deg, rgba(16,31,40,0.5), rgba(57,110,142,0.35))",
                }}
              />
              <button
                type="submit"
                disabled={!name.trim() || busy}
                className="font-chakra font-semibold text-ui-cyan transition-opacity disabled:opacity-40"
                style={{
                  height: s(56),
                  paddingInline: s(28),
                  fontSize: s(20),
                  borderRadius: s(16.821),
                  border: `${s(1)} solid rgba(71,228,250,0.6)`,
                  background: "rgba(71,228,250,0.08)",
                }}
              >
                {busy ? "…" : "SAVE NAME"}
              </button>
            </form>
          )}
          {failed && (
            <p className="font-kr text-[#ff6b6b]" style={{ fontSize: s(14) }}>
              이름을 저장하지 못했어요. 다시 시도해 주세요.
            </p>
          )}
        </>
      )}
    </div>
  );
}
