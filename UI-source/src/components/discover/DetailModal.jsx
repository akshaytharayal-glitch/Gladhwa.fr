import React, { useEffect } from "react";
import { X, Search, Heart } from "lucide-react";
import { Score } from "./Cards";

export default function DetailModal({ item, onClose, onFind, saved, onToggle }) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);
  if (!item) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm animate-in-fade" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={item.title} onClick={(e) => e.stopPropagation()}
        className="gl-zoom relative flex max-h-full w-full max-w-2xl gap-5 overflow-hidden rounded-2xl border bg-card p-5 shadow-2xl">
        <img src={item.cover} alt="" className="hidden sm:block w-44 self-start rounded-xl shadow-lg" />
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="gl-heading pr-8 !text-2xl">{item.title}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <Score value={item.score} className="text-primary" />
            <span className="capitalize">{item.status}</span>
            {item.chapters && <span>{item.chapters} chapters</span>}
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {item.genres.map((g) => <span key={g} className="rounded-full border px-2 py-0.5 text-[10px]">{g}</span>)}
          </div>
          <p className="mt-3 min-h-0 flex-1 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
            {item.summary || "No summary available."}
          </p>
          <div className="mt-4 flex gap-2">
            <button type="button" className="gl-btn" onClick={() => onFind(item.title)}><Search className="w-4 h-4" /> Find &amp; download</button>
            <button type="button" className="gl-btn-ghost" onClick={() => onToggle(item)}>
              <Heart className={saved ? "w-4 h-4 fill-red-400 text-red-400" : "w-4 h-4"} /> {saved ? "Saved" : "My List"}
            </button>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="gl-round absolute right-3 top-3"><X className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
