"use client";

import { ChangeEvent, useRef, useState, useSyncExternalStore } from "react";
import { AlertTriangle, Download, FileUp, RotateCcw, Trash2 } from "lucide-react";
import { useAppData } from "@/hooks/use-app-data";
import { createBackup, parseBackup } from "@/lib/backup";
import { clearAppData, getRecoveredRawData, mergeAppData, subscribeToAppData } from "@/lib/storage";
import { Button, ConfirmDialog } from "@/components/ui";

function downloadFile(contents: string, fileName: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  window.setTimeout(() => {
    anchor.remove();
    URL.revokeObjectURL(url);
  }, 1000);
}

function hasRecoveredCopy(): boolean {
  return getRecoveredRawData() !== null;
}

function getServerRecoveryState(): boolean {
  return false;
}

export function DataSafetyPanel() {
  const { projects, tasks, snippets, resources } = useAppData();
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [confirmingClear, setConfirmingClear] = useState(false);
  const hasRecoveryCopy = useSyncExternalStore(subscribeToAppData, hasRecoveredCopy, getServerRecoveryState);

  function exportBackup() {
    const data = { projects, tasks, snippets, resources };
    const date = new Date().toISOString().slice(0, 10);
    downloadFile(createBackup(data), `orbit-backup-${date}.json`, "application/json");
    setMessage("Backup downloaded.");
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const imported = parseBackup(await file.text());
      const added = mergeAppData(imported);
      setMessage(`Imported ${added.projects} projects, ${added.tasks} tasks, ${added.snippets} snippets, and ${added.resources} resources. Existing IDs were kept.`);
    } catch (error) {
      setMessage(`Import failed: ${error instanceof Error ? error.message : "The file could not be read."}`);
    } finally {
      input.value = "";
    }
  }

  function clearData() {
    clearAppData();
    setMessage("All saved projects, tasks, snippets, resources, and recovery copies were cleared.");
    setConfirmingClear(false);
  }

  function downloadRecoveryCopy() {
    const recovered = getRecoveredRawData();
    if (!recovered) {
      setMessage("No recovered data copy is available.");
      return;
    }
    downloadFile(recovered, "orbit-recovered-data.txt", "text/plain");
    setMessage("Recovered data copy downloaded.");
  }

  return (
    <div className="settings-stack">
      <section className="settings-panel">
        <div className="settings-panel-heading"><span className="settings-icon"><Download size={18} /></span><div><h2>Backup and restore</h2><p>Export your Orbit data or merge a backup into this browser.</p></div></div>
        <div className="settings-actions">
          <Button onClick={exportBackup}><Download size={16} />Export JSON backup</Button>
          <Button variant="secondary" onClick={() => fileInput.current?.click()}><FileUp size={16} />Import and merge backup</Button>
          <input ref={fileInput} className="sr-only" type="file" accept=".json,application/json" aria-label="Choose Orbit backup file" onChange={importBackup} />
        </div>
        <p className="settings-hint">Backups include projects, tasks, notes, snippets, and libraries/references. When IDs conflict, existing browser records are kept.</p>
        {message && <p className="settings-message" role="status">{message}</p>}
      </section>

      <section className="settings-panel">
        <div className="settings-panel-heading"><span className="settings-icon"><RotateCcw size={18} /></span><div><h2>Cloud sync</h2><p>Cloud sync is deferred; your data remains in this browser.</p></div></div>
        <p className="settings-hint">Use JSON backups to move data between devices. A cloud provider and sign-in setup can be added later.</p>
      </section>

      {hasRecoveryCopy && <section className="settings-panel settings-recovery">
        <div className="settings-panel-heading"><span className="settings-icon settings-icon-warning"><AlertTriangle size={18} /></span><div><h2>Recovered data copy</h2><p>Orbit preserved the previous unreadable local data before recovering.</p></div></div>
        <Button variant="secondary" onClick={downloadRecoveryCopy}><Download size={16} />Download recovered copy</Button>
      </section>}

      <section className="settings-panel settings-danger-zone">
        <div className="settings-panel-heading"><span className="settings-icon settings-icon-warning"><Trash2 size={18} /></span><div><h2>Clear browser data</h2><p>Remove all local projects, tasks, snippets, resources, and recovery copies.</p></div></div>
        <Button variant="danger" onClick={() => setConfirmingClear(true)}><Trash2 size={16} />Clear saved work</Button>
      </section>
      {confirmingClear && <ConfirmDialog title="Clear all saved work?" description="This permanently removes all local projects, tasks, snippets, resources, and recovery copies. Export a backup first if you may need it." confirmLabel="Clear saved work" onClose={() => setConfirmingClear(false)} onConfirm={clearData} />}
    </div>
  );
}
