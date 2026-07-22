import { useEffect, useState } from "react";
import type { Clip, Routine, View } from "./types";
import Library from "./components/Library";
import AddForm from "./components/AddForm";
import RoutineList from "./components/RoutineList";
import RoutineEditor from "./components/RoutineEditor";
import HistoryList from "./components/HistoryList";
import Settings from "./components/Settings";
import WorkoutMode from "./components/WorkoutMode";
import "./App.css";

/** 단축어/공유로 넘어온 링크 파싱 (?add= / ?url= / ?text=) */
function readSharedUrl(): string {
  const p = new URLSearchParams(window.location.search);
  const raw = p.get("add") || p.get("url") || p.get("text") || "";
  const m = raw.match(/https?:\/\/\S+/);
  return m ? m[0] : raw;
}

interface Session {
  clips: Clip[];
  label: string;
  notes?: (string | undefined)[];
  routineId?: string;
}

export default function App() {
  const [view, setView] = useState<View>("library");
  const [addUrl, setAddUrl] = useState("");
  const [editingClip, setEditingClip] = useState<Clip | null>(null);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [routineSeedIds, setRoutineSeedIds] = useState<string[]>([]);
  const [session, setSession] = useState<Session | null>(null);

  // 공유/단축어로 진입 시 담기 화면 자동 오픈
  useEffect(() => {
    const shared = readSharedUrl();
    if (shared) {
      setAddUrl(shared);
      setView("add");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  function startWorkout(
    clips: Clip[],
    label: string,
    notes?: (string | undefined)[],
    routineId?: string
  ) {
    setSession({ clips, label, notes, routineId });
    setView("workout");
  }

  function openNewRoutine(seedIds: string[] = []) {
    setEditingRoutine(null);
    setRoutineSeedIds(seedIds);
    setView("routineEdit");
  }

  if (view === "workout" && session) {
    return (
      <WorkoutMode
        clips={session.clips}
        label={session.label}
        notes={session.notes}
        routineId={session.routineId}
        onExit={() => {
          setSession(null);
          setView("library");
        }}
      />
    );
  }

  const isTab =
    view === "library" || view === "routines" || view === "history";
  const showFab = view === "library" || view === "routines";

  return (
    <div className="app">
      <header className="app__header app__header--row">
        <h1 className="app__logo">
          <span className="app__logo-mark">🏋</span> 운동 클립
        </h1>
        {isTab && (
          <button
            className="iconbtn iconbtn--lg"
            onClick={() => setView("settings")}
            aria-label="데이터 백업"
            title="데이터 백업"
          >
            ⚙
          </button>
        )}
      </header>

      <main className={`app__main ${isTab ? "app__main--tabbed" : ""}`}>
        {view === "library" && (
          <Library
            onStartWorkout={startWorkout}
            onEdit={(clip) => {
              setEditingClip(clip);
              setView("add");
            }}
            onSaveAsRoutine={(clips) => openNewRoutine(clips.map((c) => c.id))}
          />
        )}

        {view === "routines" && (
          <RoutineList
            onStartWorkout={startWorkout}
            onEdit={(r) => {
              setEditingRoutine(r);
              setRoutineSeedIds([]);
              setView("routineEdit");
            }}
            onCreate={() => openNewRoutine()}
          />
        )}

        {view === "add" && (
          <AddForm
            initialUrl={addUrl}
            editClip={editingClip ?? undefined}
            onDone={() => {
              setAddUrl("");
              setEditingClip(null);
              setView("library");
            }}
          />
        )}

        {view === "routineEdit" && (
          <RoutineEditor
            editRoutine={editingRoutine ?? undefined}
            seedClipIds={routineSeedIds}
            onDone={() => {
              setEditingRoutine(null);
              setRoutineSeedIds([]);
              setView("routines");
            }}
          />
        )}

        {view === "history" && <HistoryList />}

        {view === "settings" && <Settings onClose={() => setView("library")} />}
      </main>

      {isTab && (
        <>
          {showFab && (
            <button
              className="fab"
              onClick={() => {
                if (view === "library") {
                  setAddUrl("");
                  setEditingClip(null);
                  setView("add");
                } else {
                  openNewRoutine();
                }
              }}
              aria-label={view === "library" ? "링크 담기" : "루틴 만들기"}
            >
              +
            </button>
          )}

          <nav className="tabbar">
            <button
              className={`tabbar__btn ${view === "library" ? "tabbar__btn--on" : ""}`}
              onClick={() => setView("library")}
            >
              <span className="tabbar__icon">🎞</span>
              라이브러리
            </button>
            <button
              className={`tabbar__btn ${view === "routines" ? "tabbar__btn--on" : ""}`}
              onClick={() => setView("routines")}
            >
              <span className="tabbar__icon">📋</span>
              루틴
            </button>
            <button
              className={`tabbar__btn ${view === "history" ? "tabbar__btn--on" : ""}`}
              onClick={() => setView("history")}
            >
              <span className="tabbar__icon">📆</span>
              기록
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
