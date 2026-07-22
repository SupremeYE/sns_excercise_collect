const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 타임스탬프 → "7월 22일 (수) 오후 3:04" */
export function formatDateTime(ts: number): string {
  const d = new Date(ts);
  const wd = WEEKDAYS[d.getDay()];
  const h24 = d.getHours();
  const ampm = h24 < 12 ? "오전" : "오후";
  const h12 = h24 % 12 || 12;
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${wd}) ${ampm} ${h12}:${mm}`;
}

/** 초 → "m:ss" 또는 "h:mm:ss" */
export function formatTime(total: number): string {
  const s = Math.max(0, Math.floor(total));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const ss = String(sec).padStart(2, "0");
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${ss}`;
  return `${m}:${ss}`;
}

/**
 * "1:23" / "0:45" / "83" / "1:02:03" 같은 입력을 초로 파싱.
 * 형식이 맞지 않으면 null.
 */
export function parseTime(input: string): number | null {
  const t = input.trim();
  if (!t) return null;
  if (/^\d+$/.test(t)) return parseInt(t, 10); // 순수 초
  const parts = t.split(":");
  if (parts.length < 2 || parts.length > 3) return null;
  if (!parts.every((p) => /^\d+$/.test(p))) return null;
  const nums = parts.map((p) => parseInt(p, 10));
  if (nums.length === 2) {
    const [m, s] = nums;
    if (s >= 60) return null;
    return m * 60 + s;
  }
  const [h, m, s] = nums;
  if (m >= 60 || s >= 60) return null;
  return h * 3600 + m * 60 + s;
}
