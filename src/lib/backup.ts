import { db } from "./db";
import type { Clip, ContentType, Routine } from "../types";

interface BackupFile {
  app: string;
  version: number;
  exportedAt: number;
  clips: Clip[];
  routines: Routine[];
}

const CONTENT_TYPE_VALUES = ["follow", "reference", "knowledge"];

/** 전체 데이터를 JSON 문자열로 내보내기 */
export async function exportBackup(): Promise<string> {
  const [clips, routines] = await Promise.all([
    db.clips.toArray(),
    db.routines.toArray(),
  ]);
  const payload: BackupFile = {
    app: "workout-clip",
    version: 1,
    exportedAt: Date.now(),
    clips,
    routines,
  };
  return JSON.stringify(payload, null, 2);
}

/** 브라우저에서 JSON 파일로 다운로드 */
export function downloadBackup(json: string) {
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `운동클립-백업-${fileStamp()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * JSON 백업을 가져와 병합(id 기준 덮어쓰기).
 * 형식이 어긋난 항목은 건너뛰고 개수를 돌려준다.
 */
export async function importBackup(
  json: string
): Promise<{ clips: number; routines: number; skipped: number }> {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error("JSON 파일이 아니거나 내용이 손상됐어요.");
  }
  const obj = (data ?? {}) as Record<string, unknown>;
  const rawClips = Array.isArray(obj.clips) ? obj.clips : [];
  const rawRoutines = Array.isArray(obj.routines) ? obj.routines : [];

  let skipped = 0;
  const clips: Clip[] = [];
  for (const c of rawClips) {
    const n = normalizeClip(c);
    if (n) clips.push(n);
    else skipped++;
  }
  const routines: Routine[] = [];
  for (const r of rawRoutines) {
    const n = normalizeRoutine(r);
    if (n) routines.push(n);
    else skipped++;
  }

  if (clips.length) await db.clips.bulkPut(clips);
  if (routines.length) await db.routines.bulkPut(routines);
  return { clips: clips.length, routines: routines.length, skipped };
}

function fileStamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(
    d.getHours()
  )}${p(d.getMinutes())}`;
}

function str(v: unknown): string | undefined {
  return typeof v === "string" ? v : undefined;
}

function normalizeClip(raw: unknown): Clip | null {
  const c = raw as Record<string, unknown>;
  if (!c || typeof c.id !== "string") return null;
  if (c.source !== "youtube" && c.source !== "instagram" && c.source !== "other")
    return null;

  const bookmarks = Array.isArray(c.bookmarks)
    ? c.bookmarks
        .map((b) => b as Record<string, unknown>)
        .filter((b) => b && typeof b.seconds === "number")
        .map((b) => ({
          label: str(b.label) ?? "",
          seconds: Math.floor(b.seconds as number),
        }))
    : undefined;

  return {
    id: c.id,
    url: str(c.url) ?? "",
    source: c.source,
    videoId: str(c.videoId),
    title: str(c.title) || str(c.url) || "(제목 없음)",
    author: str(c.author),
    thumbnail: str(c.thumbnail),
    coverImage: str(c.coverImage),
    contentType: CONTENT_TYPE_VALUES.includes(c.contentType as string)
      ? (c.contentType as ContentType)
      : undefined,
    exerciseName: str(c.exerciseName),
    bookmarks: bookmarks && bookmarks.length ? bookmarks : undefined,
    bodyParts: Array.isArray(c.bodyParts)
      ? (c.bodyParts.filter((x) => typeof x === "string") as string[])
      : [],
    equipment: Array.isArray(c.equipment)
      ? (c.equipment.filter((x) => typeof x === "string") as string[])
      : [],
    difficulty: str(c.difficulty),
    memo: str(c.memo),
    favorite: !!c.favorite,
    createdAt: typeof c.createdAt === "number" ? c.createdAt : Date.now(),
    lastWatchedAt:
      typeof c.lastWatchedAt === "number" ? c.lastWatchedAt : undefined,
    watchCount: typeof c.watchCount === "number" ? c.watchCount : 0,
  };
}

function normalizeRoutine(raw: unknown): Routine | null {
  const r = raw as Record<string, unknown>;
  if (!r || typeof r.id !== "string" || !Array.isArray(r.items)) return null;
  const items = r.items
    .map((it) => it as Record<string, unknown>)
    .filter((it) => it && typeof it.clipId === "string")
    .map((it) => ({ clipId: it.clipId as string, note: str(it.note) }));
  return {
    id: r.id,
    name: str(r.name) || "루틴",
    items,
    createdAt: typeof r.createdAt === "number" ? r.createdAt : Date.now(),
    lastUsedAt: typeof r.lastUsedAt === "number" ? r.lastUsedAt : undefined,
  };
}
