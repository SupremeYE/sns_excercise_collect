import { useEffect, useState } from "react";
import type { Clip, View } from "./types";
import Library from "./components/Library";
import AddForm from "./components/AddForm";
import WorkoutMode from "./components/WorkoutMode";
import "./App.css";

/** 단축어/공유로 넘어온 링크 파싱 (?add= / ?url= / ?text=) */
function readSharedUrl(): string {
  const p = new URLSearchParams(window.location.search);
  const raw = p.get("add") || p.get("url") || p.get("text") || "";
  const m = raw.match(/https?:\/\/\S+/);
  return m ? m[0] : raw;
}

export default function App() {
  const [view, setView] = useState<View>("library");
  const [addUrl, setAddUrl] = useState("");
  const [editing, setEditing] = useState<Clip | null>(null);
  const [session, setSession] = useState<{ clips: Clip[]; label: string } | null>(
    null
  );

  // 공유/단축어로 진입 시 담기 화면 자동 오픈
  useEffect(() => {
    const shared = readSharedUrl();
    if (shared) {
      setAddUrl(shared);
      setView("add");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  function startWorkout(clips: Clip[], label: string) {
    setSession({ clips, label });
    setView("workout");
  }

  if (view === "workout" && session) {
    return (
      <WorkoutMode
        clips={session.clips}
        label={session.label}
        onExit={() => {
          setSession(null);
          setView("library");
        }}
      />
    );
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__logo">
          <span className="app__logo-mark">🏋</span> 운동 클립
        </h1>
      </header>

      <main className="app__main">
        {view === "library" && (
          <Library
            onStartWorkout={startWorkout}
            onEdit={(clip) => {
              setEditing(clip);
              setView("add");
            }}
          />
        )}
        {view === "add" && (
          <AddForm
            initialUrl={addUrl}
            editClip={editing ?? undefined}
            onDone={() => {
              setAddUrl("");
              setEditing(null);
              setView("library");
            }}
          />
        )}
      </main>

      {view === "library" && (
        <button
          className="fab"
          onClick={() => {
            setAddUrl("");
            setEditing(null);
            setView("add");
          }}
          aria-label="링크 담기"
        >
          +
        </button>
      )}
    </div>
  );
}
