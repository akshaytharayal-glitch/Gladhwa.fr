import React from "react";
import emblem from "../../build-resources/icon.png";

export default function AboutDialog({ open, onClose }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm animate-in-fade" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="About Gladhwa" onClick={(e) => e.stopPropagation()}
        className="gl-zoom w-full max-w-xs rounded-2xl border bg-card p-6 text-center shadow-2xl">
        <img src={emblem} alt="Gladhwa emblem" className="gl-float mx-auto h-32 w-32" />
        <h3 className="gl-heading mt-3 !text-2xl">Gladhwa</h3>
        <p className="mt-1 text-xs text-muted-foreground">Discover, save and download manhwa.</p>
        <p className="mt-3 text-[10px] text-muted-foreground">Built on AIO Webtoon Downloader by zzyil and contributors. GPLv3.</p>
        <button type="button" className="gl-btn mx-auto mt-4" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
