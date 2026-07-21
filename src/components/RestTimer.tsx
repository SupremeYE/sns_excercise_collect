import { useEffect, useRef, useState } from "react";

const PRESETS = [30, 45, 60, 90];

/** 세트 사이 휴식 타이머 */
export default function RestTimer({ onClose }: { onClose: () => void }) {
  const [remaining, setRemaining] = useState(60);
  const [running, setRunning] = useState(false);
  const timer = useRef<number | null>(null);
  const audio = useRef<AudioContext | null>(null);

  // iOS Safari 는 오디오 컨텍스트를 "사용자 제스처 안에서" 만들고 resume 해야
  // 소리가 난다. 타이머 종료 시점(제스처 밖)에 새로 만들면 suspended 라 무음이 됨.
  function ensureAudio() {
    try {
      if (!audio.current) {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        audio.current = new Ctx();
      }
      if (audio.current.state === "suspended") void audio.current.resume();
    } catch {
      /* 오디오 미지원 무시 */
    }
  }

  useEffect(() => {
    if (!running) return;
    timer.current = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          setRunning(false);
          beep(audio.current);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [running]);

  // 언마운트 시 오디오 컨텍스트 정리
  useEffect(() => () => void audio.current?.close().catch(() => {}), []);

  function set(sec: number) {
    ensureAudio(); // 제스처 안에서 오디오 준비
    setRemaining(sec);
    setRunning(true);
  }

  function toggle() {
    ensureAudio(); // 시작/재개도 제스처 안에서 오디오 준비
    setRunning((r) => !r);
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
          <button className="btn btn--primary" onClick={toggle}>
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

function beep(ctx: AudioContext | null) {
  try {
    if (!ctx) return;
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
