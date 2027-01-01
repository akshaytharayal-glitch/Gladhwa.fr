import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { Score } from "./Cards";

const SLIDE_MS = 6000;

export default function HeroSlider({ items, onOpen, onFind }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = items.length;
  const go = (n) => setIndex((n + count) % count);

  useEffect(() => {
    if (!count || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => clearTimeout(t);
  }, [index, paused, count]);

  if (!count) return <div className="gl-shimmer h-72 rounded-3xl" />;
  const active = index % count;

  return (
    <div className="relative h-72 overflow-hidden rounded-3xl shadow-xl" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="flex h-full transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)]" style={{ transform: `translateX(-${active * 100}%)` }}>
        {items.map((item, i) => (
          <div key={item.id} className="relative h-full w-full shrink-0" aria-hidden={i !== active} inert={i !== active ? "" : undefined}>
            <img src={item.banner || item.cover} alt="" draggable={false}
              className={cn("absolute inset-0 h-full w-full object-cover", !item.banner && "scale-125 blur-xl", i === active && item.banner && "gl-kenburns")} />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-black/10" />
            <div className="relative flex h-full items-center justify-between gap-6 px-6 sm:px-12">
              <div className={cn("max-w-md text-white", i === active && "gl-rise")}>
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-amber-300">Trending #{i + 1}</p>
                <h2 className="mt-1 font-display text-3xl font-bold leading-tight line-clamp-2">{item.title}</h2>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-white/70">
                  <Score value={item.score} className="text-amber-300" />
                  <span>{item.genres.slice(0, 3).join(" · ")}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-white/75 line-clamp-3">{item.summary}</p>
                <div className="mt-4 flex gap-2">
                  {onFind && <button type="button" className="gl-btn" onClick={() => onFind(item.title)}><Search className="w-4 h-4" /> Find &amp; download</button>}
                  <button type="button" className="gl-btn-ghost !border-white/40 !text-white" onClick={() => onOpen(item)}><Info className="w-4 h-4" /> Details</button>
                </div>
              </div>
              <img src={item.cover} alt="" draggable={false} className="gl-float hidden md:block h-56 rounded-xl shadow-2xl ring-1 ring-amber-200/40" />
            </div>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => go(active - 1)} aria-label="Previous" className="gl-round absolute left-2 top-1/2 -translate-y-1/2 !bg-black/40 !text-white"><ChevronLeft className="w-4 h-4" /></button>
      <button type="button" onClick={() => go(active + 1)} aria-label="Next" className="gl-round absolute right-2 top-1/2 -translate-y-1/2 !bg-black/40 !text-white"><ChevronRight className="w-4 h-4" /></button>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
        {items.map((item, i) => (
          <button key={item.id} type="button" onClick={() => go(i)} aria-label={`Slide ${i + 1}`}
            className={cn("h-1.5 rounded-full transition-all duration-500", i === active ? "w-7 bg-amber-300" : "w-1.5 bg-white/50")} />
        ))}
      </div>
    </div>
  );
}
