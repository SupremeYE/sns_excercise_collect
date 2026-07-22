export type Source = "youtube" | "instagram" | "other";

/** 콘텐츠 유형 — 영상마다 소비 방식이 다르다 (PRD 2장) */
export type ContentType = "follow" | "reference" | "knowledge";

/** 타임스탬프 북마크 — 긴 영상에서 특정 지점(초)부터 재생 (주로 유튜브) */
export interface Bookmark {
  label: string;
  seconds: number;
}

export interface Clip {
  id: string;
  url: string;
  source: Source;
  videoId?: string; // YouTube video/shorts id
  title: string;
  author?: string;
  thumbnail?: string; // 자동 조회 썸네일(유튜브)
  coverImage?: string; // 직접 첨부한 커버 이미지(dataURL, 주로 릴스). 로컬 저장
  contentType?: ContentType; // 따라하기 / 동작 참고 / 지식·팁
  exerciseName?: string; // 핵심 동작 이름 (예: "B-stance RDL") — 검색·즉석참고용
  bookmarks?: Bookmark[]; // 타임스탬프 북마크 (그 지점부터 재생)
  bodyParts: string[]; // 운동 부위
  equipment: string[]; // 도구
  difficulty?: string; // 난이도
  memo?: string;
  favorite: boolean;
  createdAt: number;
  lastWatchedAt?: number;
  watchCount: number;
}

/** 루틴 항목 — 클립 참조 + 항목별 메모(예: "3세트 12회") */
export interface RoutineItem {
  clipId: string;
  note?: string;
}

/** 내가 만든 순서 있는 묶음. items 배열 순서 = 운동 순서 */
export interface Routine {
  id: string;
  name: string;
  items: RoutineItem[];
  createdAt: number;
  lastUsedAt?: number;
}

/** 운동 완료 기록 — 세션에서 ✓ 체크한 것들을 저장 */
export interface WorkoutLog {
  id: string;
  routineId?: string; // 루틴에서 시작한 경우
  label: string; // 그때의 루틴/필터 이름
  doneClipIds: string[]; // 완료한 클립 id
  totalCount: number; // 그 세션의 전체 개수
  date: number;
}

export type View =
  | "library"
  | "routines"
  | "history"
  | "add"
  | "routineEdit"
  | "settings"
  | "workout";
