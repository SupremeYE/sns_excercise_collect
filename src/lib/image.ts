/**
 * 첨부 이미지(주로 릴스 캡쳐)를 IndexedDB 저장용으로 축소.
 * 원본 스샷은 2~3MB라 그대로 담으면 무거워서, 긴 변 기준으로 리사이즈하고
 * JPEG 로 다시 인코딩한 dataURL 을 돌려준다. (로컬 저장·오프라인 OK)
 */
export async function fileToCover(
  file: File,
  maxSide = 900,
  quality = 0.72
): Promise<string> {
  const dataUrl = await readAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl; // 캔버스 미지원 시 원본 그대로
  ctx.drawImage(img, 0, 0, w, h);

  // 투명 PNG 가 아니면 JPEG 가 훨씬 가볍다
  return canvas.toDataURL("image/jpeg", quality);
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("이미지를 불러오지 못했어요"));
    img.src = src;
  });
}
