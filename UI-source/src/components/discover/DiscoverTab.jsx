import React, { useState } from "react";
import { GENRES } from "@/lib/anilist";
import { useManhwa } from "@/lib/discoverStore";
import { cn } from "@/lib/utils";
import { PosterCard, Status } from "./Cards";

const SORTS = [
  ["TRENDING_DESC", "Trending"],
  ["POPULARITY_DESC", "Popular"],
  ["SCORE_DESC", "Top rated"],
  ["START_DATE_DESC", "Newest"],
];

export default function DiscoverTab({ genre, onGenre, onOpen, myList, nonce }) {
  const [sort, setSort] = useState("TRENDING_DESC");
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const state = useManhwa({ sort, genre, page, perPage: 30 }, nonce + retry);
  const at = SORTS.findIndex(([id]) => id === sort);
  const chip = (on) => cn("rounded-full border px-3 py-1 text-[11px] font-medium transition-all duration-300", on ? "bg-primary text-primary-foreground border-primary" : "hover:border-primary");

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl space-y-4 p-5">
        <div className="relative grid w-full max-w-md grid-cols-4 rounded-full border bg-card p-1">
          <span className="absolute bottom-1 left-1 top-1 rounded-full bg-primary transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)]"
            style={{ width: "calc((100% - 0.5rem) / 4)", transform: `translateX(${at * 100}%)` }} />
          {SORTS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => { setSort(id); setPage(1); }}
              className={cn("relative py-1.5 text-xs font-semibold transition-colors", id === sort && "text-primary-foreground")}>{label}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className={chip(!genre)} onClick={() => { onGenre(null); setPage(1); }}>All</button>
          {GENRES.map((g) => (
            <button key={g} type="button" className={chip(genre === g)} onClick={() => { onGenre(g); setPage(1); }}>{g}</button>
          ))}
        </div>
        <Status state={state} onRetry={() => setRetry((r) => r + 1)} />
        <div key={`${sort}-${genre}-${page}`} className="flex flex-wrap gap-4">
          {state.loading
            ? Array.from({ length: 12 }, (_, i) => <div key={i} className="gl-shimmer w-36 aspect-[2/3] rounded-xl" />)
            : state.items.map((item, i) => (
                <PosterCard key={item.id} item={item} onOpen={onOpen} saved={myList.has(item.id)} onToggle={myList.toggle} delay={Math.min(i, 15) * 30} />
              ))}
        </div>
        <div className="flex items-center justify-center gap-3 pb-3">
          <button type="button" className="gl-btn-ghost" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span className="text-xs text-muted-foreground">Page {page}</span>
          <button type="button" className="gl-btn-ghost" disabled={state.items.length < 30} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      </div>
    </div>
  );
}
