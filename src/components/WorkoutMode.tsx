import { useEffect, useState } from "react";
import type { Clip } from "../types";
import { markWatched } from "../lib/db";
import { contentTypeLabel } from "../lib/tags";
import { useWakeLock } from "../lib/useWakeLock";
import Player from "./Player";
import RestTimer from "./RestTimer";

interface Props {
  clips: Clip[];
  label: string;
  notes?: (string | undefined)[]; // 루틴 항목별 메모 (clips 와 같은 순서)
  onExit: () => void;
}

export default function WorkoutMode({ clips, label, notes, onExit }: Props) {
  const [i, setI] = useState(0);
  const [showTimer, setShowTimer] = useState(false);
  const wake = useWakeLock();

  const clip = clips[i];
  const itemNote = notes?.[i];

  // 운동 모드 진입 시 화면 꺼짐 방지
  useEffect(() => {
    wake.request();
    return () => void wake.release();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 현재 클립 시청 기록
  useEffect(() => {
    if (clip) markWatched(clip.id);
  }, [clip]);

  if (!clip) {
    return (
      <div className="workout">
        <div className="empty">재생할 영상이 없어요.</div>
        <button className="btn btn--primary" onClick={onExit}>
          나가기
        </button>
      </div>
    );
  }

  const atFirst = i === 0;
  const atLast = i === clips.length - 1;

  return (
    <div className="workout">
      <header className="workout__top">
        <button className="iconbtn iconbtn--lg" onClick={onExit} aria-label="닫기">
          ✕
        </button>
        <div className="workout__label">
          <span className="workout__count">
            {i + 1} / {clips.length}
          </span>
          <span className="workout__filter">{label}</span>
        </div>
        <button
          className={`iconbtn iconbtn--lg ${wake.active ? "iconbtn--on" : ""}`}
          onClick={() => (wake.active ? wake.release() : wake.request())}
          aria-label="화면 켜짐 유지"
          title={
            wake.supported
              ? "화면 꺼짐 방지"
              : "이 브라우저는 화면 켜짐 유지를 지원하지 않아요"
          }
        >
          {wake.active ? "☀" : "☾"}
        </button>
      </header>

      <Player key={clip.id} clip={clip} autoplay />

      <div className="workout__info">
        {(clip.exerciseName || contentTypeLabel(clip.contentType)) && (
          <div className="workout__meta-row">
            {contentTypeLabel(clip.contentType) && (
              <span className="card__type card__type--static">
                {contentTypeLabel(clip.contentType)}
              </span>
            )}
            {clip.exerciseName && (
              <span className="workout__exercise">{clip.exerciseName}</span>
            )}
          </div>
        )}
        <h2 className="workout__title">{clip.title}</h2>
        {itemNote && <p className="workout__memo workout__memo--set">🎯 {itemNote}</p>}
        {clip.memo && <p className="workout__memo">📝 {clip.memo}</p>}
        <div className="workout__tags">
          {[...clip.bodyParts, ...clip.equipment, clip.difficulty]
            .filter(Boolean)
            .map((t) => (
              <span key={t} className="tag">
                {t}
              </span>
            ))}
        </div>
      </div>

      <nav className="workout__nav">
        <button
          className="btn btn--nav"
          disabled={atFirst}
          onClick={() => setI((v) => Math.max(0, v - 1))}
        >
          ← 이전
        </button>
        <button
          className="btn btn--nav btn--timer"
          onClick={() => setShowTimer(true)}
        >
          ⏱ 휴식
        </button>
        <button
          className="btn btn--nav"
          disabled={atLast}
          onClick={() => setI((v) => Math.min(clips.length - 1, v + 1))}
        >
          다음 →
        </button>
      </nav>

      {showTimer && <RestTimer onClose={() => setShowTimer(false)} />}
    </div>
  );
}
