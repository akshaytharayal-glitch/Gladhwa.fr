import React, { useEffect, useState } from "react";
import { LayoutGrid, List, GalleryHorizontal, Heart, BookOpen } from "lucide-react";
import { GENRES } from "@/lib/anilist";
import { useManhwa } from "@/lib/discoverStore";
import { PosterCard, Rail, Status, Score } from "@/components/discover/Cards";
import HeroSlider from "@/components/discover/HeroSlider";
import { patchTitle, clearHistory } from "./store";
import { cn } from "@/lib/utils";

const LAYOUTS = [["grid", LayoutGrid, "Grid"], ["rows", List, "List"], ["flow", GalleryHorizontal, "Showcase"]];

function useLayout() {
  const [layout, set] = useState(() => localStorage.getItem("gladhwa:layout") || "grid");
  useEffect(() => localStorage.setItem("gladhwa:layout", layout), [layout]);
  return [layout, set];
}

function LayoutPicker({ value, onChange }) {
  return (
    <div className="glass flex rounded-full p-1">
      {LAYOUTS.map(([id, Icon, label]) => (
        <button key={id} type="button" className={cn("gl-round", value === id && "bg-primary/30")} aria-label={label} title={label} aria-pressed={value === id} onClick={() => onChange(id)}>
          <Icon className="w-4 h-4" />
        </button>
      ))}
    </div>
  );
}

function Titles({ items, layout, shelf, onOpen, note }) {
  if (layout === "rows")
    return (
      <div className="web-rows">
        {items.map((item) => (
          <button key={item.id} type="button" onClick={() => onOpen(item)} className="glass silk flex gap-3 overflow-hidden rounded-2xl p-3 text-left">
            <img src={item.cover} alt="" loading="lazy" className="h-28 w-20 rounded-lg object-cover" />
            <span className="min-w-0 flex-1">
              <span className="gl-heading block !text-lg line-clamp-2">{item.title}</span>
              <Score value={item.score} className="text-primary" />
              <span className="mt-1 block text-xs text-muted-foreground line-clamp-2">{note?.(item) || item.summary}</span>
            </span>
          </button>
        ))}
      </div>
    );
  return (
    <div className={layout === "flow" ? "web-flow" : "web-grid"}>
      {items.map((item) => (
        <div key={item.id}>
          <PosterCard item={item} onOpen={onOpen} saved={shelf.has(item.id)} onToggle={shelf.toggle} />
          {note?.(item) && <p className="text-xs text-primary">{note(item)}</p>}
        </div>
      ))}
    </div>
  );
}

export function useShelf(titles) {
  return {
    has: (id) => !!titles[id]?.fav,
    toggle: (item) => patchTitle(item, { fav: !titles[item.id]?.fav }),
  };
}

export function Home({ titles, files, onOpen, onRead, onGenre }) {
  const shelf = useShelf(titles);
  const trending = useManhwa({ sort: "TRENDING_DESC" });
  const top = useManhwa({ sort: "SCORE_DESC" });
  const popular = useManhwa({ sort: "POPULARITY_DESC" });
  const reading = Object.values(titles).filter((e) => e.chapter).sort((a, b) => b.t - a.t);
  const books = Object.entries(files).sort((a, b) => b[1].t - a[1].t).slice(0, 4);
  return (
    <div className="space-y-8">
      <Status state={trending} />
      <HeroSlider items={trending.items.slice(0, 6)} onOpen={onOpen} />
      {(reading.length > 0 || books.length > 0) && (
        <section>
          <h2 className="gl-heading mb-3">Continue reading</h2>
          <div className="web-rows">
            {books.map(([name, f]) => (
              <button key={name} type="button" onClick={() => onRead(name)} className="glass silk flex items-center gap-3 overflow-hidden rounded-2xl p-3 text-left">
                <BookOpen className="w-6 h-6 text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{name}</span>
                  <span className="mt-2 block h-1 rounded bg-muted"><span className="block h-1 rounded bg-primary" style={{ width: `${(((f.page || 0) + 1) / (f.pages || 1)) * 100}%` }} /></span>
                </span>
              </button>
            ))}
            {reading.slice(0, 6).map((e) => (
              <button key={e.item.id} type="button" onClick={() => onOpen(e.item)} className="glass silk flex items-center gap-3 overflow-hidden rounded-2xl p-3 text-left">
                <img src={e.item.cover} alt="" className="h-16 w-12 rounded-lg object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{e.item.title}</span>
                  <span className="text-xs text-muted-foreground">Chapter {e.chapter}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      <div className="gl-noscroll flex gap-2 overflow-x-auto py-1">
        {GENRES.map((g) => <button key={g} type="button" className="gl-btn-ghost shrink-0" onClick={() => onGenre(g)}>{g}</button>)}
      </div>
      <Rail title="Trending now" state={trending} onOpen={onOpen} myList={shelf} />
      <Rail title="Top rated" state={top} onOpen={onOpen} myList={shelf} />
      <Rail title="All-time popular" state={popular} onOpen={onOpen} myList={shelf} />
    </div>
  );
}

export function Browse({ titles, genre, onGenre, onOpen }) {
  const shelf = useShelf(titles);
  const [layout, setLayout] = useLayout();
  const [text, setText] = useState("");
  const [search, setSearch] = useState(null);
  const [sort, setSort] = useState("TRENDING_DESC");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const t = setTimeout(() => { setSearch(text.trim() || null); setPage(1); }, 450);
    return () => clearTimeout(t);
  }, [text]);
  const state = useManhwa({ sort, genre, search, page, perPage: 30 });
  return (
    <div className="space-y-4">
      <input className="glass web-input" type="search" placeholder="Search manhwa" aria-label="Search manhwa" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex flex-wrap items-center gap-2">
        <select className="glass rounded-full px-3 py-2 text-sm" aria-label="Sort by" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          <option value="TRENDING_DESC">Trending</option>
          <option value="POPULARITY_DESC">Popular</option>
          <option value="SCORE_DESC">Top rated</option>
          <option value="START_DATE_DESC">Newest</option>
        </select>
        <select className="glass rounded-full px-3 py-2 text-sm" aria-label="Genre" value={genre || ""} onChange={(e) => { onGenre(e.target.value || null); setPage(1); }}>
          <option value="">All genres</option>
          {GENRES.map((g) => <option key={g}>{g}</option>)}
        </select>
        <span className="flex-1" />
        <LayoutPicker value={layout} onChange={setLayout} />
      </div>
      <Status state={state} />
      {state.loading ? <div className="gl-shimmer h-64 rounded-3xl" /> : <Titles items={state.items} layout={layout} shelf={shelf} onOpen={onOpen} />}
      {!state.loading && !state.error && !state.items.length && <p className="text-center text-sm text-muted-foreground">No matches. Try a shorter title or another genre.</p>}
      <div className="flex items-center justify-center gap-3">
        <button type="button" className="gl-btn-ghost" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span className="text-xs">Page {page}</span>
        <button type="button" className="gl-btn-ghost" disabled={state.items.length < 30} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

const SHELVES = [
  ["later", "Watch later", (e) => e.later],
  ["fav", "Saved", (e) => e.fav],
  ["reading", "Reading", (e) => e.chapter > 0],
  ["history", "History", (e) => e.viewedAt],
];

export function Shelves({ titles, onOpen }) {
  const shelf = useShelf(titles);
  const [tab, setTab] = useState("later");
  const [layout, setLayout] = useLayout();
  const test = SHELVES.find(([id]) => id === tab)[2];
  const items = Object.values(titles).filter(test).sort((a, b) => (tab === "history" ? b.viewedAt - a.viewedAt : b.t - a.t)).map((e) => e.item);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {SHELVES.map(([id, label]) => (
          <button key={id} type="button" className={id === tab ? "gl-btn" : "gl-btn-ghost"} onClick={() => setTab(id)}>{label}</button>
        ))}
        <span className="flex-1" />
        <LayoutPicker value={layout} onChange={setLayout} />
      </div>
      {tab === "history" && items.length > 0 && <button type="button" className="gl-btn-ghost" onClick={clearHistory}>Clear history</button>}
      {items.length ? (
        <Titles items={items} layout={layout} shelf={shelf} onOpen={onOpen} note={(i) => (titles[i.id]?.chapter ? `Chapter ${titles[i.id].chapter}` : "")} />
      ) : (
        <p className="py-16 text-center text-sm text-muted-foreground"><Heart className="mx-auto mb-2 w-6 h-6 text-primary" />Nothing here yet. Open a title and add it.</p>
      )}
    </div>
  );
}
