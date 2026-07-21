import { useEffect, useRef, useState } from "react";
import {
  BODY_PARTS,
  EQUIPMENT,
  DIFFICULTY,
  CONTENT_TYPES,
} from "../lib/tags";
import { parseLink, fetchMeta } from "../lib/parse";
import { addClip, updateClip, newId } from "../lib/db";
import { fileToCover } from "../lib/image";
import { parseTime, formatTime } from "../lib/time";
import type { Bookmark, Clip, ContentType } from "../types";
import TagPicker from "./TagPicker";

interface Props {
  initialUrl?: string;
  editClip?: Clip; // 있으면 편집 모드
  onDone: () => void;
}

export default function AddForm({ initialUrl = "", editClip, onDone }: Props) {
  const editing = !!editClip;
  const [url, setUrl] = useState(editClip?.url ?? initialUrl);
  const [title, setTitle] = useState(editClip?.title ?? "");
  const [author, setAuthor] = useState(editClip?.author ?? "");
  const [thumbnail, setThumbnail] = useState<string | undefined>(
    editClip?.thumbnail
  );
  const [coverImage, setCoverImage] = useState<string | undefined>(
    editClip?.coverImage
  );
  const [contentType, setContentType] = useState<ContentType | undefined>(
    editClip?.contentType
  );
  const [exerciseName, setExerciseName] = useState(editClip?.exerciseName ?? "");
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(
    editClip?.bookmarks ?? []
  );
  const [bmLabel, setBmLabel] = useState("");
  const [bmTime, setBmTime] = useState("");
  const [bodyParts, setBodyParts] = useState<string[]>(
    editClip?.bodyParts ?? []
  );
  const [equipment, setEquipment] = useState<string[]>(
    editClip?.equipment ?? []
  );
  const [difficulty, setDifficulty] = useState<string[]>(
    editClip?.difficulty ? [editClip.difficulty] : []
  );
  const [memo, setMemo] = useState(editClip?.memo ?? "");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imgBusy, setImgBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const parsed = url.trim() ? parseLink(url) : null;

  // URL 이 바뀌면 제목/썸네일 자동 조회 (유튜브). 편집 모드에선 자동 조회 생략.
  useEffect(() => {
    if (editing) return;
    if (!parsed || parsed.source === "other") {
      setThumbnail(undefined);
      return;
    }
    setThumbnail(parsed.thumbnail);
    let cancelled = false;
    if (parsed.source === "youtube") {
      setLoading(true);
      fetchMeta(parsed)
        .then((meta) => {
          if (cancelled) return;
          if (meta.title && !title) setTitle(meta.title);
          if (meta.author && !author) setAuthor(meta.author);
          if (meta.thumbnail) setThumbnail(meta.thumbnail);
        })
        .finally(() => !cancelled && setLoading(false));
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // 같은 파일 재선택 허용
    if (!file) return;
    setImgBusy(true);
    try {
      setCoverImage(await fileToCover(file));
    } catch {
      alert("이미지를 불러오지 못했어요. 다른 사진으로 시도해 주세요.");
    } finally {
      setImgBusy(false);
    }
  }

  function addBookmark() {
    const seconds = parseTime(bmTime);
    if (seconds === null) {
      alert("시간을 0:45 또는 1:23 형식(분:초)으로 입력해 주세요.");
      return;
    }
    const label = bmLabel.trim() || formatTime(seconds);
    setBookmarks((prev) =>
      [...prev, { label, seconds }].sort((a, b) => a.seconds - b.seconds)
    );
    setBmLabel("");
    setBmTime("");
  }

  async function save() {
    if (!parsed) return;
    setSaving(true);
    const fields = {
      url: parsed.cleanUrl,
      source: parsed.source,
      videoId: parsed.videoId,
      title: title.trim() || parsed.cleanUrl,
      author: author.trim() || undefined,
      thumbnail,
      coverImage,
      contentType,
      exerciseName: exerciseName.trim() || undefined,
      bookmarks: bookmarks.length ? bookmarks : undefined,
      bodyParts,
      equipment,
      difficulty: difficulty[0],
      memo: memo.trim() || undefined,
    };

    if (editing && editClip) {
      await updateClip(editClip.id, fields);
    } else {
      const clip: Clip = {
        id: newId(),
        favorite: false,
        createdAt: Date.now(),
        watchCount: 0,
        ...fields,
      };
      await addClip(clip);
    }
    onDone();
  }

  const sourceLabel =
    parsed?.source === "youtube"
      ? "▶ 유튜브"
      : parsed?.source === "instagram"
      ? "◈ 인스타 릴스"
      : parsed
      ? "링크"
      : "";

  // 릴스는 썸네일 자동이 안 되니 커버 이미지를 특히 권장
  const suggestCover = parsed?.source === "instagram" && !coverImage;

  return (
    <div className="form">
      <label className="field">
        <span className="field__label">링크 붙여넣기</span>
        <input
          className="input"
          type="url"
          inputMode="url"
          placeholder="유튜브 / 인스타 릴스 주소"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          autoFocus={!initialUrl && !editing}
        />
      </label>

      {parsed && (
        <div className="preview">
          <span className={`badge badge--${parsed.source} badge--inline`}>
            {sourceLabel}
          </span>
          {(coverImage || thumbnail) && (
            <img
              className="preview__thumb"
              src={coverImage || thumbnail}
              alt=""
            />
          )}
          {parsed.source === "instagram" && (
            <p className="hint">
              인스타는 제목·썸네일 자동 조회가 안 돼요. 릴스 캡쳐를 커버로
              넣어두면 목록에서 한눈에 알아볼 수 있어요.
            </p>
          )}
          {loading && <p className="hint">제목 불러오는 중…</p>}
        </div>
      )}

      {/* 커버 이미지 첨부 (주로 릴스) */}
      <div className="field">
        <span className="field__label">커버 이미지 (선택)</span>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={onPickImage}
        />
        <div className="cover">
          {coverImage ? (
            <div className="cover__preview">
              <img src={coverImage} alt="커버" />
              <div className="cover__actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => fileRef.current?.click()}
                >
                  변경
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setCoverImage(undefined)}
                >
                  제거
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className={`cover__add ${suggestCover ? "cover__add--hi" : ""}`}
              onClick={() => fileRef.current?.click()}
              disabled={imgBusy}
            >
              {imgBusy ? "불러오는 중…" : "＋ 사진에서 이미지 추가"}
            </button>
          )}
        </div>
      </div>

      <label className="field">
        <span className="field__label">제목 / 메모용 이름</span>
        <input
          className="input"
          placeholder="예: 무릎 안 아픈 하체 루틴"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>

      {/* 콘텐츠 유형 */}
      <div className="tagpicker">
        <div className="tagpicker__label">콘텐츠 유형</div>
        <div className="chips">
          {CONTENT_TYPES.map((c) => (
            <button
              type="button"
              key={c.value}
              className={`chip ${contentType === c.value ? "chip--on" : ""}`}
              onClick={() =>
                setContentType((prev) =>
                  prev === c.value ? undefined : c.value
                )
              }
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span className="field__label">핵심 동작 이름 (선택)</span>
        <input
          className="input"
          placeholder="예: B-stance RDL, 힙 어브덕션"
          value={exerciseName}
          onChange={(e) => setExerciseName(e.target.value)}
        />
      </label>

      {parsed?.source === "youtube" && (
        <div className="field">
          <span className="field__label">
            타임스탬프 북마크 (선택) — 그 지점부터 재생
          </span>
          {bookmarks.length > 0 && (
            <div className="chips" style={{ marginBottom: 8 }}>
              {bookmarks.map((b, idx) => (
                <span key={idx} className="chip chip--bm">
                  {formatTime(b.seconds)} · {b.label}
                  <button
                    type="button"
                    className="chip__x"
                    aria-label="북마크 제거"
                    onClick={() =>
                      setBookmarks((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="bm-add">
            <input
              className="input input--sm bm-add__time"
              placeholder="0:45"
              inputMode="numeric"
              value={bmTime}
              onChange={(e) => setBmTime(e.target.value)}
            />
            <input
              className="input input--sm bm-add__label"
              placeholder="설명 (예: 자세 설명)"
              value={bmLabel}
              onChange={(e) => setBmLabel(e.target.value)}
            />
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={addBookmark}
            >
              추가
            </button>
          </div>
        </div>
      )}

      <TagPicker
        label="운동 부위"
        options={BODY_PARTS}
        selected={bodyParts}
        onChange={setBodyParts}
      />
      <TagPicker
        label="도구"
        options={EQUIPMENT}
        selected={equipment}
        onChange={setEquipment}
      />
      <TagPicker
        label="난이도"
        options={DIFFICULTY}
        selected={difficulty}
        onChange={setDifficulty}
        single
      />

      <label className="field">
        <span className="field__label">메모 (선택)</span>
        <textarea
          className="input"
          rows={2}
          placeholder="자세 포인트, 세트 수 등"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
        />
      </label>

      <div className="form__actions">
        <button className="btn btn--ghost" onClick={onDone}>
          취소
        </button>
        <button
          className="btn btn--primary"
          disabled={!parsed || saving}
          onClick={save}
        >
          {saving ? "저장 중…" : editing ? "저장" : "담기"}
        </button>
      </div>
    </div>
  );
}
