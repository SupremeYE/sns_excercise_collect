import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, deleteWorkoutLog } from "../lib/db";
import { formatDateTime } from "../lib/time";
import type { Clip } from "../types";

export default function HistoryList() {
  const logs = useLiveQuery(
    () => db.logs.orderBy("date").reverse().toArray(),
    []
  );
  const clips = useLiveQuery(() => db.clips.toArray(), []);

  const clipById = useMemo(() => {
    const m = new Map<string, Clip>();
    (clips ?? []).forEach((c) => m.set(c.id, c));
    return m;
  }, [clips]);

  if (logs === undefined || clips === undefined) {
    return <div className="empty">불러오는 중…</div>;
  }

  if (logs.length === 0) {
    return (
      <div className="empty">
        아직 운동 기록이 없어요.
        <br />
        운동 모드에서 ✓ 완료 체크를 하면 여기 기록으로 남아요.
      </div>
    );
  }

  return (
    <div className="hist">
      {logs.map((log) => {
        const names = log.doneClipIds
          .map((id) => clipById.get(id))
          .filter((c): c is Clip => !!c)
          .map((c) => c.exerciseName || c.title);
        return (
          <div key={log.id} className="hist-card">
            <div className="hist-card__body">
              <div className="hist-card__top">
                <span className="hist-card__date">
                  {formatDateTime(log.date)}
                </span>
                <span className="hist-card__count">
                  {log.doneClipIds.length}/{log.totalCount} 완료
                </span>
              </div>
              <div className="hist-card__label">{log.label}</div>
              {names.length > 0 && (
                <div className="hist-card__names">{names.join(" · ")}</div>
              )}
            </div>
            <button
              className="iconbtn"
              aria-label="기록 삭제"
              onClick={() => {
                if (confirm("이 기록을 삭제할까요?")) deleteWorkoutLog(log.id);
              }}
            >
              🗑
            </button>
          </div>
        );
      })}
    </div>
  );
}
