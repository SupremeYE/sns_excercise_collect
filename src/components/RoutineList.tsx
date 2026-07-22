import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, deleteRoutine, touchRoutine } from "../lib/db";
import type { Clip, Routine } from "../types";

interface Props {
  onStartWorkout: (
    clips: Clip[],
    label: string,
    notes?: (string | undefined)[],
    routineId?: string
  ) => void;
  onEdit: (routine: Routine) => void;
  onCreate: () => void;
}

export default function RoutineList({ onStartWorkout, onEdit, onCreate }: Props) {
  const routines = useLiveQuery(
    () => db.routines.orderBy("createdAt").reverse().toArray(),
    []
  );
  const clips = useLiveQuery(() => db.clips.toArray(), []);

  const clipById = useMemo(() => {
    const m = new Map<string, Clip>();
    (clips ?? []).forEach((c) => m.set(c.id, c));
    return m;
  }, [clips]);

  if (routines === undefined || clips === undefined) {
    return <div className="empty">불러오는 중…</div>;
  }

  function start(r: Routine) {
    const resolved = r.items
      .map((it) => ({ clip: clipById.get(it.clipId), note: it.note }))
      .filter((x): x is { clip: Clip; note: string | undefined } => !!x.clip);
    if (resolved.length === 0) {
      alert("이 루틴의 영상이 모두 삭제됐어요. 편집에서 다시 담아주세요.");
      return;
    }
    touchRoutine(r.id);
    onStartWorkout(
      resolved.map((x) => x.clip),
      r.name,
      resolved.map((x) => x.note),
      r.id
    );
  }

  return (
    <div className="routines">
      {routines.length === 0 ? (
        <div className="empty">
          아직 만든 루틴이 없어요.
          <br />
          운동 순서를 묶어두면 운동 중에 그대로 흐를 수 있어요.
          <div style={{ marginTop: 16 }}>
            <button className="btn btn--primary" onClick={onCreate}>
              ＋ 루틴 만들기
            </button>
          </div>
        </div>
      ) : (
        <div className="rt-list">
          {routines.map((r) => {
            const found = r.items.filter((it) => clipById.has(it.clipId));
            const covers = found
              .map((it) => clipById.get(it.clipId))
              .slice(0, 4);
            return (
              <div key={r.id} className="rt-card">
                <button className="rt-card__main" onClick={() => start(r)}>
                  <div className="rt-card__covers">
                    {covers.map((c, i) => {
                      const cover = c?.coverImage || c?.thumbnail;
                      return (
                        <div key={i} className="rt-card__cover">
                          {cover ? (
                            <img src={cover} alt="" loading="lazy" />
                          ) : (
                            <span>{c?.source === "instagram" ? "◈" : "▶"}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="rt-card__body">
                    <div className="rt-card__name">{r.name}</div>
                    <div className="rt-card__meta">
                      {found.length}개 · ▶ 운동 시작
                    </div>
                  </div>
                </button>
                <div className="rt-card__ops">
                  <button
                    className="iconbtn"
                    aria-label="편집"
                    onClick={() => onEdit(r)}
                  >
                    ✎
                  </button>
                  <button
                    className="iconbtn"
                    aria-label="삭제"
                    onClick={() => {
                      if (confirm(`"${r.name}" 루틴을 삭제할까요?`))
                        deleteRoutine(r.id);
                    }}
                  >
                    🗑
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
