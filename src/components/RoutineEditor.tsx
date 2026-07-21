import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, addRoutine, updateRoutine, newId } from "../lib/db";
import { contentTypeLabel } from "../lib/tags";
import type { Clip, Routine, RoutineItem } from "../types";

interface Props {
  editRoutine?: Routine; // 있으면 편집 모드
  seedClipIds?: string[]; // "필터한 목록을 루틴으로" 진입 시 초기 항목
  onDone: () => void;
}

export default function RoutineEditor({ editRoutine, seedClipIds, onDone }: Props) {
  const editing = !!editRoutine;
  const [name, setName] = useState(editRoutine?.name ?? "");
  const [items, setItems] = useState<RoutineItem[]>(
    editRoutine?.items ??
      (seedClipIds ? seedClipIds.map((clipId) => ({ clipId })) : [])
  );
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState(false);

  const allClips = useLiveQuery(
    () => db.clips.orderBy("createdAt").reverse().toArray(),
    []
  );
  const clipById = useMemo(() => {
    const m = new Map<string, Clip>();
    (allClips ?? []).forEach((c) => m.set(c.id, c));
    return m;
  }, [allClips]);

  const selectedIds = useMemo(
    () => new Set(items.map((it) => it.clipId)),
    [items]
  );

  // 아직 담지 않은 클립만 검색 대상
  const pickable = useMemo(() => {
    if (!allClips) return [];
    const text = q.trim().toLowerCase();
    return allClips.filter((c) => {
      if (selectedIds.has(c.id)) return false;
      if (!text) return true;
      const hay = [c.title, c.exerciseName ?? "", ...c.bodyParts, ...c.equipment]
        .join(" ")
        .toLowerCase();
      return hay.includes(text);
    });
  }, [allClips, q, selectedIds]);

  function addItem(clipId: string) {
    setItems((prev) => [...prev, { clipId }]);
  }
  function removeItem(clipId: string) {
    setItems((prev) => prev.filter((it) => it.clipId !== clipId));
  }
  function move(index: number, dir: -1 | 1) {
    setItems((prev) => {
      const next = [...prev];
      const j = index + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[index], next[j]] = [next[j], next[index]];
      return next;
    });
  }
  function setNote(clipId: string, note: string) {
    setItems((prev) =>
      prev.map((it) => (it.clipId === clipId ? { ...it, note } : it))
    );
  }

  const canSave = name.trim().length > 0 && items.length > 0 && !saving;

  async function save() {
    if (!canSave) return;
    setSaving(true);
    const cleaned = items.map((it) => ({
      clipId: it.clipId,
      note: it.note?.trim() ? it.note.trim() : undefined,
    }));
    if (editing && editRoutine) {
      await updateRoutine(editRoutine.id, { name: name.trim(), items: cleaned });
    } else {
      const routine: Routine = {
        id: newId(),
        name: name.trim(),
        items: cleaned,
        createdAt: Date.now(),
      };
      await addRoutine(routine);
    }
    onDone();
  }

  return (
    <div className="form">
      <label className="field">
        <span className="field__label">루틴 이름</span>
        <input
          className="input"
          placeholder="예: 오늘 하체 45분, 아침 10분 스트레칭"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus={!editing}
        />
      </label>

      <div className="field">
        <span className="field__label">
          운동 순서 {items.length > 0 && `(${items.length})`}
        </span>
        {items.length === 0 ? (
          <p className="hint">아래에서 클립을 골라 순서대로 담아보세요.</p>
        ) : (
          <ol className="rt-items">
            {items.map((it, idx) => {
              const clip = clipById.get(it.clipId);
              const cover = clip?.coverImage || clip?.thumbnail;
              return (
                <li key={it.clipId} className="rt-item">
                  <span className="rt-item__idx">{idx + 1}</span>
                  <div className="rt-item__thumb">
                    {cover ? (
                      <img src={cover} alt="" loading="lazy" />
                    ) : (
                      <span>{clip?.source === "instagram" ? "◈" : "▶"}</span>
                    )}
                  </div>
                  <div className="rt-item__main">
                    <div className="rt-item__title">
                      {clip?.exerciseName || clip?.title || "(삭제된 클립)"}
                    </div>
                    <input
                      className="input input--sm"
                      placeholder="항목 메모 (예: 3세트 12회)"
                      value={it.note ?? ""}
                      onChange={(e) => setNote(it.clipId, e.target.value)}
                    />
                  </div>
                  <div className="rt-item__ops">
                    <button
                      className="iconbtn"
                      aria-label="위로"
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                    >
                      ↑
                    </button>
                    <button
                      className="iconbtn"
                      aria-label="아래로"
                      disabled={idx === items.length - 1}
                      onClick={() => move(idx, 1)}
                    >
                      ↓
                    </button>
                    <button
                      className="iconbtn"
                      aria-label="제거"
                      onClick={() => removeItem(it.clipId)}
                    >
                      ✕
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="field">
        <span className="field__label">클립 담기</span>
        <input
          className="input"
          placeholder="제목·동작 이름·태그 검색"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {allClips && allClips.length === 0 ? (
          <p className="hint">먼저 라이브러리에 영상을 담아야 해요.</p>
        ) : pickable.length === 0 ? (
          <p className="hint">담을 수 있는 클립이 없어요.</p>
        ) : (
          <div className="rt-pick">
            {pickable.map((c) => {
              const cover = c.coverImage || c.thumbnail;
              const type = contentTypeLabel(c.contentType);
              return (
                <button
                  key={c.id}
                  className="rt-pick__row"
                  onClick={() => addItem(c.id)}
                >
                  <div className="rt-item__thumb">
                    {cover ? (
                      <img src={cover} alt="" loading="lazy" />
                    ) : (
                      <span>{c.source === "instagram" ? "◈" : "▶"}</span>
                    )}
                  </div>
                  <div className="rt-pick__main">
                    <div className="rt-item__title">
                      {c.exerciseName || c.title}
                    </div>
                    {type && <span className="tag">{type}</span>}
                  </div>
                  <span className="rt-pick__add">＋</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="form__actions">
        <button className="btn btn--ghost" onClick={onDone}>
          취소
        </button>
        <button className="btn btn--primary" disabled={!canSave} onClick={save}>
          {saving ? "저장 중…" : editing ? "저장" : "루틴 만들기"}
        </button>
      </div>
    </div>
  );
}
