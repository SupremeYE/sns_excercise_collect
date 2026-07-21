import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 화면 꺼짐 방지 (Screen Wake Lock).
 * 운동 모드에서 활성화. 탭이 다시 보이면 자동 재획득.
 * iOS 16.4+ Safari / 홈화면 PWA 에서 동작.
 */
export function useWakeLock() {
  const ref = useRef<WakeLockSentinel | null>(null);
  // 사용자가 "켜둔 상태를 유지하려는" 의도. lock 자체와 별개로 기억한다.
  const want = useRef(false);
  const [active, setActive] = useState(false);
  const [supported] = useState(
    () => typeof navigator !== "undefined" && "wakeLock" in navigator
  );

  const request = useCallback(async () => {
    want.current = true;
    if (!supported) return;
    try {
      ref.current = await navigator.wakeLock.request("screen");
      setActive(true);
      ref.current.addEventListener("release", () => {
        // OS 가 lock 을 풀면 sentinel 을 비워 재획득이 가능하도록 한다.
        ref.current = null;
        setActive(false);
      });
    } catch {
      setActive(false);
    }
  }, [supported]);

  const release = useCallback(async () => {
    want.current = false;
    try {
      await ref.current?.release();
    } catch {
      /* noop */
    }
    ref.current = null;
    setActive(false);
  }, []);

  // 탭이 다시 보이면 재획득 (백그라운드 갔다 오면 OS 가 lock 을 풀어버림).
  // active 가 아니라 "유지 의도(want)"를 기준으로 판단해야 재획득이 동작한다.
  useEffect(() => {
    const onVisible = () => {
      if (
        document.visibilityState === "visible" &&
        want.current &&
        !ref.current
      ) {
        request();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [request]);

  useEffect(() => () => void release(), [release]);

  return { supported, active, request, release };
}
