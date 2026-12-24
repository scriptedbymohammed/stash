"use client";

import { Database, Sparkles } from "lucide-react";
import { DataSafetyPanel } from "@/components/data-safety";

export default function SettingsPage() {
  return (
    <>
      <div className="page-heading settings-heading">
        <div><div className="eyebrow"><Sparkles size={14} /> YOUR WORKSPACE</div><h1>Data & backups</h1><p>Protect and move your local Orbit workspace.</p></div>
        <span className="notes-heading-icon"><Database size={22} /></span>
      </div>
      <DataSafetyPanel />
    </>
  );
}
