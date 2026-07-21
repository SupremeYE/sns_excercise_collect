import { useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
import { exportBackup, downloadBackup, importBackup } from "../lib/backup";

interface Props {
  onClose: () => void;
}

export default function Settings({ onClose }: Props) {
  const clipCount = useLiveQuery(() => db.clips.count(), []);
  const routineCount = useLiveQuery(() => db.routines.count(), []);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onExport() {
    setBusy(true);
    setMsg(null);
    try {
      const json = await exportBackup();
      downloadBackup(json);
      setMsg("백업 파일을 내보냈어요.");
    } catch {
      setMsg("내보내기에 실패했어요.");
    } finally {
      setBusy(false);
    }
  }

  async function onImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setMsg(null);
    try {
      const text = await file.text();
      const r = await importBackup(text);
      setMsg(
        `가져오기 완료 — 영상 ${r.clips}개, 루틴 ${r.routines}개` +
          (r.skipped ? ` (건너뜀 ${r.skipped})` : "")
      );
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "가져오기에 실패했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="settings">
      <div className="settings__head">
        <button className="btn btn--ghost btn--sm" onClick={onClose}>
          ← 뒤로
        </button>
        <h2 className="settings__title">데이터 백업</h2>
      </div>

      <p className="hint">
        모든 데이터는 이 기기 브라우저에만 저장돼요. 기기를 바꾸거나 브라우저
        데이터를 지우면 사라지니, 가끔 JSON으로 내보내 두면 안전해요.
      </p>

      <div className="settings__stat">
        영상 <b>{clipCount ?? "…"}</b>개 · 루틴 <b>{routineCount ?? "…"}</b>개
      </div>

      <div className="settings__actions">
        <button
          className="btn btn--primary"
          onClick={onExport}
          disabled={busy}
        >
          ⬇ 내보내기 (JSON)
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={onImport}
        />
        <button
          className="btn"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
        >
          ⬆ 가져오기 (JSON)
        </button>
      </div>

      <p className="hint">
        가져오기는 같은 항목(id)을 덮어쓰며 합쳐요 — 기존 데이터는 지워지지
        않아요.
      </p>

      {msg && <div className="settings__msg">{msg}</div>}
    </div>
  );
}
