import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 화면 꺼짐 방지 (Screen Wake Lock).
 * 운동 모드에서 활성화. 탭이 다시 보이면 자동 재획득.
 * iOS 16.4+ Safari / 홈화면 PWA 에서 동작.
 */
export function useWakeLock() {
  const ref = useRef<WakeLockSentinel | null>(null);
  const [active, setActive] = useState(false);
  const [supported] = useState(
    () => typeof navigator !== "undefined" && "wakeLock" in navigator
  );

  const request = useCallback(async () => {
    if (!supported) return;
    try {
      ref.current = await navigator.wakeLock.request("screen");
      setActive(true);
      ref.current.addEventListener("release", () => setActive(false));
    } catch {
      setActive(false);
    }
  }, [supported]);

  const release = useCallback(async () => {
    try {
      await ref.current?.release();
    } catch {
      /* noop */
    }
    ref.current = null;
    setActive(false);
  }, []);

  // 탭이 다시 보이면 재획득 (백그라운드 갔다 오면 lock 이 풀림)
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && active && !ref.current) {
        request();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [active, request]);

  useEffect(() => () => void release(), [release]);

  return { supported, active, request, release };
}
