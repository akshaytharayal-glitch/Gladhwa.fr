// Reads files you own: CBZ / ZIP chapters (e.g. made by the Gladhwa app) or a
// set of images. Nothing is uploaded; the last files stay in IndexedDB so
// "Continue" works after a reload.
import React, { useEffect, useRef, useState } from "react";
import { unzip } from "fflate";
import { ArrowLeft, ArrowUp, FolderOpen } from "lucide-react";
import { saveFile, useStore } from "./store";

const IMAGE = /\.(jpe?g|png|webp|gif|avif)$/i;
const order = new Intl.Collator(undefined, { numeric: true }).compare;

function db() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("gladhwa-reader", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function idb(mode, run) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = run(d.transaction("files", mode).objectStore("files"));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function pagesOf(files) {
  if (files.length === 1 && /\.(cbz|zip)$/i.test(files[0].name)) {
    const bytes = new Uint8Array(await files[0].arrayBuffer());
    const entries = await new Promise((res, rej) => unzip(bytes, (e, d) => (e ? rej(e) : res(d))));
    return Object.keys(entries).filter((n) => IMAGE.test(n)).sort(order).map((n) => new Blob([entries[n]]));
  }
  return [...files].filter((f) => IMAGE.test(f.name)).sort((a, b) => order(a.name, b.name));
}

export default function Reader({ resume, onClose }) {
  const [book, setBook] = useState(null); // {name, urls}
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(0);
  const { files } = useStore();
  const box = useRef(null);

  const open = async (name, list) => {
    setMessage("Opening...");
    try {
      const pages = await pagesOf(list);
      if (!pages.length) return setMessage("No pictures found. Pick a CBZ, ZIP or image files.");
      setPage(0);
      setBook({ name, urls: pages.map((p) => URL.createObjectURL(p)) });
      setMessage("");
      saveFile(name, { pages: pages.length });
      await idb("readwrite", (s) => s.put(list, name)).catch(() => {});
    } catch {
      setMessage("That file could not be opened. Try another CBZ or ZIP.");
    }
  };

  useEffect(() => {
    if (!resume) return;
    idb("readonly", (s) => s.get(resume)).then(
      (list) => (list ? open(resume, list) : setMessage(`Pick "${resume}" again to continue.`)),
      () => setMessage(`Pick "${resume}" again to continue.`)
    );
  }, [resume]);

  useEffect(() => () => book?.urls.forEach(URL.revokeObjectURL), [book]);

  // Restore the position, then record the page nearest the top while scrolling.
  useEffect(() => {
    if (!book) return;
    const nodes = [...box.current.querySelectorAll("img")];
    const start = Math.min(files[book.name]?.page || 0, nodes.length - 1);
    let seen = null;
    const restore = () => {
      if (start) nodes[start].scrollIntoView();
      seen = new IntersectionObserver(
        (es) => es.forEach((e) => {
          if (!e.isIntersecting) return;
          const i = nodes.indexOf(e.target);
          setPage(i);
          saveFile(book.name, { page: i });
        }),
        { rootMargin: "-45% 0px -50% 0px" }
      );
      nodes.forEach((n) => seen.observe(n));
    };
    let live = true;
    Promise.all(nodes.map((n) => n.decode().catch(() => {}))).then(() => live && restore());
    return () => {
      live = false;
      seen?.disconnect();
    };
  }, [book]);

  return (
    <div className="min-h-screen">
      <div className="glass sticky top-2 z-20 mx-auto flex w-[min(46rem,calc(100%-1rem))] items-center gap-2 rounded-full p-2">
        <button type="button" className="gl-round" onClick={onClose} aria-label="Back"><ArrowLeft className="w-4 h-4" /></button>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{book?.name || "Reader"}</span>
        {book && <span className="text-xs text-muted-foreground">{page + 1} / {book.urls.length}</span>}
        <label className="gl-btn cursor-pointer">
          <FolderOpen className="w-4 h-4" /> Open
          <input type="file" multiple accept=".cbz,.zip,image/*" className="sr-only"
            onChange={(e) => {
              const list = [...e.target.files];
              if (list.length) open(list.length === 1 ? list[0].name : `${list[0].name} + ${list.length - 1}`, list);
            }} />
        </label>
        {book && <button type="button" className="gl-round" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><ArrowUp className="w-4 h-4" /></button>}
      </div>
      {message && <p className="p-8 text-center text-sm text-muted-foreground">{message}</p>}
      {!book && !message && <p className="p-8 text-center text-sm text-muted-foreground">Open a CBZ, ZIP or image files from your device. They stay on this device.</p>}
      <div ref={box} className="web-page mx-auto mt-3 max-w-2xl">
        {book?.urls.map((u, i) => <img key={u} src={u} alt={`Page ${i + 1}`} />)}
      </div>
    </div>
  );
}
