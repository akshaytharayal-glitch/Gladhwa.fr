import React, { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Home as HomeIcon, Compass, Library, BookOpen, Moon, LogIn, LogOut, Info, Download } from "lucide-react";
import emblem from "./emblem.png";
import Splash from "@/components/Splash";
import OverflowMenu from "@/components/OverflowMenu";
import { Home, Browse, Shelves } from "./Views";
import TitleSheet from "./TitleSheet";
import Reader from "./Reader";
import { useStore } from "./store";
import { cloudEnabled, watchAccount, signIn, signOut } from "./cloud";

const REPO = "https://github.com/akshaytharayal-glitch/Gladhwa.fr";
const TABS = [["home", "Home", HomeIcon], ["browse", "Browse", Compass], ["shelf", "My shelf", Library], ["read", "Reader", BookOpen]];

export default function WebApp() {
  const [tab, setTab] = useState("home");
  const [open, setOpen] = useState(null);
  const [genre, setGenre] = useState(null);
  const [resume, setResume] = useState(null);
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState("");
  const { titles, files } = useStore();

  useEffect(() => {
    let stop;
    watchAccount(setUser, () => setNotice("Sync failed. Your data is still saved on this device.")).then((s) => (stop = s));
    return () => stop?.();
  }, []);

  const go = (next) => {
    const apply = () => { setTab(next); window.scrollTo(0, 0); };
    if (document.startViewTransition) document.startViewTransition(() => flushSync(apply));
    else apply();
  };

  const account = () => {
    if (!cloudEnabled) return setNotice("Google sign-in isn't set up yet. Your lists are saved on this device.");
    (user ? signOut() : signIn()).catch(() => setNotice("Sign-in didn't finish. Please try again."));
  };

  const nav = TABS.map(([id, label, Icon]) => (
    <button key={id} type="button" className="web-tab" aria-current={tab === id ? "page" : undefined}
      onClick={() => { if (id === "read") setResume(null); go(id); }}>
      <Icon className="w-4 h-4" /> {label}
    </button>
  ));

  return (
    <>
      <Splash />
      <div className="gl-silkbg" aria-hidden="true" />
      {tab !== "read" && (
        <>
          <header className="web-top glass flex items-center gap-2 p-2">
            <img src={emblem} alt="" className="h-10 w-10 rounded-full" />
            <span className="gl-heading">Gladhwa</span>
            <nav className="ml-4 flex gap-1">{nav}</nav>
            <span className="flex-1" />
            <button type="button" className="gl-btn-ghost" onClick={account}>
              {user ? <LogOut className="w-4 h-4" /> : <LogIn className="w-4 h-4" />} {user ? "Sign out" : "Sign in"}
            </button>
            <OverflowMenu items={[
              { label: "Light / dark theme", icon: Moon, onClick: () => document.documentElement.classList.toggle("dark") },
              { label: "Get the apps", icon: Download, onClick: () => window.open(`${REPO}/releases`, "_blank", "noopener") },
              { label: "Source code", icon: Info, onClick: () => window.open(REPO, "_blank", "noopener") },
            ]} />
          </header>
          <nav className="web-dock glass">{nav}</nav>
        </>
      )}
      {notice && <button type="button" className="glass fixed left-1/2 top-20 z-50 w-[min(28rem,90%)] -translate-x-1/2 rounded-2xl p-3 text-sm" onClick={() => setNotice("")}>{notice}</button>}
      {tab === "read" ? (
        <Reader resume={resume} onClose={() => go("home")} />
      ) : (
        <main className="web-main">
          {tab === "home" && <Home titles={titles} files={files} onOpen={setOpen} onRead={(n) => { setResume(n); go("read"); }} onGenre={(g) => { setGenre(g); go("browse"); }} />}
          {tab === "browse" && <Browse titles={titles} genre={genre} onGenre={setGenre} onOpen={setOpen} />}
          {tab === "shelf" && <Shelves titles={titles} onOpen={setOpen} />}
          <p className="mt-10 text-center text-xs text-muted-foreground">Titles, rankings and summaries from AniList.</p>
        </main>
      )}
      {open && <TitleSheet key={open.id} item={open} onClose={() => setOpen(null)} />}
    </>
  );
}
