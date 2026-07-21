// 운동 콘텐츠 분류 태그 정의

export const BODY_PARTS = [
  "가슴",
  "등",
  "어깨",
  "팔",
  "코어/복근",
  "하체/엉덩이",
  "전신",
  "스트레칭/모빌리티",
  "유산소",
] as const;

export const EQUIPMENT = [
  "맨몸",
  "덤벨",
  "바벨",
  "케틀벨",
  "밴드",
  "머신",
  "폼롤러",
  "매트",
] as const;

export const DIFFICULTY = ["초급", "중급", "고급"] as const;

// 콘텐츠 유형 — value 는 저장값(Clip.contentType), label 은 화면 표기
export const CONTENT_TYPES = [
  { value: "follow", label: "따라하기" },
  { value: "reference", label: "동작 참고" },
  { value: "knowledge", label: "지식·팁" },
] as const;

/** contentType 값 → 표기 라벨 */
export function contentTypeLabel(v?: string): string | undefined {
  return CONTENT_TYPES.find((c) => c.value === v)?.label;
}
