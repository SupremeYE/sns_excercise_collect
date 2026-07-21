export type Source = "youtube" | "instagram" | "other";

export interface Clip {
  id: string;
  url: string;
  source: Source;
  videoId?: string; // YouTube video/shorts id
  title: string;
  author?: string;
  thumbnail?: string;
  bodyParts: string[]; // 운동 부위
  equipment: string[]; // 도구
  difficulty?: string; // 난이도
  memo?: string;
  favorite: boolean;
  createdAt: number;
  lastWatchedAt?: number;
  watchCount: number;
}

export type View = "library" | "add" | "workout";
