import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
import { contentTypeLabel } from "../lib/tags";
import type { Clip } from "../types";

interface Props {
  onPick: (clip: Clip) => void;
  onClose: () => void;
}

/** 운동 중 즉석 참고 검색 오버레이 — 동작 이름·제목·태그로 전체 클립에서 찾기 */
export default function QuickSearch({ onPick, onClose }: Props) {
  const [q, setQ] = useState("");
  const all = useLiveQuery(
    () => db.clips.orderBy("createdAt").reverse().toArray(),
    []
  );

  const results = useMemo(() => {
    const list = all ?? [];
    const text = q.trim().toLowerCase();
    if (!text) return list.slice(0, 30); // 검색 전엔 최근 것 일부
    return list.filter((c) => {
      const hay = [c.title, c.exerciseName ?? "", ...c.bodyParts, ...c.equipment]
        .join(" ")
        .toLowerCase();
      return hay.includes(text);
    });
  }, [all, q]);

  return (
    <div className="qs">
      <div className="qs__bar">
        <input
          className="input"
          autoFocus
          placeholder="동작 이름·제목·태그 검색 (예: 스쿼트)"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="btn btn--ghost" onClick={onClose}>
          닫기
        </button>
      </div>

      <div className="qs__results">
        {all === undefined ? (
          <div className="empty">불러오는 중…</div>
        ) : results.length === 0 ? (
          <div className="empty">조건에 맞는 영상이 없어요.</div>
        ) : (
          results.map((c) => {
            const cover = c.coverImage || c.thumbnail;
            const type = contentTypeLabel(c.contentType);
            const sub = [type, ...c.bodyParts].filter(Boolean).join(" · ");
            return (
              <button
                key={c.id}
                className="qs__row"
                onClick={() => onPick(c)}
              >
                <div className="rt-item__thumb">
                  {cover ? (
                    <img src={cover} alt="" loading="lazy" />
                  ) : (
                    <span>{c.source === "instagram" ? "◈" : "▶"}</span>
                  )}
                </div>
                <div className="qs__main">
                  <div className="rt-item__title">
                    {c.exerciseName || c.title}
                  </div>
                  {sub && <div className="qs__sub">{sub}</div>}
                </div>
                <span className="rt-pick__add">▶</span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
