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
  // 이번 세션에서 완료한 항목(인덱스). 저장하지 않고 세션 동안만 유지.
  const [done, setDone] = useState<Set<number>>(new Set());
  const [showSummary, setShowSummary] = useState(false);
  const wake = useWakeLock();

  const clip = clips[i];
  const itemNote = notes?.[i];
  const isDone = done.has(i);
  const doneCount = done.size;

  function toggleDone() {
    const wasDone = done.has(i);
    const next = new Set(done);
    if (wasDone) next.delete(i);
    else next.add(i);
    setDone(next);
    // 완료로 표시하면: 다음으로 넘어가고, 마지막이면 요약을 띄운다
    if (!wasDone) {
      if (i < clips.length - 1) setI(i + 1);
      else setShowSummary(true);
    }
  }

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
            {doneCount > 0 && (
              <span className="workout__donecount"> · {doneCount} 완료</span>
            )}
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

      {clips.length > 1 && (
        <div className="workout__progress" aria-hidden>
          {clips.map((_, idx) => (
            <span
              key={idx}
              className={`wp ${done.has(idx) ? "wp--done" : ""} ${
                idx === i ? "wp--cur" : ""
              }`}
            />
          ))}
        </div>
      )}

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

      <div className="workout__done-row">
        <button
          className={`btn btn--check ${isDone ? "btn--check-on" : ""}`}
          onClick={toggleDone}
        >
          {isDone ? "✓ 완료됨" : "완료 체크"}
        </button>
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

      {showSummary && (
        <div className="timer-overlay" onClick={() => setShowSummary(false)}>
          <div className="timer summary" onClick={(e) => e.stopPropagation()}>
            <div className="summary__emoji">🎉</div>
            <div className="summary__title">수고했어요!</div>
            <div className="summary__count">
              {clips.length}개 중 <b>{doneCount}개</b> 완료
            </div>
            <div className="timer__controls">
              <button
                className="btn btn--ghost"
                onClick={() => setShowSummary(false)}
              >
                계속 보기
              </button>
              <button className="btn btn--primary" onClick={onExit}>
                운동 끝내기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
