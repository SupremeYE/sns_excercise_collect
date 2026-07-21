import { useEffect, useState } from "react";
import { BODY_PARTS, EQUIPMENT, DIFFICULTY } from "../lib/tags";
import { parseLink, fetchMeta } from "../lib/parse";
import { addClip, newId } from "../lib/db";
import type { Clip } from "../types";
import TagPicker from "./TagPicker";

interface Props {
  initialUrl?: string;
  onDone: () => void;
}

export default function AddForm({ initialUrl = "", onDone }: Props) {
  const [url, setUrl] = useState(initialUrl);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [thumbnail, setThumbnail] = useState<string | undefined>();
  const [bodyParts, setBodyParts] = useState<string[]>([]);
  const [equipment, setEquipment] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState<string[]>([]);
  const [memo, setMemo] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const parsed = url.trim() ? parseLink(url) : null;

  // URL 이 바뀌면 제목/썸네일 자동 조회 (유튜브)
  useEffect(() => {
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

  async function save() {
    if (!parsed) return;
    setSaving(true);
    const clip: Clip = {
      id: newId(),
      url: parsed.cleanUrl,
      source: parsed.source,
      videoId: parsed.videoId,
      title: title.trim() || parsed.cleanUrl,
      author: author.trim() || undefined,
      thumbnail,
      bodyParts,
      equipment,
      difficulty: difficulty[0],
      memo: memo.trim() || undefined,
      favorite: false,
      createdAt: Date.now(),
      watchCount: 0,
    };
    await addClip(clip);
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
          autoFocus={!initialUrl}
        />
      </label>

      {parsed && (
        <div className="preview">
          <span className={`badge badge--${parsed.source}`}>{sourceLabel}</span>
          {thumbnail && (
            <img className="preview__thumb" src={thumbnail} alt="" />
          )}
          {parsed.source === "instagram" && (
            <p className="hint">
              인스타는 제목·썸네일 자동 조회가 안 돼요. 제목만 적어두면 나중에
              찾기 쉬워요.
            </p>
          )}
          {loading && <p className="hint">제목 불러오는 중…</p>}
        </div>
      )}

      <label className="field">
        <span className="field__label">제목 / 메모용 이름</span>
        <input
          className="input"
          placeholder="예: 무릎 안 아픈 하체 루틴"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>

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
          {saving ? "저장 중…" : "담기"}
        </button>
      </div>
    </div>
  );
}
