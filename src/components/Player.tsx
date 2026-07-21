import { youtubeEmbed, instagramEmbed } from "../lib/parse";
import type { Clip } from "../types";

interface Props {
  clip: Clip;
  autoplay?: boolean;
  startSeconds?: number; // 유튜브 시작 지점(초) — 타임스탬프 북마크
}

/** 한 클립을 화면 안에서 재생. 유튜브는 임베드, 인스타는 임베드+앱열기 */
export default function Player({ clip, autoplay, startSeconds }: Props) {
  if (clip.source === "youtube" && clip.videoId) {
    return (
      <div className="player player--yt">
        <iframe
          src={youtubeEmbed(clip.videoId, autoplay, startSeconds)}
          title={clip.title}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  if (clip.source === "instagram" && clip.videoId) {
    return (
      <div className="player player--ig">
        <iframe
          src={instagramEmbed(clip.videoId)}
          title={clip.title}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
        />
        <a
          className="btn btn--open"
          href={clip.url}
          target="_blank"
          rel="noreferrer"
        >
          인스타 앱에서 열기 ↗
        </a>
      </div>
    );
  }

  return (
    <div className="player player--other">
      <a
        className="btn btn--open"
        href={clip.url}
        target="_blank"
        rel="noreferrer"
      >
        링크 열기 ↗
      </a>
    </div>
  );
}
