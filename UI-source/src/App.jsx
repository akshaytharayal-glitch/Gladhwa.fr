import React, { useState, useEffect, useMemo } from "react";
import { useDownloader } from "@/hooks/useDownloader";
import { useDeviceSync } from "@/hooks/useDeviceSync";
import DownloadTab from "@/components/DownloadTab";
import SearchTab from "@/components/SearchTab";
import QueueTab from "@/components/QueueTab";
import LogPanel from "@/components/LogPanel";
import SettingsTab from "@/components/SettingsTab";
import LibraryTab from "@/components/LibraryTab";
import ResumeBar from "@/components/ResumeBar";
import ConfirmQuitDialog from "@/components/ConfirmQuitDialog";
import SyncTab from "@/components/sync/SyncTab";
import ConnectPrompt, { RailBadge } from "@/components/sync/ConnectPrompt";
import { railBadge } from "@/components/sync/connectView";
import { pickTargets } from "@/components/sync/syncView";
import { librarySeriesKey, openInSyncTarget } from "@/components/sync/libraryView";
import { findQueueArgs } from "@/components/sync/findView";
import { useConfigOps } from "@/components/sync/useConfigOps";
import { configRefusalCopy } from "@/components/sync/copy";
import appIcon from "../build-resources/icon.png";
import HomeTab from "@/components/discover/HomeTab";
import DiscoverTab from "@/components/discover/DiscoverTab";
import MyListTab from "@/components/discover/MyListTab";
import DetailModal from "@/components/discover/DetailModal";
import OverflowMenu from "@/components/OverflowMenu";
import Splash from "@/components/Splash";
import AboutDialog from "@/components/AboutDialog";
import { useMyList } from "@/lib/discoverStore";
import { clearManhwaCache } from "@/lib/anilist";
import { installSilkTouch } from "@/lib/silkTouch";
import {
  Download,
  Search,
  ListOrdered,
  Terminal,
  Settings,
  FolderSync,
  Home,
  Compass,
  Heart,
  BookOpen,
  Moon,
  RotateCw,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Tab definitions — each tab has an ID, label, and icon.
// Search sits between New and Queue: cross-site discovery feeds the same
// queue the New tab does, so the visual order matches the user's flow:
//   Search (find URL) → New (configure if needed) → Queue (running)
// Sync is inserted just above Settings, and only while Device Sync is on
// (App's `tabs` memo below).
const BASE_TABS = [
  { id: "home", label: "Home", icon: Home },
  { id: "discover", label: "Discover", icon: Compass },
  { id: "mylist", label: "My List", icon: Heart },
  { id: "new", label: "New", icon: Download },
  { id: "search", label: "Search", icon: Search },
  { id: "queue", label: "Queue", icon: ListOrdered },
  { id: "logs", label: "Logs", icon: Terminal },
  { id: "settings", label: "Settings", icon: Settings },
];
const SYNC_TAB = { id: "sync", label: "Sync", icon: FolderSync };

export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [downloadDraft, setDownloadDraft] = useState(null);
  // When the SearchTab slow-sites callout's "Manage in Settings" link fires, we
  // jump to the Settings tab AND preselect its Search category. Null the rest of
  // the time so a manual Settings visit (via the rail) lands on the default pane
  // — the rail button clears it below.
  const [settingsCategory, setSettingsCategory] = useState(null);

  // Discovery pages (Home / Discover / My List)
  const myList = useMyList();
  const [detail, setDetail] = useState(null);
  const [genre, setGenre] = useState(null);
  const [nonce, setNonce] = useState(0);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [themeChoice, setThemeChoice] = useState(() => {
    try { return localStorage.getItem("gladhwa:theme"); } catch { return null; }
  });
  const closeDetail = React.useCallback(() => setDetail(null), []);
  useEffect(() => installSilkTouch(), []);

  // Central hook that manages all download state and Electron IPC
  const dl = useDownloader();

  // Device Sync, mounted once here so its event subscription lives as long as
  // the window: the Sync tab and Settings → Sync both read this one instance
  // (hooks/useDeviceSync.js). `sync.enabled` is the service's live state, not
  // the saved setting, so the tab appears only once the service has started.
  const sync = useDeviceSync();
  // The Sync tab's per-visit view (picked target, tile filter, query, sort,
  // dismissed last-run cards) lives here, not in the tab: App unmounts tabs
  // on every switch (UI-pass U2-14; components/sync/SyncTab.jsx `view`).
  // `focus` {seriesKey} is the Library's Open in Sync (U4-5): the tab opens
  // that series' detail once its plan holds the row, then clears it.
  const [syncView, setSyncView] = useState({ targetId: null, tile: null, query: "", sort: "copy", dismissed: {}, focus: null });
  const patchSyncView = React.useCallback((patch) => setSyncView((v) => ({ ...v, ...patch })), []);
  // The Sync rail badge (UI-pass U3-14, components/sync/connectView.js
  // railBadge): series count on connected targets + red / pulsing dot.
  const syncBadge = useMemo(
    () => (sync.enabled ? railBadge({ targets: (sync.config && sync.config.targets) || [], plans: sync.plans, devices: sync.devices, folderPresence: sync.folderPresence, job: sync.job, dismissed: syncView.dismissed }) : null),
    [sync.enabled, sync.config, sync.plans, sync.devices, sync.folderPresence, sync.job, syncView.dismissed]
  );
  // The target the Sync tab is showing, resolved the way SyncTab resolves it
  // (pickTargets, else the first): connect cards for it stay hidden while the
  // tab is open, so they don't cover its dock (U3-13).
  const syncShownTarget = useMemo(() => {
    if (activeTab !== "sync" || !sync.enabled) return null;
    const list = pickTargets((sync.config && sync.config.targets) || [], sync.devices, sync.folderPresence);
    const picked = list.find((x) => x.target.id === syncView.targetId) || list[0] || null;
    return picked ? picked.target.id : null;
  }, [activeTab, sync.enabled, sync.config, sync.devices, sync.folderPresence, syncView.targetId]);
  const syncTargets = useMemo(() => (sync.config && sync.config.targets) || [], [sync.config]);
  // The Library's chip + Sync line (U4-3/4): null while sync is off or the
  // status hasn't loaded (no chips rather than wrong ones).
  const syncLibrary = useMemo(
    () => (sync.enabled && sync.libraryStatus ? { bySeries: sync.libraryStatus.bySeries || {}, targets: syncTargets } : null),
    [sync.enabled, sync.libraryStatus, syncTargets]
  );
  const openInSync = React.useCallback(
    (folderPath) => {
      const rows = sync.libraryStatus && sync.libraryStatus.bySeries ? sync.libraryStatus.bySeries[folderPath] : null;
      patchSyncView({ targetId: openInSyncTarget(rows, syncTargets), tile: null, query: "", focus: { seriesKey: librarySeriesKey(folderPath) } });
      setActiveTab("sync");
    },
    [sync.libraryStatus, syncTargets, patchSyncView]
  );

  // Single find source (U4-6/7): {token, targetId, targetName, folder, query,
  // searched, error}. Set by the Sync tab's "Find source", searched once by
  // SearchTab, cleared by the banner's ✕ or once a download is queued.
  const [findFor, setFindFor] = useState(null);
  const [seed, setSeed] = useState(null);
  const syncOps = useConfigOps(sync);
  // A download started from Search while the banner is up: link it to the
  // folder FIRST (config-op add-alias), then queue; a refused link queues
  // nothing and says why on the banner. Komikku follows the target (U4-8).
  // `opts` is SearchTab's { recipe } (a "search" recipe, lib/queueRecipe.js);
  // the target's komikku flag rides in its extraArgs, which win over the
  // dialog and the Settings defaults when the download starts.
  const startFoundDownload = async (f, url, opts) => {
    const r = await syncOps.run("add-alias", { targetId: f.targetId, alias: { url, deviceFolder: f.folder } });
    if (!r || r.ok === false) {
      setFindFor((x) => (x && x.token === f.token ? { ...x, error: configRefusalCopy(r, f.targetName) } : x));
      return;
    }
    const t = syncTargets.find((x) => x.id === f.targetId);
    const recipe = opts?.recipe;
    const withTarget = recipe
      ? {
          recipe: {
            ...recipe,
            input: {
              ...recipe.input,
              extraArgs: { ...(recipe.input?.extraArgs || {}), ...findQueueArgs(t) },
            },
          },
        }
      : opts;
    dl.queueDownload(url, withTarget);
    setFindFor((x) => (x && x.token === f.token ? null : x));
    setActiveTab("queue");
  };

  const findTitle = (title) => {
    setDetail(null);
    setSeed({ query: title, token: Date.now() });
    setActiveTab("search");
  };

  const tabs = useMemo(() => {
    if (!sync.enabled) return BASE_TABS;
    const at = BASE_TABS.findIndex((t) => t.id === "settings");
    return [...BASE_TABS.slice(0, at), SYNC_TAB, ...BASE_TABS.slice(at)];
  }, [sync.enabled]);

  // Turning sync off while its tab is open would leave the view on a tab the
  // rail no longer shows; land on Settings, where the switch that did it is.
  useEffect(() => {
    if (activeTab === "sync" && !sync.enabled) setActiveTab("settings");
  }, [activeTab, sync.enabled]);

  // Follow the system theme unless one was picked from the 3-dot menu.
  useEffect(() => {
    const apply = (theme) => document.documentElement.classList.toggle("dark", (themeChoice || theme) === "dark");
    if (!window.electronAPI) {
      apply("dark"); // browser dev mode
      return;
    }
    window.electronAPI.getTheme().then(apply);
    return window.electronAPI.onThemeChanged(apply);
  }, [themeChoice]);

  const toggleTheme = () => {
    const next = document.documentElement.classList.contains("dark") ? "light" : "dark";
    try { localStorage.setItem("gladhwa:theme", next); } catch { /* session only */ }
    setThemeChoice(next);
  };

  // Pages slide up or down following their order on the rail.
  const order = ["library", ...tabs.map((t) => t.id)];
  const position = order.indexOf(activeTab);
  const previous = React.useRef(position);
  const direction = React.useRef("gl-page-next");
  if (previous.current !== position) {
    direction.current = position > previous.current ? "gl-page-next" : "gl-page-prev";
    previous.current = position;
  }
  const railIndex = tabs.findIndex((t) => t.id === activeTab);

  // Count for the queue badge (running + queued).
  // Memoized — Object.values + filter + length is cheap individually but
  // App re-renders on every dl state update (~10x/sec during a download
  // due to flushInterval). useMemo recomputes only when activeDownloads
  // or queue actually change, so render cost stays flat as the
  // activeDownloads dict accumulates completed entries (cleared via
  // QueueTab's "Clear completed" button rather than aggressively).
  const activeCount = useMemo(
    () =>
      Object.values(dl.activeDownloads || {}).filter((d) => d.status === "running").length
      + (dl.queue || []).length,
    [dl.activeDownloads, dl.queue]
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden relative">
      <div className="gl-silkbg" aria-hidden="true" />
      {/* ── Sidebar ── */}
      <nav className="gl-noscroll flex flex-col items-center glass w-16 shrink-0 overflow-y-auto py-3 gap-1">
        {/* App icon at the top — click to open Library */}
        <button
          onClick={() => setActiveTab("library")}
          title="Library"
          className={cn(
            "flex shrink-0 items-center justify-center w-12 h-12 mb-2 rounded-full transition-all duration-300 hover:rotate-6",
            activeTab === "library"
              ? "bg-primary/15 ring-1 ring-primary/40"
              : "bg-primary/10 hover:bg-primary/20"
          )}
        >
          <img
            src={appIcon}
            alt=""
            className="h-11 w-11 rounded-full object-contain"
            draggable={false}
          />
        </button>

        {/* Tab buttons */}
        <div className="relative flex flex-col items-center gap-1">
        {railIndex >= 0 && (
          <span aria-hidden="true" className="absolute top-0 h-12 w-12 rounded-2xl bg-primary/15 ring-1 ring-primary/40 transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)]"
            style={{ transform: `translateY(${railIndex * 3.25}rem)` }} />
        )}
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => {
                // A manual Settings visit resets any callout-forced category so
                // it opens on the default (General) pane, not Search.
                if (tab.id === "settings") setSettingsCategory(null);
                setActiveTab(tab.id);
              }}
              title={tab.label}
              className={cn(
                "relative flex shrink-0 flex-col items-center justify-center w-12 h-12 rounded-2xl",
                "transition-all duration-150",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              )}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[9px] mt-0.5 font-medium">{tab.label}</span>

              {/* Number badge on queue tab */}
              {tab.id === "queue" && activeCount > 0 && (
                <div className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center px-1">
                  {activeCount}
                </div>
              )}

              {/* Sync: series count, plus a red (problem) or pulsing (job) dot. */}
              {tab.id === "sync" && <RailBadge badge={syncBadge} />}

              {/* Red dot on logs tab when there's a recent error */}
              {/* UIR-2: skip trailing 'divider' entries (a completion divider is
                  appended after the final error line, which would otherwise
                  suppress the dot exactly on a failed run). */}
              {tab.id === "logs" &&
                (() => {
                  const logs = dl.logs || [];
                  let i = logs.length - 1;
                  while (i >= 0 && logs[i]?.level === "divider") i--;
                  return i >= 0 && logs[i]?.level === "error";
                })() &&
                activeTab !== "logs" && (
                  <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
                )}
            </button>
          );
        })}
        </div>
      </nav>

      {/* ── Main Content Area ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Tab header bar */}
        <div className="relative z-30 flex items-center justify-between px-5 py-2 glass">
          <h1 key={activeTab} className="gl-heading gl-rise">
            {activeTab === "library"
              ? "Library"
              : tabs.find((t) => t.id === activeTab)?.label}
          </h1>
          <OverflowMenu
            items={[
              { label: "Home", icon: Home, onClick: () => setActiveTab("home") },
              { label: "Library", icon: BookOpen, onClick: () => setActiveTab("library") },
              { label: "My List", icon: Heart, onClick: () => setActiveTab("mylist") },
              { label: "Refresh rankings", icon: RotateCw, onClick: () => { clearManhwaCache(); setNonce((n) => n + 1); setActiveTab("home"); } },
              { label: "Light / dark theme", icon: Moon, onClick: toggleTheme },
              { label: "About Gladhwa", icon: Info, onClick: () => setAboutOpen(true) },
            ]}
          />
        </div>

        {/* Tab content area */}
        <div key={activeTab} className={cn("flex-1 min-h-0 overflow-hidden", direction.current)}>
          {activeTab === "home" && (
            <HomeTab onOpen={setDetail} onFind={findTitle} myList={myList} nonce={nonce}
              onGenre={(g) => { setGenre(g); setActiveTab("discover"); }} />
          )}
          {activeTab === "discover" && (
            <DiscoverTab genre={genre} onGenre={setGenre} onOpen={setDetail} myList={myList} nonce={nonce} />
          )}
          {activeTab === "mylist" && (
            <MyListTab myList={myList} onOpen={setDetail} onBrowse={() => setActiveTab("discover")} />
          )}
          {activeTab === "library" && (
            <LibraryTab
              // LibraryTab passes a "library" recipe; Settings are applied
              // when the download starts (lib/queueRecipe.js).
              onStartDownload={dl.queueDownload}
              onSwitchTab={setActiveTab}
              settings={dl.settings}
              onSaveSettings={dl.saveSettings}
              libraryEntries={dl.libraryEntries}
              libraryLoading={dl.libraryLoading}
              loadLibrary={dl.loadLibrary}
              updateCheck={dl.updateCheck}
              syncLibrary={syncLibrary}
              onOpenInSync={openInSync}
            />
          )}
          {activeTab === "new" && (
            <DownloadTab
              onStartDownload={dl.queueDownload}
              settings={dl.settings}
              draft={downloadDraft}
              onDraftChange={setDownloadDraft}
              onDraftConsumed={() => setDownloadDraft(null)}
            />
          )}
          {activeTab === "search" && (
            <SearchTab
              searchState={dl.searchState}
              searchLogs={dl.searchLogs}
              runSearch={dl.runSearch}
              cancelSearch={dl.cancelSearch}
              clearSearchLogs={dl.clearSearchLogs}
              settings={dl.settings}
              onSaveSettings={dl.saveSettings}
              resumable={dl.resumable}
              onResumeDownload={async (item) => {
                // Resume now routes through the serial queue; jump to the Queue
                // tab so the user sees it land (running or queued). Skip the jump
                // on a dedupe no-op / missing-API result.
                const r = await dl.resumeDownload(item);
                if (r && r.status !== "duplicate" && r.status !== "noop") {
                  setActiveTab("queue");
                }
              }}
              searchSiteHealth={dl.searchSiteHealth}
              onManageSources={() => {
                setSettingsCategory("search");
                setActiveTab("settings");
              }}
              findFor={findFor}
              seed={seed}
              onSeedUsed={() => setSeed(null)}
              onFindSearched={(token) => setFindFor((x) => (x && x.token === token ? { ...x, searched: true } : x))}
              onDismissFind={() => setFindFor(null)}
              onStartDownload={(url, opts) => {
                // Linked only once the find's own search has started
                // (SearchTab defers it behind a running search, R13);
                // before that the results on screen belong to another query.
                if (findFor && findFor.searched) {
                  startFoundDownload(findFor, url, opts);
                  return;
                }
                // `opts` is a "search" recipe. settings.defaults go UNDER the
                // search's own args when the download starts
                // (lib/queueRecipe.js), so format / quality / image workers /
                // etc. follow Settings saved while the item waits.
                dl.queueDownload(url, opts);
                setActiveTab("queue");
              }}
            />
          )}
          {activeTab === "queue" && (
            <QueueTab
              activeDownloads={dl.activeDownloads}
              queue={dl.queue}
              currentDownloadId={dl.currentDownloadId}
              onCancel={dl.cancelDownload}
              onRemoveFromQueue={dl.removeFromQueue}
              onStartQueuedNow={dl.startQueuedNow}
              onClearCompleted={dl.clearCompleted}
            />
          )}
          {activeTab === "logs" && (
            <LogPanel
              logs={dl.logs}
              onClearLogs={dl.clearLogs}
              settings={dl.settings}
              onSaveSettings={dl.saveSettings}
            />
          )}
          {activeTab === "sync" && sync.enabled && (
            <SyncTab
              sync={sync}
              view={syncView}
              onView={patchSyncView}
              libraryEntries={dl.libraryEntries}
              loadLibrary={dl.loadLibrary}
              onOpenSettings={(category) => {
                setSettingsCategory(category === "general" || category === "search" ? category : "sync");
                setActiveTab("settings");
              }}
              onFindSource={(f) => {
                setFindFor({ ...f, token: Date.now(), searched: false, error: null });
                setActiveTab("search");
              }}
              // Sync's row args (multi-source, fallback sites, komikku) over
              // settings.defaults, applied when the download starts
              // ("defaultsPlus" in lib/queueRecipe.js). Returns the promise:
              // FindSourcesSheet awaits it.
              onQueueDownload={(url, args) =>
                dl.queueDownload(url, { recipe: { kind: "defaultsPlus", input: { jobArgs: args || {} } } })
              }
              searchSettings={{ seededOnly: dl.settings?.searchOpts?.seededOnly, collapseSplits: dl.settings?.collapseSplits, multiSource: dl.settings?.searchOpts?.multiSource }}
            />
          )}
          {activeTab === "settings" && (
            <SettingsTab
              settings={dl.settings}
              onSave={dl.saveSettings}
              searchSiteHealth={dl.searchSiteHealth}
              initialCategory={settingsCategory}
              sync={sync}
              libraryEntries={dl.libraryEntries}
              libraryLoading={dl.libraryLoading}
              loadLibrary={dl.loadLibrary}
            />
          )}
        </div>

        {/* Resume bar — pinned at the bottom, visible when unfinished downloads exist */}
        <ResumeBar
          resumable={dl.resumable}
          onResume={async (item) => {
            // Serial-queue the resume (bug fix) and surface it: jump to the Queue
            // tab on accept. Skip on a dedupe no-op / missing-API result.
            const r = await dl.resumeDownload(item);
            if (r && r.status !== "duplicate" && r.status !== "noop") {
              setActiveTab("queue");
            }
          }}
          onDelete={dl.deleteTemp}
          onRefresh={dl.refreshResumable}
        />
      </div>

      {/* Quit confirmation — self-contained (subscribes to main's
          "confirm-quit" push, renders null the rest of the time). Sits outside
          the tab-content area so it overlays whatever tab is open. */}
      <ConfirmQuitDialog />
      <Splash />

      <DetailModal item={detail} onClose={closeDetail} onFind={findTitle}
        saved={!!detail && myList.has(detail.id)} onToggle={myList.toggle} />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />

      {/* Device Sync connect cards (UI-pass U3): bottom-right over any tab,
          non-blocking. Review lands on the Sync tab's series list for that
          target (U3-2). */}
      {sync.enabled && (
        <ConnectPrompt
          sync={sync}
          hiddenTargetId={syncShownTarget}
          onReview={(targetId) => {
            if (targetId) patchSyncView({ targetId, tile: null });
            setActiveTab("sync");
          }}
        />
      )}
    </div>
  );
}
