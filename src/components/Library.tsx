import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, deleteClip, updateClip } from "../lib/db";
import { BODY_PARTS, EQUIPMENT, CONTENT_TYPES } from "../lib/tags";
import type { Clip, ContentType } from "../types";
import ClipCard from "./ClipCard";

type SourceFilter = "all" | "youtube" | "instagram" | "favorite";

interface Props {
  onStartWorkout: (clips: Clip[], label: string) => void;
  onEdit: (clip: Clip) => void;
  onSaveAsRoutine: (clips: Clip[]) => void;
}

export default function Library({
  onStartWorkout,
  onEdit,
  onSaveAsRoutine,
}: Props) {
  const [q, setQ] = useState("");
  const [source, setSource] = useState<SourceFilter>("all");
  const [types, setTypes] = useState<ContentType[]>([]);
  const [parts, setParts] = useState<string[]>([]);
  const [equip, setEquip] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  const all = useLiveQuery(
    () => db.clips.orderBy("createdAt").reverse().toArray(),
    []
  );

  const filtered = useMemo(() => {
    if (!all) return [];
    const text = q.trim().toLowerCase();
    return all.filter((c) => {
      if (source === "favorite" && !c.favorite) return false;
      if (source === "youtube" && c.source !== "youtube") return false;
      if (source === "instagram" && c.source !== "instagram") return false;
      if (types.length && !(c.contentType && types.includes(c.contentType)))
        return false;
      if (parts.length && !parts.some((p) => c.bodyParts.includes(p)))
        return false;
      if (equip.length && !equip.some((e) => c.equipment.includes(e)))
        return false;
      if (text) {
        // 제목·작성자·메모 + 동작 이름 + 태그까지 검색 (운동 중 "B-stance RDL"로 찾기)
        const hay = [
          c.title,
          c.author ?? "",
          c.memo ?? "",
          c.exerciseName ?? "",
          ...c.bodyParts,
          ...c.equipment,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(text)) return false;
      }
      return true;
    });
  }, [all, q, source, types, parts, equip]);

  function toggle(list: string[], v: string, set: (n: string[]) => void) {
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  }

  const activeFilterCount =
    parts.length + equip.length + types.length + (source !== "all" ? 1 : 0);
  const label =
    parts.length > 0 ? parts.join("·") : source === "favorite" ? "즐겨찾기" : "전체";

  if (all === undefined) {
    return <div className="empty">불러오는 중…</div>;
  }

  return (
    <div className="library">
      <div className="searchbar">
        <input
          className="input"
          placeholder="제목·메모 검색"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button
          className={`btn btn--filter ${activeFilterCount ? "btn--filter-on" : ""}`}
          onClick={() => setShowFilters((s) => !s)}
        >
          필터{activeFilterCount ? ` ${activeFilterCount}` : ""}
        </button>
      </div>

      <div className="segments">
        {(
          [
            ["all", "전체"],
            ["youtube", "유튜브"],
            ["instagram", "릴스"],
            ["favorite", "★ 즐겨찾기"],
          ] as [SourceFilter, string][]
        ).map(([val, txt]) => (
          <button
            key={val}
            className={`segment ${source === val ? "segment--on" : ""}`}
            onClick={() => setSource(val)}
          >
            {txt}
          </button>
        ))}
      </div>

      {showFilters && (
        <div className="filters">
          <div className="filters__group">
            <span className="filters__label">유형</span>
            <div className="chips">
              {CONTENT_TYPES.map((c) => (
                <button
                  key={c.value}
                  className={`chip ${types.includes(c.value) ? "chip--on" : ""}`}
                  onClick={() =>
                    setTypes((prev) =>
                      prev.includes(c.value)
                        ? prev.filter((x) => x !== c.value)
                        : [...prev, c.value]
                    )
                  }
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <div className="filters__group">
            <span className="filters__label">부위</span>
            <div className="chips">
              {BODY_PARTS.map((p) => (
                <button
                  key={p}
                  className={`chip ${parts.includes(p) ? "chip--on" : ""}`}
                  onClick={() => toggle(parts, p, setParts)}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="filters__group">
            <span className="filters__label">도구</span>
            <div className="chips">
              {EQUIPMENT.map((e) => (
                <button
                  key={e}
                  className={`chip ${equip.includes(e) ? "chip--on" : ""}`}
                  onClick={() => toggle(equip, e, setEquip)}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
          {activeFilterCount > 0 && (
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setParts([]);
                setEquip([]);
                setTypes([]);
                setSource("all");
              }}
            >
              필터 초기화
            </button>
          )}
        </div>
      )}

      <div className="library__meta">
        <span>{filtered.length}개</span>
        {filtered.length > 0 && (
          <div className="library__meta-actions">
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => onSaveAsRoutine(filtered)}
            >
              루틴으로 저장
            </button>
            <button
              className="btn btn--primary btn--sm"
              onClick={() => onStartWorkout(filtered, label)}
            >
              ▶ 이대로 운동 시작
            </button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="empty">
          {all.length === 0
            ? "아직 담은 영상이 없어요. + 버튼으로 링크를 담아보세요."
            : "조건에 맞는 영상이 없어요."}
        </div>
      ) : (
        <div className="cards">
          {filtered.map((c) => (
            <ClipCard
              key={c.id}
              clip={c}
              onFavorite={() => updateClip(c.id, { favorite: !c.favorite })}
              onEdit={() => onEdit(c)}
              onDelete={() => {
                if (confirm("이 영상을 삭제할까요?")) deleteClip(c.id);
              }}
              onPlayOne={() => onStartWorkout([c], c.title)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
