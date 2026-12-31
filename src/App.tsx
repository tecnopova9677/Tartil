import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  BookOpenText,
  GraduationCap,
  Menu,
  Mic,
  Moon,
  Search,
  Settings,
  Sun,
  Volume2,
} from 'lucide-react';
import {
  AppSettings,
  AppTab,
  BookmarkItem,
  HifzPlanState,
  HifzSubTab,
  MistakeRecord,
  OttomanPlanState,
  RecitationHistoryEntry,
  TafsirSlug,
  TranslationEdition,
  VerseSelectionTarget,
} from './types/quran';
import { getAyahAudioUrl, getJuzForPage, getSurahMeta, SURAHS } from './data/surahs';
import { fetchMushafPage } from './services/quranApi';
import { useWakeLock } from './hooks/useWakeLock';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { getCachedAudioBlob } from './utils/offlineDb';
import { UI_LABELS } from './i18n/uiLabels';
import { MushafReaderView } from './components/MushafReaderView';
import { VerseActionSheet } from './components/VerseActionSheet';
import { PageJumpModal } from './components/PageJumpModal';
import { TajweedCorrectionView } from './components/TajweedCorrectionView';
import { HifzStudioView } from './components/HifzStudioView';
import { TafsirExplorerView } from './components/TafsirExplorerView';
import { PlanSettingsView } from './components/PlanSettingsView';
import { AudioBar } from './components/AudioBar';
import { ReciterManagerModal } from './components/ReciterManagerModal';

const STORAGE_KEYS = {
  settings: 'taratil_settings_v1',
  mistakes: 'taratil_mistakes_v1',
  bookmarks: 'taratil_bookmarks_v1',
  plan: 'taratil_plan_v1',
  ottomanPlan: 'taratil_ottoman_plan_v1',
  history: 'taratil_history_v1',
  lastPage: 'taratil_last_page_v1',
};

const DEFAULT_SETTINGS: AppSettings = {
  defaultMushaf: 'tajweed',
  defaultTranslation: 'uyghur_saleh',
  defaultTafsir: 'uyghur-mokhtasar',
  selectedReciterId: 'husary',
  customReciters: [],
  playbackSpeed: 1,
  tajweedStrictMode: false,
  tajweedColors: true,
  autoAdvancePage: true,
  hideAyahMarkers: false,
  highlightMistakesHistory: true,
  soundAlerts: true,
  hapticAlerts: true,
  darkMode: false,
  fontScale: 1,
  uiLanguage: 'tr',
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface NavEntry {
  tab: AppTab;
  hifzSubTab: HifzSubTab;
  pageNumber: number;
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {}),
  }));

  const [pageNumber, setPageNumber] = useState<number>(() => {
    const saved = loadJson<number>(STORAGE_KEYS.lastPage, 562);
    return Math.max(1, Math.min(604, Number(saved) || 1));
  });

  const [activeTab, setActiveTab] = useState<AppTab>('mushaf');
  const [hifzSubTab, setHifzSubTab] = useState<HifzSubTab>('course');
  const [navStack, setNavStack] = useState<NavEntry[]>([]);

  const [selectedTarget, setSelectedTarget] = useState<VerseSelectionTarget | null>(null);
  const [jumpModalOpen, setJumpModalOpen] = useState(false);
  const [reciterModalOpen, setReciterModalOpen] = useState(false);

  const [startVerseKey, setStartVerseKey] = useState<string | undefined>(undefined);
  const [startWordPosition, setStartWordPosition] = useState<number | undefined>(undefined);

  const [mistakes, setMistakes] = useState<MistakeRecord[]>(() =>
    loadJson<MistakeRecord[]>(STORAGE_KEYS.mistakes, [])
  );
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    loadJson<BookmarkItem[]>(STORAGE_KEYS.bookmarks, [])
  );
  const [plan, setPlan] = useState<HifzPlanState>(() => {
    const loaded = loadJson<HifzPlanState>(STORAGE_KEYS.plan, {
      dailyPagesGoal: 2,
      completedPagesToday: [],
      memorizedSurahs: [],
      lastReadPage: 1,
      lastUpdatedDate: todayIso(),
    });
    if (loaded.lastUpdatedDate !== todayIso()) {
      return { ...loaded, completedPagesToday: [], lastUpdatedDate: todayIso() };
    }
    return loaded;
  });

  const [ottomanPlan, setOttomanPlan] = useState<OttomanPlanState>(() =>
    loadJson<OttomanPlanState>(STORAGE_KEYS.ottomanPlan, {
      currentJuz: 30,
      completedPages: [],
      dailyLog: {},
    })
  );

  const [recitationHistory, setRecitationHistory] = useState<RecitationHistoryEntry[]>(() =>
    loadJson<RecitationHistoryEntry[]>(STORAGE_KEYS.history, [])
  );

  const [isMicActive, setIsMicActive] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [audioQueue, setAudioQueue] = useState<string[]>([]);
  const [audioQueueIdx, setAudioQueueIdx] = useState<number>(-1);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const isOnline = useOnlineStatus();
  const { isLocked: wakeLocked, idleReleased } = useWakeLock(isMicActive || isAudioPlaying);
  const ui = UI_LABELS[settings.uiLanguage];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle('dark', settings.darkMode);
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.lastPage, JSON.stringify(pageNumber));
    } catch {
      // ignore
    }
  }, [pageNumber]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.mistakes, JSON.stringify(mistakes));
    } catch {
      // ignore
    }
  }, [mistakes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.plan, JSON.stringify(plan));
    } catch {
      // ignore
    }
  }, [plan]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ottomanPlan, JSON.stringify(ottomanPlan));
    } catch {
      // ignore
    }
  }, [ottomanPlan]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(recitationHistory.slice(0, 60)));
    } catch {
      // ignore
    }
  }, [recitationHistory]);

  // Apply playbackSpeed live if audio is playing
  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.playbackRate = settings.playbackSpeed || 1;
    }
  }, [settings.playbackSpeed]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const pushHistoryEntry = useCallback((entry: NavEntry) => {
    setNavStack((prev) => {
      const top = prev[prev.length - 1];
      if (top && top.tab === entry.tab && top.hifzSubTab === entry.hifzSubTab && top.pageNumber === entry.pageNumber) {
        return prev;
      }
      return [...prev.slice(-30), entry];
    });
    try {
      window.history.pushState({ taratil: true, ts: Date.now() }, '');
    } catch {
      // ignore
    }
  }, []);

  const navigateTo = useCallback(
    (nextTab: AppTab, nextSubTab?: HifzSubTab, nextPage?: number) => {
      pushHistoryEntry({
        tab: activeTab,
        hifzSubTab,
        pageNumber,
      });
      setActiveTab(nextTab);
      if (nextSubTab) setHifzSubTab(nextSubTab);
      if (typeof nextPage === 'number') setPageNumber(nextPage);
    },
    [activeTab, hifzSubTab, pageNumber, pushHistoryEntry]
  );

  // Single-step Back handler: closes sheets -> pops internal stack -> returns to Mushaf
  const handleBackOneStep = useCallback(() => {
    if (selectedTarget) {
      setSelectedTarget(null);
      return true;
    }
    if (reciterModalOpen) {
      setReciterModalOpen(false);
      return true;
    }
    if (jumpModalOpen) {
      setJumpModalOpen(false);
      return true;
    }
    if (navStack.length > 0) {
      const prevEntry = navStack[navStack.length - 1];
      setNavStack((prev) => prev.slice(0, -1));
      setActiveTab(prevEntry.tab);
      setHifzSubTab(prevEntry.hifzSubTab);
      setPageNumber(prevEntry.pageNumber);
      return true;
    }
    if (activeTab !== 'mushaf') {
      setActiveTab('mushaf');
      return true;
    }
    return false;
  }, [selectedTarget, reciterModalOpen, jumpModalOpen, navStack, activeTab]);

  useEffect(() => {
    try {
      window.history.replaceState({ taratilRoot: true }, '');
      window.history.pushState({ taratil: true }, '');
    } catch {
      // ignore
    }
    const onPopState = () => {
      handleBackOneStep();
      try {
        window.history.pushState({ taratil: true }, '');
      } catch {
        // ignore
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [handleBackOneStep]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleChangePage = useCallback((p: number) => {
    const safe = Math.max(1, Math.min(604, Math.round(p)));
    setPageNumber(safe);
    setStartVerseKey(undefined);
    setStartWordPosition(undefined);
  }, []);

  const handleLogMistake = useCallback((m: Omit<MistakeRecord, 'createdAt' | 'resolved'>) => {
    setMistakes((prev) => {
      const idx = prev.findIndex((item) => item.id === m.id);
      if (idx >= 0) {
        if (!prev[idx].resolved) {
          const next = [...prev];
          next[idx] = { ...prev[idx], score: m.score, spokenText: m.spokenText };
          return next;
        }
        return prev;
      }
      return [{ ...m, createdAt: Date.now(), resolved: false }, ...prev];
    });
  }, []);

  const handleResolveMistake = useCallback(
    (id: string) => {
      setMistakes((prev) =>
        prev.map((m) => (m.id === id ? { ...m, resolved: true, resolvedAt: Date.now() } : m))
      );
      showToast('Hata öğrenildi olarak işaretlendi.');
    },
    [showToast]
  );

  const handleRecordSession = useCallback(
    (session: { pageNumber: number; accuracy: number; wrongCount: number; source: 'mushaf' | 'tajweed' | 'course' | 'exam' }) => {
      const sm = [...SURAHS].reverse().find((s) => s.startPage <= session.pageNumber) || SURAHS[0];
      const entry: RecitationHistoryEntry = {
        id: `sess-${Date.now()}`,
        timestamp: Date.now(),
        pageNumber: session.pageNumber,
        surahLabel: sm.nameTurkish,
        accuracy: session.accuracy,
        wrongCount: session.wrongCount,
        skippedCount: 0,
        extraCount: 0,
        source: session.source,
      };
      setRecitationHistory((prev) => [entry, ...prev].slice(0, 60));
      const todayKey = todayIso();
      setOttomanPlan((prev) => ({
        ...prev,
        dailyLog: { ...prev.dailyLog, [todayKey]: (prev.dailyLog[todayKey] || 0) + 1 },
      }));
    },
    []
  );

  const handleTogglePageBookmark = useCallback(() => {
    setBookmarks((prev) => {
      const existing = prev.find((b) => b.pageNumber === pageNumber && !b.verseKey);
      if (existing) {
        showToast(`Sayfa ${pageNumber} ayracı kaldırıldı.`);
        return prev.filter((b) => b.id !== existing.id);
      }
      const surahForPage =
        [...SURAHS].reverse().find((s) => s.startPage <= pageNumber) || SURAHS[0];
      showToast(`Sayfa ${pageNumber} ayraçlara eklendi.`);
      return [
        {
          id: `p-${pageNumber}-${Date.now()}`,
          pageNumber,
          surah: surahForPage.number,
          label: `${surahForPage.nameTurkish} · Cüz ${getJuzForPage(pageNumber)}`,
          createdAt: Date.now(),
        },
        ...prev,
      ];
    });
  }, [pageNumber, showToast]);

  const handleBookmarkVerse = useCallback(
    (target: VerseSelectionTarget) => {
      const sm = getSurahMeta(target.surah);
      setBookmarks((prev) => {
        if (prev.some((b) => b.verseKey === target.verseKey)) {
          showToast('Bu ayet zaten ayraçlarda.');
          return prev;
        }
        showToast(`${sm.nameTurkish} ${target.ayah} kaydedildi.`);
        return [
          {
            id: `v-${target.verseKey}-${Date.now()}`,
            pageNumber: target.pageNumber,
            verseKey: target.verseKey,
            surah: target.surah,
            ayah: target.ayah,
            label: `${sm.nameTurkish} · Ayet ${target.ayah}`,
            createdAt: Date.now(),
          },
          ...prev,
        ];
      });
    },
    [showToast]
  );

  const handleStartHifzFromTarget = useCallback(
    (target: VerseSelectionTarget, mode: 'tajweed' | 'course' | 'exam') => {
      setSelectedTarget(null);
      setStartVerseKey(target.verseKey);
      setStartWordPosition(target.wordPosition);
      setPageNumber(target.pageNumber);
      if (mode === 'tajweed') {
        navigateTo('tajweed', undefined, target.pageNumber);
      } else {
        navigateTo('hifz', mode, target.pageNumber);
      }
    },
    [navigateTo]
  );

  const stopAudio = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    setAudioQueue([]);
    setAudioQueueIdx(-1);
    setIsAudioPlaying(false);
  }, []);

  const playPageAudio = useCallback(async () => {
    if (isAudioPlaying) {
      stopAudio();
      return;
    }
    try {
      const data = await fetchMushafPage(pageNumber, false);
      const keys = data.verses.map((v) => v.verseKey);
      if (keys.length > 0) {
        setAudioQueue(keys);
        setAudioQueueIdx(0);
      }
    } catch {
      showToast('Ses oynatılamadı.');
    }
  }, [isAudioPlaying, pageNumber, showToast, stopAudio]);

  useEffect(() => {
    if (audioQueueIdx < 0 || audioQueueIdx >= audioQueue.length) return;
    const key = audioQueue[audioQueueIdx];
    const [s, a] = key.split(':').map(Number);
    let cancelled = false;
    let objectUrl: string | null = null;

    if (audioElRef.current) {
      audioElRef.current.pause();
    }

    const startPlayback = async () => {
      let src = getAyahAudioUrl(settings.selectedReciterId, s, a, settings.customReciters);
      try {
        const cachedBlob = await getCachedAudioBlob(settings.selectedReciterId, key);
        if (cachedBlob) {
          objectUrl = URL.createObjectURL(cachedBlob);
          src = objectUrl;
        }
      } catch {
        // fallback to network URL
      }
      if (cancelled) {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        return;
      }
      const audio = new Audio(src);
      audio.playbackRate = settings.playbackSpeed || 1;
      audioElRef.current = audio;
      audio.onplay = () => setIsAudioPlaying(true);
      audio.onended = () => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        if (audioQueueIdx + 1 < audioQueue.length) {
          setAudioQueueIdx((i) => i + 1);
        } else if (settings.autoAdvancePage && pageNumber < 604) {
          const nextP = pageNumber + 1;
          setPageNumber(nextP);
          fetchMushafPage(nextP, false)
            .then((d) => {
              setAudioQueue(d.verses.map((v) => v.verseKey));
              setAudioQueueIdx(0);
            })
            .catch(() => stopAudio());
        } else {
          stopAudio();
        }
      };
      audio.onerror = () => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        stopAudio();
      };
      audio.play().catch(() => stopAudio());
    };

    void startPlayback();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [audioQueueIdx, audioQueue, settings.selectedReciterId, settings.customReciters, settings.playbackSpeed, settings.autoAdvancePage, pageNumber, stopAudio]);

  const togglePlayPauseAudio = useCallback(() => {
    const el = audioElRef.current;
    if (!el) return;
    if (isAudioPlaying) {
      el.pause();
      setIsAudioPlaying(false);
    } else {
      el.play().catch(() => {});
      setIsAudioPlaying(true);
    }
  }, [isAudioPlaying]);

  const activeMistakesCount = mistakes.filter((m) => !m.resolved).length;
  const isPageBookmarked = bookmarks.some((b) => b.pageNumber === pageNumber && !b.verseKey);
  const currentSurahForPage =
    [...SURAHS].reverse().find((s) => s.startPage <= pageNumber) || SURAHS[0];
  const juzNum = getJuzForPage(pageNumber);
  const hizbNum = Math.min(60, Math.max(1, Math.ceil(pageNumber / 10)));
  const currentAudioVerseKey = audioQueueIdx >= 0 ? audioQueue[audioQueueIdx] : null;
  const isOnMushaf = activeTab === 'mushaf';

  return (
    <div className="flex flex-col w-full h-[100dvh] overflow-hidden bg-[#FFFFFF] dark:bg-[#0E1311] text-[#111827] dark:text-[#ECE7DC]">
      {/* ULTRA-CLEAN TARTEEL TOP HEADER (matches all 10 reference videos!) */}
      <header className="shrink-0 h-12 px-2.5 sm:px-4 bg-[#FFFFFF] dark:bg-[#0E1311] border-b border-[#F3F4F6] dark:border-[#1E2A24] flex items-center justify-between gap-2 pt-safe">
        <div className="flex items-center gap-1.5 min-w-0">
          {isOnMushaf ? (
            <button
              type="button"
              onClick={() => setJumpModalOpen(true)}
              aria-label="Sure ve cüz listesi"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#111827] dark:text-[#ECE7DC] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleBackOneStep()}
              aria-label="Bir adım geri"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#111827] dark:text-[#ECE7DC] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          {/* Exact 2-line Surah / Page | Juz | Hizb header lockup */}
          <button
            type="button"
            onClick={() => (isOnMushaf ? setJumpModalOpen(true) : navigateTo('mushaf'))}
            className="text-left min-w-0 cursor-pointer"
          >
            <div className="text-[13px] font-bold leading-tight text-[#111827] dark:text-[#ECE7DC] truncate">
              {activeTab === 'mushaf'
                ? settings.uiLanguage === 'ug'
                  ? currentSurahForPage.nameUyghur
                  : settings.uiLanguage === 'ar'
                  ? currentSurahForPage.nameArabic
                  : currentSurahForPage.nameTurkish
                : activeTab === 'tajweed'
                ? ui.headers.tajweedTitle
                : activeTab === 'hifz'
                ? ui.headers.hifzTitle
                : activeTab === 'tafsir'
                ? ui.headers.tafsirTitle
                : ui.headers.settingsTitle}
            </div>
            <div className="text-[10.5px] leading-tight text-[#6B7280] dark:text-[#9CA3AF] tabular-nums truncate">
              {ui.headers.page} {pageNumber} | {ui.headers.juz} {juzNum} | {hizbNum}. {ui.headers.hizb}
            </div>
          </button>
        </div>

        {/* Right utility icons: Bookmark, Search, Audio, Theme, Settings Gear */}
        <div className="flex items-center gap-0.5 shrink-0">
          {isOnMushaf && (
            <>
              <button
                type="button"
                onClick={handleTogglePageBookmark}
                aria-label="Ayraç"
                className="w-8.5 h-8.5 rounded-full flex items-center justify-center text-[#374151] dark:text-[#D1D5DB] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <Bookmark className={`w-4.5 h-4.5 ${isPageBookmarked ? 'fill-emerald-600 text-emerald-600' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => void playPageAudio()}
                aria-label="Sayfayı dinle"
                className={`w-8.5 h-8.5 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer ${
                  isAudioPlaying ? 'text-emerald-600' : 'text-[#374151] dark:text-[#D1D5DB]'
                }`}
              >
                <Volume2 className="w-4.5 h-4.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setJumpModalOpen(true)}
            aria-label="Ara"
            className="w-8.5 h-8.5 rounded-full flex items-center justify-center text-[#374151] dark:text-[#D1D5DB] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <Search className="w-4.5 h-4.5" />
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ darkMode: !settings.darkMode })}
            aria-label="Tema"
            className="w-8.5 h-8.5 rounded-full flex items-center justify-center text-[#374151] dark:text-[#D4B16A] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            {settings.darkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
          </button>
          <button
            type="button"
            onClick={() => navigateTo('plan')}
            aria-label="Ayarlar"
            className={`w-8.5 h-8.5 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer ${
              activeTab === 'plan' ? 'text-emerald-600' : 'text-[#374151] dark:text-[#D1D5DB]'
            }`}
          >
            <Settings className="w-4.5 h-4.5" />
          </button>
        </div>
      </header>

      {/* MAIN CONTENT VIEWPORT */}
      <main className="flex-1 min-h-0 w-full flex flex-col overflow-hidden relative">
        {activeTab === 'mushaf' && (
          <MushafReaderView
            pageNumber={pageNumber}
            mushafStyle={settings.defaultMushaf}
            fontScale={settings.fontScale}
            darkMode={settings.darkMode}
            strictMode={settings.tajweedStrictMode}
            tajweedColors={settings.tajweedColors ?? true}
            autoAdvancePage={settings.autoAdvancePage}
            hideAyahMarkers={settings.hideAyahMarkers}
            highlightMistakesHistory={settings.highlightMistakesHistory}
            soundAlerts={settings.soundAlerts}
            hapticAlerts={settings.hapticAlerts}
            uiLanguage={settings.uiLanguage}
            mistakesCount={activeMistakesCount}
            mistakes={mistakes}
            playingVerseKey={currentAudioVerseKey}
            onChangePage={handleChangePage}
            onSelectTarget={setSelectedTarget}
            onOpenMistakes={() => navigateTo('hifz', 'mistakes', pageNumber)}
            onLogMistake={handleLogMistake}
            onRecordSession={handleRecordSession}
            onToggleTajweedColors={() =>
              updateSettings({ tajweedColors: !(settings.tajweedColors ?? true) })
            }
            onActiveMicChange={setIsMicActive}
            onAutoAdvanceNotice={showToast}
          />
        )}

        {activeTab === 'tajweed' && (
          <TajweedCorrectionView
            pageNumber={pageNumber}
            initialVerseKey={startVerseKey}
            initialWordPosition={startWordPosition}
            reciterId={settings.selectedReciterId}
            strictMode={settings.tajweedStrictMode}
            autoAdvancePage={settings.autoAdvancePage}
            uiLanguage={settings.uiLanguage === 'ug' ? 'ug' : 'tr'}
            onChangePage={handleChangePage}
            onToggleStrictMode={(s) => updateSettings({ tajweedStrictMode: s })}
            onLogMistake={handleLogMistake}
            onActiveMicChange={setIsMicActive}
            onOpenJumpModal={() => setJumpModalOpen(true)}
            onAutoAdvanceNotice={showToast}
          />
        )}

        {activeTab === 'hifz' && (
          <HifzStudioView
            subTab={hifzSubTab}
            pageNumber={pageNumber}
            initialVerseKey={startVerseKey}
            initialWordPosition={startWordPosition}
            reciterId={settings.selectedReciterId}
            customReciters={settings.customReciters}
            uiLanguage={settings.uiLanguage}
            strictMode={settings.tajweedStrictMode}
            autoAdvancePage={settings.autoAdvancePage}
            mistakes={mistakes}
            onChangeSubTab={(st) => {
              pushHistoryEntry({ tab: activeTab, hifzSubTab, pageNumber });
              setHifzSubTab(st);
            }}
            onChangePage={handleChangePage}
            onToggleStrictMode={(s) => updateSettings({ tajweedStrictMode: s })}
            onLogMistake={handleLogMistake}
            onResolveMistake={handleResolveMistake}
            onActiveMicChange={setIsMicActive}
            onOpenJumpModal={() => setJumpModalOpen(true)}
            onAutoAdvanceNotice={showToast}
          />
        )}

        {activeTab === 'tafsir' && (
          <TafsirExplorerView
            initialSurah={currentSurahForPage.number}
            defaultTranslation={settings.defaultTranslation}
            defaultTafsir={settings.defaultTafsir}
            reciterId={settings.selectedReciterId}
            uiLanguage={settings.uiLanguage}
            onChangeDefaultTranslation={(ed: TranslationEdition) =>
              updateSettings({ defaultTranslation: ed })
            }
            onChangeDefaultTafsir={(slug: TafsirSlug) =>
              updateSettings({ defaultTafsir: slug })
            }
            onStartHifzFromAyah={(surah, ayah, page) => {
              setStartVerseKey(`${surah}:${ayah}`);
              setStartWordPosition(1);
              setPageNumber(page);
              navigateTo('hifz', 'course', page);
            }}
          />
        )}

        {activeTab === 'plan' && (
          <PlanSettingsView
            settings={settings}
            plan={plan}
            ottomanPlan={ottomanPlan}
            history={recitationHistory}
            bookmarks={bookmarks}
            currentPage={pageNumber}
            wakeLocked={wakeLocked}
            idleReleased={idleReleased}
            isOnline={isOnline}
            onUpdateSettings={updateSettings}
            onTogglePageCompletedToday={(p) =>
              setPlan((prev) => {
                const exists = prev.completedPagesToday.includes(p);
                return {
                  ...prev,
                  lastUpdatedDate: todayIso(),
                  completedPagesToday: exists
                    ? prev.completedPagesToday.filter((x) => x !== p)
                    : [...prev.completedPagesToday, p],
                };
              })
            }
            onUpdateDailyGoal={(g) => setPlan((prev) => ({ ...prev, dailyPagesGoal: g }))}
            onUpdateOttomanPlan={(patch) =>
              setOttomanPlan((prev) => ({ ...prev, ...patch }))
            }
            onCompleteLessonPage={(p) => {
              const todayKey = todayIso();
              setOttomanPlan((prev) => {
                const exists = prev.completedPages.includes(p);
                return {
                  ...prev,
                  completedPages: exists ? prev.completedPages : [...prev.completedPages, p],
                  dailyLog: { ...prev.dailyLog, [todayKey]: (prev.dailyLog[todayKey] || 0) + 1 },
                };
              });
              showToast(`Sayfa ${p} tamamlandı olarak işaretlendi.`);
            }}
            onOpenInCourse={(p) => {
              setPageNumber(p);
              navigateTo('hifz', 'course', p);
            }}
            onOpenBookmark={(p) => {
              setPageNumber(p);
              navigateTo('mushaf', undefined, p);
            }}
            onDeleteBookmark={(id) =>
              setBookmarks((prev) => prev.filter((b) => b.id !== id))
            }
            onOpenReciterManager={() => setReciterModalOpen(true)}
          />
        )}

        {toast && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-full bg-[#1F2937]/92 text-white text-xs font-medium shadow-md max-w-[90vw] text-center">
            {toast}
          </div>
        )}
      </main>

      <AudioBar
        verseKey={currentAudioVerseKey}
        reciterId={settings.selectedReciterId}
        isPlaying={isAudioPlaying}
        onTogglePlay={togglePlayPauseAudio}
        onClose={stopAudio}
      />

      {/* COMPACT 48px BOTTOM NAVIGATION BAR */}
      <nav className="shrink-0 h-12 bg-[#FFFFFF] dark:bg-[#0E1311] border-t border-[#F3F4F6] dark:border-[#1E2A24] grid grid-cols-5 items-center pb-safe">
        {[
          { id: 'mushaf' as AppTab, label: ui.nav.mushaf, icon: BookOpen },
          { id: 'tajweed' as AppTab, label: ui.nav.tajweed, icon: Mic },
          {
            id: 'hifz' as AppTab,
            label: activeMistakesCount > 0 ? `${ui.nav.hifz} (${activeMistakesCount})` : ui.nav.hifz,
            icon: GraduationCap,
          },
          { id: 'tafsir' as AppTab, label: ui.nav.tafsir, icon: BookOpenText },
          { id: 'plan' as AppTab, label: ui.nav.settings, icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap px-1 ${
                active
                  ? 'text-[#059669] dark:text-emerald-400'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.3 : 1.8} />
              <span className={`text-[10px] leading-none truncate max-w-full ${active ? 'font-semibold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Popovers */}
      <VerseActionSheet
        target={selectedTarget}
        reciterId={settings.selectedReciterId}
        customReciters={settings.customReciters}
        uiLanguage={settings.uiLanguage}
        defaultTranslation={settings.defaultTranslation}
        defaultTafsir={settings.defaultTafsir}
        onClose={() => setSelectedTarget(null)}
        onStartHifzFromHere={handleStartHifzFromTarget}
        onBookmarkVerse={handleBookmarkVerse}
        onChangeDefaultTranslation={(ed) => updateSettings({ defaultTranslation: ed })}
        onChangeDefaultTafsir={(slug) => updateSettings({ defaultTafsir: slug })}
      />

      <PageJumpModal
        open={jumpModalOpen}
        currentPage={pageNumber}
        bookmarks={bookmarks}
        onClose={() => setJumpModalOpen(false)}
        onSelectPage={handleChangePage}
      />

      <ReciterManagerModal
        open={reciterModalOpen}
        currentPage={pageNumber}
        selectedReciterId={settings.selectedReciterId}
        customReciters={settings.customReciters}
        isOnline={isOnline}
        onClose={() => setReciterModalOpen(false)}
        onSelectReciter={(id) => {
          updateSettings({ selectedReciterId: id });
          showToast('Hafız güncellendi.');
        }}
        onAddCustomReciter={(r) =>
          updateSettings({ customReciters: [r, ...settings.customReciters] })
        }
        onRemoveCustomReciter={(id) =>
          updateSettings({
            customReciters: settings.customReciters.filter((c) => c.id !== id),
            selectedReciterId:
              settings.selectedReciterId === id ? 'husary' : settings.selectedReciterId,
          })
        }
      />
    </div>
  );
}
