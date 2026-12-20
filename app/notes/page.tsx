"use client";

import { BookOpen, Sparkles } from "lucide-react";
import { NotesLibrary } from "@/components/snippet-manager";

export default function NotesPage() {
  return (
    <>
      <div className="page-heading notes-heading">
        <div><div className="eyebrow"><Sparkles size={14} /> YOUR KNOWLEDGE BASE</div><h1>Notes & snippets</h1><p>A place for things you figured out and want to remember.</p></div>
        <span className="notes-heading-icon"><BookOpen size={22} /></span>
      </div>
      <NotesLibrary />
    </>
  );
}
