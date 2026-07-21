import type { Clip } from "../types";

interface Props {
  clip: Clip;
  onFavorite: () => void;
  onDelete: () => void;
  onPlayOne: () => void;
}

export default function ClipCard({
  clip,
  onFavorite,
  onDelete,
  onPlayOne,
}: Props) {
  const tags = [...clip.bodyParts, ...clip.equipment];
  if (clip.difficulty) tags.push(clip.difficulty);

  return (
    <div className="card">
      <button className="card__thumb" onClick={onPlayOne}>
        {clip.thumbnail ? (
          <img src={clip.thumbnail} alt="" loading="lazy" />
        ) : (
          <div className="card__thumb-ph">
            {clip.source === "instagram" ? "◈" : "▶"}
          </div>
        )}
        <span className={`badge badge--${clip.source}`}>
          {clip.source === "youtube"
            ? "YT"
            : clip.source === "instagram"
            ? "IG"
            : "링크"}
        </span>
        <span className="card__play">▶</span>
      </button>

      <div className="card__body">
        <div className="card__title">{clip.title}</div>
        {tags.length > 0 && (
          <div className="card__tags">
            {tags.map((t) => (
              <span key={t} className="tag">
                {t}
              </span>
            ))}
          </div>
        )}
        {clip.memo && <div className="card__memo">{clip.memo}</div>}
        <div className="card__actions">
          <button
            className={`iconbtn ${clip.favorite ? "iconbtn--on" : ""}`}
            onClick={onFavorite}
            aria-label="즐겨찾기"
          >
            {clip.favorite ? "★" : "☆"}
          </button>
          <button className="iconbtn" onClick={onDelete} aria-label="삭제">
            🗑
          </button>
        </div>
      </div>
    </div>
  );
}
