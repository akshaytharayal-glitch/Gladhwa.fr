import React, { useEffect } from "react";
import { X, Heart, Clock, Minus, Plus, ExternalLink } from "lucide-react";
import { Score } from "@/components/discover/Cards";
import { patchTitle, useStore } from "./store";

export default function TitleSheet({ item, onClose }) {
  const entry = useStore().titles[item.id] || {};
  useEffect(() => {
    patchTitle(item, { viewedAt: Date.now() });
    const key = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = "";
    };
  }, [item.id]);
  const chapter = entry.chapter || 0;
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={item.title} onClick={(e) => e.stopPropagation()}
        className="glass gl-zoom max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl">
        <div className="flex gap-4">
          <img src={item.cover} alt="" className="h-48 w-32 rounded-xl object-cover shadow-xl" />
          <div className="min-w-0 flex-1">
            <h2 className="gl-heading !text-2xl">{item.title}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Score value={item.score} className="text-primary" />
              <span className="capitalize">{item.status}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{item.genres.join(", ")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="gl-btn-ghost" aria-pressed={!!entry.later} onClick={() => patchTitle(item, { later: !entry.later })}>
                <Clock className="w-4 h-4" /> {entry.later ? "In watch later" : "Watch later"}
              </button>
              <button type="button" className="gl-btn-ghost" aria-pressed={!!entry.fav} onClick={() => patchTitle(item, { fav: !entry.fav })}>
                <Heart className={entry.fav ? "w-4 h-4 fill-red-400 text-red-400" : "w-4 h-4"} /> {entry.fav ? "Saved" : "Save"}
              </button>
            </div>
          </div>
          <button type="button" className="gl-round" onClick={onClose} aria-label="Close"><X className="w-4 h-4" /></button>
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm">
          <span className="flex-1">{chapter ? `You're on chapter ${chapter}` : "Not started yet"}</span>
          <button type="button" className="gl-round" aria-label="One chapter back" disabled={!chapter} onClick={() => patchTitle(item, { chapter: chapter - 1 })}><Minus className="w-4 h-4" /></button>
          <button type="button" className="gl-btn" onClick={() => patchTitle(item, { chapter: chapter + 1, later: false })}><Plus className="w-4 h-4" /> Read a chapter</button>
        </div>
        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{item.summary || "No summary available."}</p>
        <h3 className="gl-heading mt-4 mb-2 !text-lg">Read it officially</h3>
        <div className="flex flex-wrap gap-2">
          {[...(item.links || []), { site: "AniList page", url: item.url }].filter((l) => l.url).map((l) => (
            <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="gl-btn-ghost">
              {l.site}{l.language ? ` (${l.language})` : ""} <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
