import { useEffect, useRef, useState } from "react";

const PRESETS = [30, 45, 60, 90];

/** 세트 사이 휴식 타이머 */
export default function RestTimer({ onClose }: { onClose: () => void }) {
  const [remaining, setRemaining] = useState(60);
  const [running, setRunning] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    timer.current = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          setRunning(false);
          beep();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [running]);

  function set(sec: number) {
    setRemaining(sec);
    setRunning(true);
  }

  const mm = String(Math.floor(remaining / 60)).padStart(1, "0");
  const ss = String(remaining % 60).padStart(2, "0");

  return (
    <div className="timer-overlay" onClick={onClose}>
      <div className="timer" onClick={(e) => e.stopPropagation()}>
        <div className={`timer__display ${remaining === 0 ? "timer__display--done" : ""}`}>
          {mm}:{ss}
        </div>
        <div className="timer__presets">
          {PRESETS.map((p) => (
            <button key={p} className="btn btn--ghost btn--sm" onClick={() => set(p)}>
              {p}초
            </button>
          ))}
        </div>
        <div className="timer__controls">
          <button
            className="btn btn--primary"
            onClick={() => setRunning((r) => !r)}
          >
            {running ? "일시정지" : "시작"}
          </button>
          <button className="btn btn--ghost" onClick={onClose}>
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

function beep() {
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.value = 0.2;
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    /* 소리 실패 무시 */
  }
}
