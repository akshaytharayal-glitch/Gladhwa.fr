import React, { useState } from "react";
import { Shuffle, Swords, Wand2, Heart, Laugh, Film, Compass, Skull, Search, Trophy, Ghost, Coffee, Sparkles } from "lucide-react";
import { GENRES } from "@/lib/anilist";
import { useManhwa } from "@/lib/discoverStore";
import HeroSlider from "./HeroSlider";
import { Rail, Status, Score } from "./Cards";

const ICONS = [Swords, Wand2, Heart, Laugh, Film, Compass, Skull, Search, Trophy, Ghost, Coffee, Sparkles];

export default function HomeTab({ onOpen, onFind, onGenre, myList, nonce }) {
  const [retry, setRetry] = useState(0);
  const [mix, setMix] = useState(1);
  const n = nonce + retry;
  const trending = useManhwa({ sort: "TRENDING_DESC", perPage: 20 }, n);
  const popular = useManhwa({ sort: "POPULARITY_DESC", perPage: 20 }, n);
  const top = useManhwa({ sort: "SCORE_DESC", perPage: 10 }, n);
  // Recommendations follow the genre you save most; Shuffle pages onward.
  const counts = {};
  myList.list.forEach((x) => x.genres.forEach((g) => (counts[g] = (counts[g] || 0) + 1)));
  const taste = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || null;
  const picks = useManhwa({ sort: "SCORE_DESC", genre: taste, page: (mix % 5) + 1, perPage: 16 }, n);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl space-y-8 p-5">
        <Status state={trending} onRetry={() => setRetry((r) => r + 1)} />
        <HeroSlider items={trending.items.slice(0, 6)} onOpen={onOpen} onFind={onFind} />

        <div className="gl-noscroll flex gap-4 overflow-x-auto pb-1 pt-1">
          {GENRES.map((g, i) => {
            const Icon = ICONS[i];
            return (
              <button key={g} type="button" onClick={() => onGenre(g)} className="gl-rise group flex w-16 shrink-0 flex-col items-center gap-1.5" style={{ animationDelay: `${i * 35}ms` }}>
                <span className="gl-ring"><span className="silk flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-card">
                  <Icon className="w-5 h-5 text-primary transition-transform duration-300 group-hover:rotate-12 group-hover:scale-125" />
                </span></span>
                <span className="text-center text-[10px] font-medium leading-tight">{g}</span>
              </button>
            );
          })}
        </div>

        <Rail title="Trending now" state={trending} onOpen={onOpen} myList={myList} />
        <Rail title={taste ? `Recommended for you · ${taste}` : "Recommended for you"} state={picks} onOpen={onOpen} myList={myList}
          action={<button type="button" className="gl-round" onClick={() => setMix((m) => m + 1)} aria-label="Shuffle recommendations" title="Shuffle"><Shuffle className="w-4 h-4" /></button>} />

        <section>
          <h2 className="gl-heading mb-3">Top 10 manhwa</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {top.items.map((item, i) => (
              <button key={item.id} type="button" onClick={() => onOpen(item)} style={{ animationDelay: `${i * 40}ms` }}
                className="silk gl-rise flex items-center gap-3 overflow-hidden rounded-2xl border bg-card/80 p-2.5 text-left transition-transform duration-300 hover:translate-x-1">
                <span className="gl-rank">{i + 1}</span>
                <img src={item.cover} alt="" loading="lazy" className="h-16 w-12 rounded-lg object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold">{item.title}</span>
                  <span className="block truncate text-[10px] text-muted-foreground">{item.genres.slice(0, 3).join(" · ")}</span>
                  <Score value={item.score} className="text-primary" />
                </span>
              </button>
            ))}
          </div>
        </section>

        <Rail title="All-time popular" state={popular} onOpen={onOpen} myList={myList} />
        <p className="pb-2 text-center text-[10px] text-muted-foreground">Rankings and summaries from AniList.</p>
      </div>
    </div>
  );
}
