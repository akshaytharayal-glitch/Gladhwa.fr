import React, { useRef } from "react";
import { ChevronLeft, ChevronRight, Star, Heart, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

export function Score({ value, className }) {
  if (!value) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 text-[11px] font-semibold", className)}>
      <Star className="w-3 h-3 fill-current" />
      {(value / 10).toFixed(1)}
    </span>
  );
}

export function PosterCard({ item, onOpen, saved, onToggle, delay = 0 }) {
  return (
    <div className="gl-rise relative w-36 shrink-0" style={{ animationDelay: `${delay}ms` }}>
      <button type="button" onClick={() => onOpen(item)} className="group block w-full text-left">
        <div className="silk gl-tilt relative aspect-[2/3] overflow-hidden rounded-xl bg-muted shadow-md">
          <img src={item.cover} alt="" loading="lazy" draggable={false}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2 pt-8">
            <Score value={item.score} className="text-amber-300" />
          </div>
        </div>
        <p className="mt-2 text-xs font-semibold leading-snug line-clamp-2">{item.title}</p>
        <p className="text-[10px] text-muted-foreground line-clamp-1">{item.genres.slice(0, 2).join(" · ")}</p>
      </button>
      <button type="button" onClick={() => onToggle(item)} aria-label={saved ? "Remove from My List" : "Save to My List"}
        className="absolute right-1.5 top-1.5 rounded-full bg-black/55 p-1.5 text-white transition-transform hover:scale-110">
        <Heart className={cn("w-3.5 h-3.5", saved && "fill-red-400 text-red-400 gl-pop")} />
      </button>
    </div>
  );
}

export function Rail({ title, state, onOpen, myList, action }) {
  const ref = useRef(null);
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="gl-heading">{title}</h2>
        <div className="flex items-center gap-1">
          {action}
          <button type="button" className="gl-round" onClick={() => scroll(-1)} aria-label="Scroll left"><ChevronLeft className="w-4 h-4" /></button>
          <button type="button" className="gl-round" onClick={() => scroll(1)} aria-label="Scroll right"><ChevronRight className="w-4 h-4" /></button>
        </div>
      </div>
      <Status state={state} />
      <div ref={ref} className="gl-noscroll flex gap-4 overflow-x-auto pb-2 pt-1 px-0.5">
        {state.loading && !state.items.length
          ? Array.from({ length: 8 }, (_, i) => <div key={i} className="gl-shimmer w-36 aspect-[2/3] shrink-0 rounded-xl" />)
          : state.items.map((item, i) => (
              <PosterCard key={item.id} item={item} onOpen={onOpen} saved={myList.has(item.id)} onToggle={myList.toggle} delay={Math.min(i, 10) * 45} />
            ))}
      </div>
    </section>
  );
}

export function Status({ state, onRetry }) {
  if (!state.error) return null;
  return (
    <div className="mb-3 flex items-center gap-3 rounded-lg border bg-card p-3 text-xs text-muted-foreground">
      <span>Couldn't load titles. {state.error}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="inline-flex items-center gap-1 font-semibold text-primary">
          <RotateCw className="w-3 h-3" /> Retry
        </button>
      )}
    </div>
  );
}
