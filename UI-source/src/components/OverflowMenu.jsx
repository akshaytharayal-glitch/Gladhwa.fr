import React, { useEffect, useRef, useState } from "react";
import { MoreVertical } from "lucide-react";

/** The 3-dot menu. items: [{ label, icon, onClick }] */
export default function OverflowMenu({ items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" className="gl-round" onClick={() => setOpen((o) => !o)} aria-label="More options" aria-expanded={open}>
        <MoreVertical className="w-4 h-4" />
      </button>
      {open && (
        <div role="menu" className="gl-menu absolute right-0 top-9 z-40 w-52 rounded-xl border bg-card p-1 shadow-xl">
          {items.map(({ label, icon: Icon, onClick }, i) => (
            <button key={label} type="button" role="menuitem" onClick={() => { setOpen(false); onClick(); }}
              className="gl-rise flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium hover:bg-accent" style={{ animationDelay: `${i * 35}ms` }}>
              <Icon className="w-3.5 h-3.5 text-primary" /> {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
