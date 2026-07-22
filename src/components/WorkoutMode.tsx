import { useEffect, useState } from "react";
import type { Clip } from "../types";
import { markWatched, addWorkoutLog, newId } from "../lib/db";
import { contentTypeLabel } from "../lib/tags";
import { formatTime } from "../lib/time";
import { useWakeLock } from "../lib/useWakeLock";
import Player from "./Player";
import RestTimer from "./RestTimer";
import QuickSearch from "./QuickSearch";
import type { Bookmark } from "../types";

interface Props {
  clips: Clip[];
  label: string;
  notes?: (string | undefined)[]; // 루틴 항목별 메모 (clips 와 같은 순서)
  routineId?: string; // 루틴에서 시작한 경우 — 기록에 남김
  onExit: () => void;
}

export default function WorkoutMode({
  clips,
  label,
  notes,
  routineId,
  onExit,
}: Props) {
  const [i, setI] = useState(0);
  const [showTimer, setShowTimer] = useState(false);
  // 이번 세션에서 완료한 항목(인덱스). 저장하지 않고 세션 동안만 유지.
  const [done, setDone] = useState<Set<number>>(new Set());
  const [showSummary, setShowSummary] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [refClip, setRefClip] = useState<Clip | null>(null); // 즉석 참고 중인 클립
  const [startAt, setStartAt] = useState<number | undefined>(); // 현재 클립 시작 지점
  const [refStartAt, setRefStartAt] = useState<number | undefined>();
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

  // 운동 종료: 완료한 게 있으면 기록을 남기고 나간다
  function finish() {
    if (done.size > 0) {
      const doneClipIds = Array.from(
        new Set(
          [...done]
            .map((idx) => clips[idx]?.id)
            .filter((id): id is string => !!id)
        )
      );
      addWorkoutLog({
        id: newId(),
        routineId,
        label,
        doneClipIds,
        totalCount: clips.length,
        date: Date.now(),
      });
    }
    onExit();
  }

  // 즉석 참고: 루틴 위치(i)는 그대로 두고 선택한 클립만 잠깐 재생
  function pickReference(c: Clip) {
    setShowSearch(false);
    setRefStartAt(undefined);
    setRefClip(c);
    markWatched(c.id);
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

  // 클립이 바뀌면 시작 지점 초기화 (처음부터)
  useEffect(() => {
    setStartAt(undefined);
  }, [i]);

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
        <button className="iconbtn iconbtn--lg" onClick={finish} aria-label="닫기">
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
        <div className="workout__top-right">
          <button
            className="iconbtn iconbtn--lg"
            onClick={() => setShowSearch(true)}
            aria-label="즉석 참고 검색"
            title="즉석 참고 검색"
          >
            🔍
          </button>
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
        </div>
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

      <Player
        key={`${clip.id}:${startAt ?? 0}`}
        clip={clip}
        autoplay
        startSeconds={startAt}
      />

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
        <BookmarkChips
          bookmarks={clip.bookmarks}
          active={startAt}
          onPick={setStartAt}
        />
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

      {showSearch && (
        <QuickSearch
          onPick={pickReference}
          onClose={() => setShowSearch(false)}
        />
      )}

      {refClip && (
        <div className="workout workout--ref">
          <header className="workout__top workout__top--ref">
            <button
              className="btn btn--primary btn--sm"
              onClick={() => setRefClip(null)}
            >
              ← 루틴으로 돌아가기
            </button>
            <span className="workout__ref-tag">🔍 즉석 참고</span>
          </header>

          <Player
            key={`${refClip.id}:${refStartAt ?? 0}`}
            clip={refClip}
            autoplay
            startSeconds={refStartAt}
          />

          <div className="workout__info">
            {(refClip.exerciseName || contentTypeLabel(refClip.contentType)) && (
              <div className="workout__meta-row">
                {contentTypeLabel(refClip.contentType) && (
                  <span className="card__type card__type--static">
                    {contentTypeLabel(refClip.contentType)}
                  </span>
                )}
                {refClip.exerciseName && (
                  <span className="workout__exercise">
                    {refClip.exerciseName}
                  </span>
                )}
              </div>
            )}
            <h2 className="workout__title">{refClip.title}</h2>
            <BookmarkChips
              bookmarks={refClip.bookmarks}
              active={refStartAt}
              onPick={setRefStartAt}
            />
            {refClip.memo && <p className="workout__memo">📝 {refClip.memo}</p>}
            <div className="workout__tags">
              {[...refClip.bodyParts, ...refClip.equipment, refClip.difficulty]
                .filter(Boolean)
                .map((t) => (
                  <span key={t} className="tag">
                    {t}
                  </span>
                ))}
            </div>
          </div>
        </div>
      )}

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
              <button className="btn btn--primary" onClick={finish}>
                운동 끝내기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** 타임스탬프 북마크 칩 — 탭하면 그 지점부터 재생 */
function BookmarkChips({
  bookmarks,
  active,
  onPick,
}: {
  bookmarks?: Bookmark[];
  active?: number;
  onPick: (seconds: number | undefined) => void;
}) {
  if (!bookmarks || bookmarks.length === 0) return null;
  return (
    <div className="workout__bookmarks">
      <button
        className={`chip chip--bm-play ${active === undefined ? "chip--on" : ""}`}
        onClick={() => onPick(undefined)}
      >
        ⏮ 처음
      </button>
      {bookmarks.map((b, idx) => (
        <button
          key={idx}
          className={`chip chip--bm-play ${active === b.seconds ? "chip--on" : ""}`}
          onClick={() => onPick(b.seconds)}
        >
          {formatTime(b.seconds)} · {b.label}
        </button>
      ))}
    </div>
  );
}
