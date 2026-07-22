import Dexie, { type Table } from "dexie";
import type { Clip, Routine, WorkoutLog } from "../types";

export class WorkoutDB extends Dexie {
  clips!: Table<Clip, string>;
  routines!: Table<Routine, string>;
  logs!: Table<WorkoutLog, string>;

  constructor() {
    super("workout-library");
    this.version(1).stores({
      // 인덱스: id(PK), createdAt, source, *multiEntry 태그
      clips: "id, createdAt, source, favorite, *bodyParts, *equipment",
    });
    // v2: 콘텐츠 유형 인덱스 추가 (exerciseName·coverImage 는 비인덱스라 스키마 변경 불필요)
    this.version(2).stores({
      clips:
        "id, createdAt, source, favorite, contentType, *bodyParts, *equipment",
    });
    // v3: 루틴 테이블 추가 (items 는 비인덱스 배열)
    this.version(3).stores({
      routines: "id, createdAt, lastUsedAt",
    });
    // v4: 운동 기록 테이블 추가
    this.version(4).stores({
      logs: "id, date, routineId",
    });
  }
}

export const db = new WorkoutDB();

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

export async function addClip(clip: Clip) {
  await db.clips.add(clip);
}

export async function updateClip(id: string, changes: Partial<Clip>) {
  await db.clips.update(id, changes);
}

export async function deleteClip(id: string) {
  await db.clips.delete(id);
}

export async function markWatched(id: string) {
  const clip = await db.clips.get(id);
  if (!clip) return;
  await db.clips.update(id, {
    lastWatchedAt: Date.now(),
    watchCount: (clip.watchCount ?? 0) + 1,
  });
}

// ---- 루틴 ----
export async function addRoutine(r: Routine) {
  await db.routines.add(r);
}

export async function updateRoutine(id: string, changes: Partial<Routine>) {
  await db.routines.update(id, changes);
}

export async function deleteRoutine(id: string) {
  await db.routines.delete(id);
}

export async function touchRoutine(id: string) {
  await db.routines.update(id, { lastUsedAt: Date.now() });
}

// ---- 운동 기록 ----
export async function addWorkoutLog(log: WorkoutLog) {
  await db.logs.add(log);
}

export async function deleteWorkoutLog(id: string) {
  await db.logs.delete(id);
}
