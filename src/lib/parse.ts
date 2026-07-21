import type { Source } from "../types";

export interface ParsedLink {
  source: Source;
  videoId?: string;
  cleanUrl: string;
  thumbnail?: string;
}

/** URL에서 플랫폼/영상ID/썸네일을 추출 */
export function parseLink(raw: string): ParsedLink {
  const url = raw.trim();
  let u: URL | null = null;
  try {
    u = new URL(url);
  } catch {
    return { source: "other", cleanUrl: url };
  }

  const host = u.hostname.replace(/^www\./, "");

  // --- YouTube ---
  if (host === "youtu.be") {
    const id = u.pathname.slice(1).split("/")[0];
    if (id) return youtube(id);
  }
  if (host.endsWith("youtube.com")) {
    // watch?v=ID
    const v = u.searchParams.get("v");
    if (v) return youtube(v);
    // /shorts/ID  또는  /embed/ID  또는 /live/ID
    const m = u.pathname.match(/\/(shorts|embed|live)\/([\w-]+)/);
    if (m) return youtube(m[2]);
  }

  // --- Instagram ---
  if (host.endsWith("instagram.com")) {
    const m = u.pathname.match(/\/(reel|reels|p|tv)\/([\w-]+)/);
    if (m) {
      const code = m[2];
      // reels -> reel 로 정규화
      const cleanUrl = `https://www.instagram.com/reel/${code}/`;
      return { source: "instagram", videoId: code, cleanUrl };
    }
    return { source: "instagram", cleanUrl: url };
  }

  return { source: "other", cleanUrl: url };
}

function youtube(id: string): ParsedLink {
  return {
    source: "youtube",
    videoId: id,
    cleanUrl: `https://www.youtube.com/watch?v=${id}`,
    thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  };
}

/** YouTube 임베드 URL (자동재생·인라인재생·시작지점 옵션 포함) */
export function youtubeEmbed(
  id: string,
  autoplay = false,
  startSeconds?: number
): string {
  const params = new URLSearchParams({
    rel: "0",
    playsinline: "1",
    modestbranding: "1",
  });
  if (autoplay) params.set("autoplay", "1");
  if (startSeconds && startSeconds > 0)
    params.set("start", String(Math.floor(startSeconds)));
  return `https://www.youtube.com/embed/${id}?${params.toString()}`;
}

/** Instagram 임베드 URL (공개 게시물만 렌더됨) */
export function instagramEmbed(code: string): string {
  return `https://www.instagram.com/reel/${code}/embed/`;
}

/**
 * 붙여넣은 URL의 제목/썸네일/작성자를 가져온다.
 * YouTube 는 oEmbed(API키 불필요, CORS 허용)로 자동 채움.
 * Instagram 은 공식 토큰이 없으면 메타 조회 불가 → 수동 입력.
 */
export async function fetchMeta(
  parsed: ParsedLink
): Promise<{ title?: string; author?: string; thumbnail?: string }> {
  if (parsed.source === "youtube" && parsed.videoId) {
    try {
      const res = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(
          parsed.cleanUrl
        )}&format=json`
      );
      if (res.ok) {
        const data = await res.json();
        return {
          title: data.title,
          author: data.author_name,
          thumbnail: data.thumbnail_url || parsed.thumbnail,
        };
      }
    } catch {
      /* 네트워크/CORS 실패 시 조용히 무시 */
    }
    return { thumbnail: parsed.thumbnail };
  }
  return {};
}
