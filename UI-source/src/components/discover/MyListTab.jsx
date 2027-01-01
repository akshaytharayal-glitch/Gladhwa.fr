import React from "react";
import { Heart } from "lucide-react";
import { PosterCard } from "./Cards";

export default function MyListTab({ myList, onOpen, onBrowse }) {
  if (!myList.list.length)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <span className="gl-ring gl-ring-lg"><span className="flex h-full w-full items-center justify-center rounded-full bg-card"><Heart className="w-7 h-7 text-primary" /></span></span>
        <h2 className="gl-heading">Your list is empty</h2>
        <p className="text-xs text-muted-foreground">Tap the heart on any title to keep it here.</p>
        <button type="button" className="gl-btn" onClick={onBrowse}>Browse manhwa</button>
      </div>
    );
  return (
    <div className="h-full overflow-y-auto p-5">
      <div className="mx-auto flex max-w-6xl flex-wrap gap-4">
        {myList.list.map((item) => (
          <PosterCard key={item.id} item={item} onOpen={onOpen} saved onToggle={myList.toggle} />
        ))}
      </div>
    </div>
  );
}
