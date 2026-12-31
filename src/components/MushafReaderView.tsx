import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  Palette,
  Square,
} from 'lucide-react';
import {
  MistakeRecord,
  MushafPageData,
  MushafStyle,
  MushafVerse,
  MushafWord,
  TajweedSegment,
  UiLanguage,
  VerseSelectionTarget,
} from '../types/quran';
import { getSurahMeta, toArabicDigits } from '../data/surahs';
import { fetchMushafPage, splitTajweedSegmentsByWord } from '../services/quranApi';
import {
  loadMadinahV2PageFont,
  loadTajweedV4PageFont,
  prefetchMushafFonts,
  supportsColrV1,
} from '../services/mushafFontLoader';
import { useRecitationMic } from '../hooks/useRecitationMic';
import { alignPageRecitation, LiveWordMark } from '../utils/arabicMatch';
import {
  playMistakeChime,
  playStartEndCue,
  playSuccessChime,
  triggerHapticAlert,
} from '../utils/audioFeedback';
import { UI_LABELS } from '../i18n/uiLabels';

interface MushafReaderViewProps {
  pageNumber: number;
  mushafStyle: MushafStyle;
  fontScale: number;
  darkMode: boolean;
  strictMode: boolean;
  tajweedColors?: boolean;
  autoAdvancePage: boolean;
  hideAyahMarkers: boolean;
  highlightMistakesHistory: boolean;
  soundAlerts?: boolean;
  hapticAlerts?: boolean;
  uiLanguage?: UiLanguage;
  mistakesCount: number;
  mistakes: MistakeRecord[];
  playingVerseKey: string | null;
  onChangePage: (page: number) => void;
  onSelectTarget: (target: VerseSelectionTarget) => void;
  onOpenMistakes: () => void;
  onLogMistake: (mistake: Omit<MistakeRecord, 'createdAt' | 'resolved'>) => void;
  onRecordSession?: (session: { pageNumber: number; accuracy: number; wrongCount: number; source: 'mushaf' }) => void;
  onToggleTajweedColors?: () => void;
  onActiveMicChange: (active: boolean) => void;
  onAutoAdvanceNotice: (msg: string) => void;
}

interface FlatPageWord {
  flatIndex: number;
  surah: number;
  ayah: number;
  position: number;
  verseKey: string;
  word: string;
  isEnd: boolean;
  location: string;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MushafReaderView: React.FC<MushafReaderViewProps> = ({
  pageNumber,
  mushafStyle,
  fontScale,
  darkMode,
  strictMode,
  tajweedColors = true,
  autoAdvancePage,
  hideAyahMarkers,
  highlightMistakesHistory,
  soundAlerts = true,
  hapticAlerts = true,
  uiLanguage = 'tr',
  mistakesCount,
  mistakes,
  playingVerseKey,
  onChangePage,
  onSelectTarget,
  onOpenMistakes,
  onLogMistake,
  onRecordSession,
  onToggleTajweedColors,
  onActiveMicChange,
  onAutoAdvanceNotice,
}) => {
  const ui = UI_LABELS[uiLanguage];
  const [pageData, setPageData] = useState<MushafPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qpcFontFamily, setQpcFontFamily] = useState<string | null>(null);

  // Tarteel signature "Ayetleri Gizle" live hide/reveal recitation state!
  const [hideVerses, setHideVerses] = useState(false);
  const [peekedKeys, setPeekedKeys] = useState<Set<string>>(new Set());
  const [peekCursor, setPeekCursor] = useState(0);
  const [hideNotice, setHideNotice] = useState<string | null>(null);

  // Recording timer (exact red pill ● 04:18 above bottom strip from reference videos!)
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [reciteStartIdx, setReciteStartIdx] = useState(0);
  const [hoveredWord, setHoveredWord] = useState<{
    word: string;
    surah: number;
    ayah: number;
    position: number;
  } | null>(null);

  const mic = useRecitationMic();
  const loggedKeysRef = useRef<Set<string>>(new Set());
  const autoAdvancedPageRef = useRef<number | null>(null);

  // Measure pure Mushaf viewport box
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState({ width: 390, height: 640 });
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    onActiveMicChange(mic.isListening);
  }, [mic.isListening, onActiveMicChange]);

  useEffect(() => {
    if (!mic.isListening) {
      setRecordSeconds(0);
      return;
    }
    const id = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [mic.isListening]);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 100 && height > 100) {
          setBoxSize({ width, height });
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const showTajweedColors = tajweedColors || mushafStyle === 'tajweed';

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setQpcFontFamily(null);
    setPeekedKeys(new Set());
    setPeekCursor(0);
    setReciteStartIdx(0);
    setHoveredWord(null);
    loggedKeysRef.current = new Set();

    const isMadinahFamily = mushafStyle === 'madinah' || mushafStyle === 'tajweed';
    const wantsTajweedV4 = isMadinahFamily && showTajweedColors && !darkMode && supportsColrV1();
    const wantsQpcV2 = isMadinahFamily && !showTajweedColors;

    const fontPromise = wantsTajweedV4
      ? loadTajweedV4PageFont(pageNumber).catch(() =>
          loadMadinahV2PageFont(pageNumber).catch(() => null)
        )
      : wantsQpcV2
      ? loadMadinahV2PageFont(pageNumber).catch(() => null)
      : Promise.resolve(null);

    Promise.all([
      fetchMushafPage(pageNumber, showTajweedColors),
      fontPromise,
    ])
      .then(([data, loadedFamily]) => {
        if (!cancelled) {
          setPageData(data);
          setQpcFontFamily(loadedFamily);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Sayfa yüklenemedi.');
          setLoading(false);
        }
      });

    if (pageNumber < 604) fetchMushafPage(pageNumber + 1, showTajweedColors).catch(() => {});
    if (pageNumber > 1) fetchMushafPage(pageNumber - 1, showTajweedColors).catch(() => {});
    if (wantsQpcV2 || wantsTajweedV4) prefetchMushafFonts(pageNumber, wantsTajweedV4);

    return () => {
      cancelled = true;
    };
  }, [pageNumber, mushafStyle, darkMode, showTajweedColors]);

  const verseByKey = useMemo(() => {
    const map = new Map<string, MushafVerse>();
    pageData?.verses.forEach((v) => map.set(v.verseKey, v));
    return map;
  }, [pageData]);

  // Flat ordered word list across entire page for live Tarteel word-by-word reveal & highlight!
  const flatWords = useMemo<FlatPageWord[]>(() => {
    if (!pageData) return [];
    const list: FlatPageWord[] = [];
    for (const v of pageData.verses) {
      for (const w of v.words) {
        if (w.charType === 'word') {
          list.push({
            flatIndex: list.length,
            surah: v.surah,
            ayah: v.ayah,
            position: w.position,
            verseKey: v.verseKey,
            word: w.textUthmani,
            isEnd: false,
            location: `${v.surah}:${v.ayah}:${w.position}`,
          });
        }
      }
    }
    return list;
  }, [pageData]);

  // Per-word Tajweed segments so CSS fallback, dark mode, Irani, and Indo-Pak keep exact multi-color Tajweed AND live word tracking!
  const tajweedWordsByLocation = useMemo(() => {
    const map = new Map<string, TajweedSegment[]>();
    if (!pageData || !showTajweedColors) return map;
    for (const v of pageData.verses) {
      if (!v.tajweedSegments || v.tajweedSegments.length === 0) continue;
      const wordChunks = splitTajweedSegmentsByWord(v.tajweedSegments);
      const actualWords = v.words.filter((w) => w.charType === 'word');
      if (wordChunks.length === 0 || actualWords.length === 0) continue;
      // Align 1-to-1 when word counts match (most ayahs); gracefully map remaining by position otherwise
      const count = Math.min(actualWords.length, wordChunks.length);
      for (let i = 0; i < count; i++) {
        const w = actualWords[i];
        map.set(`${v.surah}:${v.ayah}:${w.position}`, wordChunks[i]);
      }
    }
    return map;
  }, [pageData, showTajweedColors]);

  const historicalMistakeKeys = useMemo(() => {
    const set = new Set<string>();
    if (!highlightMistakesHistory) return set;
    for (const m of mistakes) {
      if (!m.resolved && m.pageNumber === pageNumber) {
        if (m.wordPosition) set.add(`${m.surah}:${m.ayah}:${m.wordPosition}`);
      }
    }
    return set;
  }, [highlightMistakesHistory, mistakes, pageNumber]);

  // Resyncing live full-page speech alignment (handles Basmala, Uthmani spelling, repeats, skipped words & interim pulses)
  const liveMatch = useMemo(() => {
    if (!mic.isListening && !mic.fullTranscript) {
      return {
        statusMap: new Map<string, LiveWordMark>(),
        activeLocation: null as string | null,
        activeFlatIdx: reciteStartIdx,
        completedPage: false,
      };
    }
    return alignPageRecitation({
      words: flatWords,
      finalTranscript: mic.transcript,
      interimTranscript: mic.interimTranscript,
      startIndex: reciteStartIdx,
      strictMode,
    });
  }, [flatWords, mic.isListening, mic.fullTranscript, mic.transcript, mic.interimTranscript, reciteStartIdx, strictMode]);

  // Keep active word scrolled into view cleanly in scrollable Mushaf modes
  useEffect(() => {
    if (!mic.isListening || !liveMatch.activeLocation || !frameRef.current) return;
    const activeEl = frameRef.current.querySelector(
      `[data-loc="${liveMatch.activeLocation}"]`
    ) as HTMLElement | null;
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [liveMatch.activeLocation, mic.isListening]);

  // Auto-log wrong words into Hatalar + chimes/haptics + auto-advance to Page + 1 on page completion!
  useEffect(() => {
    if (!mic.isListening || flatWords.length === 0) return;

    let loggedNewWrong = false;
    liveMatch.statusMap.forEach((st, loc) => {
      if (st === 'wrong' && !loggedKeysRef.current.has(loc)) {
        loggedKeysRef.current.add(loc);
        loggedNewWrong = true;
        const w = flatWords.find((fw) => fw.location === loc);
        if (w) {
          onLogMistake({
            id: loc,
            verseKey: w.verseKey,
            surah: w.surah,
            ayah: w.ayah,
            pageNumber,
            wordPosition: w.position,
            expectedText: w.word,
            spokenText: '',
            score: 0,
            strictMode,
            source: 'course',
          });
        }
      }
    });

    if (loggedNewWrong) {
      playMistakeChime(soundAlerts);
      triggerHapticAlert(hapticAlerts);
    }

    if (liveMatch.completedPage && autoAdvancePage && pageNumber < 604 && autoAdvancedPageRef.current !== pageNumber) {
      autoAdvancedPageRef.current = pageNumber;
      playSuccessChime(soundAlerts);
      const totalChecked = Math.max(
        1,
        Array.from(liveMatch.statusMap.values()).filter(
          (v) => v === 'correct' || v === 'close' || v === 'wrong'
        ).length
      );
      const wrongs = Array.from(liveMatch.statusMap.values()).filter(
        (v) => v === 'wrong' || v === 'close'
      ).length;
      const accuracy = Math.round(((totalChecked - wrongs) / totalChecked) * 100);
      onRecordSession?.({ pageNumber, accuracy, wrongCount: wrongs, source: 'mushaf' });
      const timer = window.setTimeout(() => {
        mic.resetTranscript();
        onAutoAdvanceNotice(`Sayfa ${pageNumber} tamamlandı! Sayfa ${pageNumber + 1}'e geçiliyor...`);
        onChangePage(pageNumber + 1);
      }, 900);
      return () => window.clearTimeout(timer);
    }
  }, [liveMatch, mic, flatWords, autoAdvancePage, pageNumber, onChangePage, onAutoAdvanceNotice, onLogMistake, strictMode, soundAlerts, hapticAlerts, onRecordSession]);

  const showHideToast = (msg: string) => {
    setHideNotice(msg);
    window.setTimeout(() => {
      setHideNotice((prev) => (prev === msg ? null : prev));
    }, 1500);
  };

  const toggleHideVerses = () => {
    setHideVerses((prev) => {
      const next = !prev;
      if (next) {
        setPeekedKeys(new Set());
        setPeekCursor(reciteStartIdx);
        showHideToast(ui.mushaf.hideActive);
      } else {
        showHideToast(ui.mushaf.hideOff);
      }
      return next;
    });
  };

  // Hide/step back last revealed word when Ayetleri Gizle is active
  const handleHideLastWord = () => {
    if (!hideVerses) {
      if (pageNumber > 1) onChangePage(pageNumber - 1);
      return;
    }
    if (peekCursor <= reciteStartIdx) return;
    const prevIdx = peekCursor - 1;
    const fw = flatWords[prevIdx];
    setPeekedKeys((prev) => {
      const next = new Set(prev);
      next.delete(fw.location);
      return next;
    });
    setPeekCursor(prevIdx);
  };

  // Peek next single hidden word (matches `<` button in RTL Tarteel)
  const handlePeekNextWord = () => {
    if (!hideVerses) {
      if (pageNumber < 604) onChangePage(pageNumber + 1);
      return;
    }
    if (peekCursor < flatWords.length) {
      const fw = flatWords[peekCursor];
      setPeekedKeys((prev) => new Set(prev).add(fw.location));
      setPeekCursor((c) => c + 1);
    }
  };

  // Peek entire next hidden ayah (matches `<<` button in RTL Tarteel)
  const handlePeekNextAyah = () => {
    if (!hideVerses) {
      if (pageNumber < 604) onChangePage(Math.min(604, pageNumber + 5));
      return;
    }
    if (peekCursor >= flatWords.length) return;
    const targetVerseKey = flatWords[peekCursor].verseKey;
    const nextKeys = new Set(peekedKeys);
    let idx = peekCursor;
    while (idx < flatWords.length && flatWords[idx].verseKey === targetVerseKey) {
      nextKeys.add(flatWords[idx].location);
      idx++;
    }
    setPeekedKeys(nextKeys);
    setPeekCursor(idx);
  };

  // Compute safe edge-to-edge 15-line font size filling viewport height cleanly with ZERO horizontal clipping
  const computedLineFontPx = useMemo(() => {
    const lineCount = pageNumber <= 2 ? 8 : 15;
    // Subtract space for floating bottom pill bar (~72px) cleanly
    const verticalBudget = Math.max(260, boxSize.height - 84);
    const byHeight = (verticalBudget / lineCount) * (qpcFontFamily ? 0.68 : 0.6);

    let maxLineChars = 34;
    if (pageData) {
      if (pageData.qpcLines && pageData.qpcLines.length > 0 && qpcFontFamily) {
        for (const ln of pageData.qpcLines) {
          if (ln.type === 'text' && ln.words) {
            const plainLen = ln.words.reduce((acc, w) => {
              const p = w.word.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
              return acc + p.length + 0.68;
            }, 0);
            if (plainLen > maxLineChars) maxLineChars = plainLen;
          }
        }
      } else {
        for (const words of pageData.lines.values()) {
          const lineLen = words
            .filter((w) => w.charType === 'word')
            .reduce((acc, w) => {
              const plain = w.textUthmani.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
              return acc + plain.length + 1;
            }, 0);
          if (lineLen > maxLineChars) maxLineChars = lineLen;
        }
      }
    }

    const horizontalBudget = Math.max(240, boxSize.width - 20);
    const widthFactor = qpcFontFamily ? 0.54 : 0.6;
    const byWidth = horizontalBudget / (maxLineChars * widthFactor);

    const raw = Math.min(byHeight, byWidth) * fontScale;
    return Math.max(16, Math.min(39, raw));
  }, [boxSize.height, boxSize.width, fontScale, pageData, pageNumber, qpcFontFamily]);

  const handleWordClick = (verse: MushafVerse, word?: MushafWord) => {
    setHoveredWord(null);
    const loc = word ? `${verse.surah}:${verse.ayah}:${word.position}` : '';
    // If hidden in Ayetleri Gizle mode, first tap reveals the word!
    if (hideVerses && loc && !peekedKeys.has(loc) && !liveMatch.statusMap.has(loc)) {
      setPeekedKeys((prev) => new Set(prev).add(loc));
      return;
    }
    // Also set recitation cursor if user taps a word while mic is open
    if (word && mic.isListening) {
      const fIdx = flatWords.findIndex((fw) => fw.location === loc);
      if (fIdx >= 0) {
        setReciteStartIdx(fIdx);
        mic.resetTranscript();
      }
      return;
    }
    onSelectTarget({
      verseKey: verse.verseKey,
      surah: verse.surah,
      ayah: verse.ayah,
      pageNumber: verse.pageNumber,
      wordPosition: word?.charType === 'word' ? word.position : undefined,
      wordText: word?.charType === 'word' ? word.textUthmani : undefined,
      wordAudioUrl: word?.audioUrl,
      verseText: verse.textUthmani,
      allWords: verse.words,
    });
  };

  const handleLocationClick = (surah: number, ayah: number, position: number, isEnd?: boolean) => {
    const verseKey = `${surah}:${ayah}`;
    const verse = verseByKey.get(verseKey);
    if (!verse) return;
    if (isEnd) {
      handleWordClick(verse);
      return;
    }
    const foundWord = verse.words.find((w) => w.position === position && w.charType === 'word');
    handleWordClick(verse, foundWord);
  };

  const handlePointerInspect = (e: React.PointerEvent<HTMLDivElement>) => {
    if (hideVerses || (e.buttons === 0 && e.pointerType === 'touch')) return;
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    if (!el) return;
    const wordEl = el.closest('[data-qword]') as HTMLElement | null;
    if (!wordEl) return;
    const surah = Number(wordEl.dataset.surah || 0);
    const ayah = Number(wordEl.dataset.ayah || 0);
    const position = Number(wordEl.dataset.pos || 0);
    const text = wordEl.dataset.qword || '';
    if (surah && ayah && text) {
      setHoveredWord({ word: text, surah, ayah, position });
    }
  };

  // Visual state for word wrapper + COLRv1-safe inner glyph opacity
  const getWordVisualState = (location: string, verseKey: string, isEnd?: boolean) => {
    if (isEnd) {
      return {
        wrapperCls: hideAyahMarkers && hideVerses ? 'opacity-0' : '',
        innerHidden: false,
      };
    }
    const matchStatus = liveMatch.statusMap.get(location);
    const isRevealedByRecite =
      matchStatus === 'correct' || matchStatus === 'close' || matchStatus === 'wrong';
    const isHiddenNow = hideVerses && !peekedKeys.has(location) && !isRevealedByRecite;
    const isPlaying = playingVerseKey === verseKey;
    const isHistMistake = historicalMistakeKeys.has(location);

    if (isHiddenNow) {
      if (matchStatus === 'current' && mic.isListening) {
        return {
          wrapperCls:
            'bg-sky-200/80 dark:bg-emerald-500/25 ring-1 ring-sky-400/70 dark:ring-emerald-400/60 rounded-md animate-pulse select-none',
          innerHidden: true,
        };
      }
      return {
        wrapperCls: 'bg-[#EAE4D7]/80 dark:bg-white/10 rounded-md select-none',
        innerHidden: true,
      };
    }
    if (matchStatus === 'wrong') {
      return {
        wrapperCls:
          'bg-rose-200/85 text-rose-800 dark:bg-rose-500/30 dark:text-rose-200 ring-1 ring-rose-400/50 rounded-md',
        innerHidden: false,
      };
    }
    if (matchStatus === 'close') {
      return {
        wrapperCls:
          'bg-amber-100/90 text-amber-900 dark:bg-amber-500/25 dark:text-amber-200 ring-1 ring-amber-400/50 rounded-md',
        innerHidden: false,
      };
    }
    if (matchStatus === 'current' || isPlaying) {
      return {
        wrapperCls:
          'bg-sky-200/85 dark:bg-sky-500/30 ring-1 ring-sky-400/70 dark:ring-sky-400/60 rounded-md',
        innerHidden: false,
      };
    }
    if (matchStatus === 'correct') {
      return {
        wrapperCls:
          'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200 rounded-md',
        innerHidden: false,
      };
    }
    if (isHistMistake) {
      return {
        wrapperCls:
          'bg-amber-200/55 dark:bg-amber-500/25 underline decoration-rose-500/60 rounded-md',
        innerHidden: false,
      };
    }
    return { wrapperCls: '', innerHidden: false };
  };

  // Renders multi-color Tajweed spans inside an individual word (falls back to plain Arabic text cleanly)
  const renderTajweedWordContent = (location: string, fallbackText: string) => {
    const segs = showTajweedColors ? tajweedWordsByLocation.get(location) : undefined;
    if (!segs || segs.length === 0) return fallbackText;
    return segs.map((seg, i) => (
      <span key={i} className={seg.rule ? `tj-${seg.rule}` : ''}>
        {seg.text}
      </span>
    ));
  };

  const renderSurahBanner = (surahNum: number, key: string) => {
    const sm = getSurahMeta(surahNum);
    return (
      <div key={key} className="w-full shrink-0 my-0.5 px-1">
        <div
          className={`flex items-center justify-between px-3 py-0.5 rounded-md border ${
            mushafStyle === 'irani'
              ? 'border-[#14533C]/65 dark:border-[#4ADE80]/40 bg-[#EBF3EE]/90 dark:bg-[#172820]'
              : 'border-[#C9B282]/75 dark:border-[#D4B16A]/35 bg-[#F8F4EA] dark:bg-[#1A241E]'
          }`}
        >
          <span className="text-[10px] font-medium text-[#6B614D] dark:text-[#C5BBA4] tabular-nums">
            {sm.revelationType === 'Mekke' ? 'Mekki' : 'Medeni'} · {sm.ayahCount}
          </span>
          <span
            className="font-quran text-[#111827] dark:text-[#E8D5A8] font-semibold"
            style={{ fontSize: `${Math.max(16, computedLineFontPx * 0.8)}px`, lineHeight: 1.25 }}
            dir="rtl"
          >
            سُورَةُ {sm.nameArabic}
          </span>
          <span className="text-[10px] font-medium text-[#6B614D] dark:text-[#C5BBA4]">
            {sm.nameTurkish}
          </span>
        </div>
      </div>
    );
  };

  // EXACT 15-LINE QPC V2 (Madinah) / V4 COLRv1 (Color Tajweed) — edge-to-edge pure white canvas!
  const renderExactQpc15Lines = () => {
    if (!pageData || !pageData.qpcLines || !qpcFontFamily) return null;
    const isShortOpeningPage = pageNumber === 1 || pageNumber === 2;
    const isColorTajweed = showTajweedColors && !darkMode && qpcFontFamily.startsWith('QPCTJV4_');

    return (
      <div
        onPointerMove={handlePointerInspect}
        onPointerLeave={() => setHoveredWord(null)}
        className={`flex flex-col w-full h-full min-h-0 px-2.5 sm:px-6 pt-1 pb-[76px] ${
          isShortOpeningPage ? 'justify-center gap-3' : 'justify-between'
        }`}
      >
        {pageData.qpcLines.map((ln) => {
          if (ln.type === 'surah-header' && ln.surah) {
            return renderSurahBanner(ln.surah, `qpc-hdr-${ln.line}-${ln.surah}`);
          }

          if (ln.type === 'basmala') {
            return (
              <div
                key={`qpc-basmala-${ln.line}`}
                dir="rtl"
                className="w-full shrink-0 text-center text-[#111827] dark:text-[#EFEAE0] leading-tight"
                style={{
                  fontFamily: `"${qpcFontFamily}", "Amiri Quran", serif`,
                  fontSize: `${Math.max(17, computedLineFontPx * 0.92)}px`,
                }}
              >
                {ln.qpcV2 || 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ'}
              </div>
            );
          }

          const lineWords = ln.words || [];
          const isCentered = isShortOpeningPage || lineWords.length <= 4;

          return (
            <div
              key={`qpc-ln-${ln.line}`}
              dir="rtl"
              className={`mushaf-line ${isCentered ? 'mushaf-line-centered' : ''}`}
              style={{
                fontFamily: `"${qpcFontFamily}", "Amiri Quran", serif`,
                fontSize: `${computedLineFontPx}px`,
              }}
            >
              {lineWords.map((w, idx) => {
                const verseKey = `${w.surah}:${w.ayah}`;
                const { wrapperCls, innerHidden } = getWordVisualState(w.location, verseKey, w.isEnd);
                const useCssFallbackWordColors =
                  showTajweedColors && !isColorTajweed && !w.isEnd && tajweedWordsByLocation.has(w.location);
                return (
                  <button
                    key={`${w.location}-${idx}`}
                    type="button"
                    data-loc={w.location}
                    data-qword={w.isEnd ? `﴿${toArabicDigits(w.ayah)}﴾` : w.word}
                    data-surah={w.surah}
                    data-ayah={w.ayah}
                    data-pos={w.position}
                    onClick={() => handleLocationClick(w.surah, w.ayah, w.position, w.isEnd)}
                    className={`mushaf-word ${
                      isColorTajweed || useCssFallbackWordColors
                        ? ''
                        : 'text-[#111827] dark:text-[#ECE7DC]'
                    } ${wrapperCls}`}
                    style={
                      useCssFallbackWordColors
                        ? { fontFamily: 'var(--font-quran)' }
                        : undefined
                    }
                  >
                    <span className={innerHidden ? 'opacity-0' : 'opacity-100'}>
                      {useCssFallbackWordColors
                        ? renderTajweedWordContent(w.location, w.word)
                        : w.qpcV2 || w.word}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    );
  };

  // Fallback Unicode 15-line Madinah layout
  const renderUnicodeMadinahLines = () => {
    if (!pageData) return null;
    const lineNumbers = Array.from(pageData.lines.keys()).sort((a, b) => a - b);
    const isShortOpeningPage = pageNumber === 1 || pageNumber === 2;
    const headerByLine = new Map<number, { surah: number; hasBismillah: boolean }[]>();
    for (const sh of pageData.surahHeaders) {
      const arr = headerByLine.get(sh.beforeLine) || [];
      arr.push({ surah: sh.surah, hasBismillah: sh.hasBismillah });
      headerByLine.set(sh.beforeLine, arr);
    }

    return (
      <div
        onPointerMove={handlePointerInspect}
        onPointerLeave={() => setHoveredWord(null)}
        className={`flex flex-col w-full h-full min-h-0 px-2.5 sm:px-6 pt-1 pb-[76px] ${
          isShortOpeningPage ? 'justify-center gap-3' : 'justify-between'
        }`}
      >
        {lineNumbers.map((lineNo) => {
          const words = pageData.lines.get(lineNo) || [];
          const headersHere = headerByLine.get(lineNo) || [];
          const onlyEndOrFew = words.length <= 4 || isShortOpeningPage;

          return (
            <React.Fragment key={lineNo}>
              {headersHere.map((sh) => (
                <React.Fragment key={`uhdr-${sh.surah}-${lineNo}`}>
                  {renderSurahBanner(sh.surah, `ub-${sh.surah}-${lineNo}`)}
                  {sh.hasBismillah && (
                    <div
                      className="font-quran text-center text-[#111827] dark:text-[#EFEAE0] shrink-0"
                      style={{ fontSize: `${Math.max(16, computedLineFontPx * 0.85)}px`, lineHeight: 1.3 }}
                      dir="rtl"
                    >
                      بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                    </div>
                  )}
                </React.Fragment>
              ))}

              <div
                className={`mushaf-line font-quran ${onlyEndOrFew ? 'mushaf-line-centered' : ''}`}
                style={{ fontSize: `${computedLineFontPx}px` }}
                dir="rtl"
              >
                {words.map((w) => {
                  const verse = verseByKey.get(w.verseKey);
                  if (!verse) return null;
                  const loc = `${w.surah}:${w.ayah}:${w.position}`;
                  const { wrapperCls, innerHidden } = getWordVisualState(loc, w.verseKey, w.charType === 'end');

                  if (w.charType === 'end') {
                    return (
                      <button
                        key={`w-${w.id}`}
                        type="button"
                        onClick={() => handleWordClick(verse)}
                        className={`inline-flex items-center justify-center shrink-0 mx-0.5 text-[#14533C] dark:text-[#D4B16A] ayah-end-badge cursor-pointer ${wrapperCls}`}
                        style={{ fontSize: '0.78em' }}
                      >
                        ﴿{toArabicDigits(verse.ayah)}﴾
                      </button>
                    );
                  }

                  return (
                    <button
                      key={`w-${w.id}`}
                      type="button"
                      data-loc={loc}
                      data-qword={w.textUthmani}
                      data-surah={w.surah}
                      data-ayah={w.ayah}
                      data-pos={w.position}
                      onClick={() => handleWordClick(verse, w)}
                      className={`mushaf-word text-[#111827] dark:text-[#ECE7DC] ${wrapperCls}`}
                    >
                      <span className={innerHidden ? 'opacity-0' : 'opacity-100'}>
                        {renderTajweedWordContent(loc, w.textUthmani)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  // Flowing Irani / Tajweed CSS (per-word colored!) / Indo-Pak / Plain
  const renderFlowingMushaf = () => {
    if (!pageData) return null;
    const isIndopak = mushafStyle === 'indopak';
    const isIrani = mushafStyle === 'irani';

    const rendered: React.ReactNode[] = [];
    let lastSurah = -1;
    const baseFlowPx = Math.max(20, Math.min(34, computedLineFontPx * (isIrani ? 1.15 : isIndopak ? 1.12 : 1.06)));

    for (const v of pageData.verses) {
      if (v.surah !== lastSurah) {
        lastSurah = v.surah;
        if (v.ayah === 1) {
          rendered.push(
            <React.Fragment key={`fh-wrap-${v.surah}`}>
              {renderSurahBanner(v.surah, `fh-${v.surah}`)}
              {v.surah !== 1 && v.surah !== 9 && (
                <div
                  className={`${
                    isIrani ? 'font-irani' : isIndopak ? 'font-indopak' : 'font-quran'
                  } text-center text-[#111827] dark:text-[#EFEAE0] pt-1 pb-0.5 text-xl sm:text-2xl`}
                >
                  بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                </div>
              )}
            </React.Fragment>
          );
        }
      }

      const isPlaying = playingVerseKey === v.verseKey;
      rendered.push(
        <span key={v.verseKey} className={`inline rounded ${isPlaying ? 'bg-sky-200/60 dark:bg-emerald-500/20' : ''}`}>
          {v.words
            .filter((w) => w.charType === 'word')
            .map((w) => {
              const displayWord = isIndopak || isIrani ? w.textIndopak : w.textUthmani;
              const loc = `${w.surah}:${w.ayah}:${w.position}`;
              const { wrapperCls, innerHidden } = getWordVisualState(loc, v.verseKey, false);
              return (
                <button
                  key={w.id}
                  type="button"
                  data-loc={loc}
                  data-qword={displayWord}
                  data-surah={w.surah}
                  data-ayah={w.ayah}
                  data-pos={w.position}
                  onClick={() => handleWordClick(v, w)}
                  className={`inline cursor-pointer rounded px-[2px] hover:bg-black/5 dark:hover:bg-white/10 transition-colors ${wrapperCls}`}
                >
                  <span className={innerHidden ? 'opacity-0' : 'opacity-100'}>
                    {isIndopak || isIrani
                      ? displayWord
                      : renderTajweedWordContent(loc, displayWord)}
                  </span>{' '}
                </button>
              );
            })}
          <button
            type="button"
            onClick={() => handleWordClick(v)}
            className={`inline text-[#14533C] dark:text-[#D4B16A] ayah-end-badge mx-1 cursor-pointer ${
              hideAyahMarkers && hideVerses ? 'opacity-0' : ''
            }`}
            style={{ fontSize: '0.8em' }}
          >
            {isIrani ? `۝${toArabicDigits(v.ayah)}` : `﴿${toArabicDigits(v.ayah)}﴾`}{' '}
          </button>
        </span>
      );
    }

    return (
      <div
        onPointerMove={handlePointerInspect}
        onPointerLeave={() => setHoveredWord(null)}
        className={`w-full h-full overflow-y-auto thin-scroll px-4 sm:px-8 pt-2 pb-[88px] flex flex-col ${
          pageNumber <= 2 ? 'justify-center' : 'justify-start'
        }`}
      >
        <div
          dir="rtl"
          className={`${
            isIrani ? 'font-irani' : isIndopak ? 'font-indopak' : 'font-quran'
          } text-justify text-[#111827] dark:text-[#ECE7DC] w-full max-w-3xl mx-auto`}
          style={{
            fontSize: `${baseFlowPx}px`,
            lineHeight: isIrani ? 2.25 : isIndopak ? 2.1 : 1.95,
            textAlignLast: 'center',
          }}
        >
          {rendered}
        </div>
      </div>
    );
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 60) return;
    if (dx > 0 && pageNumber < 604) onChangePage(pageNumber + 1);
    else if (dx < 0 && pageNumber > 1) onChangePage(pageNumber - 1);
  };

  const useExactQpc =
    (mushafStyle === 'madinah' || mushafStyle === 'tajweed') &&
    (!showTajweedColors || !darkMode) &&
    Boolean(qpcFontFamily) &&
    Boolean(pageData?.qpcLines?.length);

  return (
    <div
      ref={frameRef}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`relative w-full h-full min-h-0 flex flex-col overflow-hidden bg-[#FFFFFF] dark:bg-[#0E1311] ${
        mushafStyle === 'irani' ? 'max-w-4xl mx-auto mushaf-irani-frame' : 'max-w-4xl mx-auto'
      }`}
    >
      {/* Floating Word-Under-Finger Loupe (quran-engine style) */}
      {hoveredWord && (
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-30 px-3 py-1 rounded-full bg-[#111827]/90 text-white shadow-md flex items-center gap-2 text-xs">
          <span className="font-quran text-lg leading-none">{hoveredWord.word}</span>
          <span className="opacity-75 tabular-nums text-[11px]">
            {hoveredWord.surah}:{hoveredWord.ayah}:{hoveredWord.position}
          </span>
        </div>
      )}

      {/* PURE FULL-SCREEN MUSHAF CANVAS (NO bottom commentary, NO extra chrome!) */}
      <div className="flex-1 min-h-0 w-full flex flex-col overflow-hidden">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 text-[#6B7280]">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
            <span className="text-xs">Sayfa {pageNumber} hazırlanıyor...</span>
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 px-6 text-center">
            <p className="text-sm text-rose-600">{error}</p>
            <button
              type="button"
              onClick={() => onChangePage(pageNumber)}
              className="px-4 py-1.5 text-xs font-medium rounded-full bg-emerald-600 text-white cursor-pointer"
            >
              Tekrar Dene
            </button>
          </div>
        ) : useExactQpc ? (
          renderExactQpc15Lines()
        ) : mushafStyle === 'madinah' || mushafStyle === 'tajweed' ? (
          renderUnicodeMadinahLines()
        ) : (
          renderFlowingMushaf()
        )}
      </div>

      {/* Transient dark pill toast ("Ayetleri gizle: Aktif / Devre Dışı" — exact video #1/#4!) */}
      {hideNotice && (
        <div className="pointer-events-none absolute bottom-[78px] left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full bg-[#1F2937]/92 text-white text-xs font-medium shadow-md whitespace-nowrap">
          {hideNotice}
        </div>
      )}

      {/* Faded live Arabic transcript preview right above floating controls while recording (matches videos!) */}
      {mic.isListening && mic.fullTranscript && (
        <div className="pointer-events-none absolute bottom-[78px] inset-x-4 z-20 flex justify-center">
          <p
            dir="rtl"
            className="font-quran text-lg sm:text-xl text-[#111827]/75 dark:text-white/80 bg-white/80 dark:bg-[#0E1311]/85 backdrop-blur-xs px-3 py-0.5 rounded-full max-w-[90%] truncate"
          >
            {mic.fullTranscript}
          </p>
        </div>
      )}

      {/* Mic error pill if permission denied */}
      {mic.error && (
        <div className="absolute bottom-[112px] left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-medium shadow-lg max-w-[90%] text-center">
          {mic.error}
        </div>
      )}

      {/* SIGNATURE TARTEEL FLOATING BOTTOM CONTROL BAR (matches all 10 videos!) */}
      <div className="pointer-events-none absolute bottom-2.5 inset-x-3 sm:inset-x-5 z-20 flex items-end justify-between gap-2">
        {/* Left: Red Timer Pill with Live Voice Meter (while recording) OR Hatalar Pill */}
        <div className="pointer-events-auto flex flex-col items-start gap-1.5">
          {mic.isListening && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 dark:bg-[#1B241F]/95 shadow-md border border-black/5 dark:border-white/10 text-xs font-semibold text-[#111827] dark:text-white tabular-nums">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span>{formatTimer(recordSeconds)}</span>
              <span className="flex items-end gap-[2px] h-3 ml-0.5" aria-hidden="true">
                {[0.5, 0.9, 0.65].map((mult, idx) => (
                  <span
                    key={idx}
                    className={`w-[2.5px] rounded-full transition-all duration-100 ${
                      mic.isSpeaking ? 'bg-emerald-500' : 'bg-[#9CA3AF]'
                    }`}
                    style={{
                      height: `${Math.max(3, Math.round((mic.audioLevel / 100) * 12 * mult))}px`,
                    }}
                  />
                ))}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={onOpenMistakes}
            className="h-10 px-4 rounded-full bg-white/95 dark:bg-[#1B241F]/95 shadow-md border border-black/6 dark:border-white/10 text-xs font-semibold text-[#111827] dark:text-white hover:bg-[#F9FAFB] dark:hover:bg-[#232F28] flex items-center gap-1.5 cursor-pointer"
          >
            <span>{ui.mushaf.mistakes}</span>
            {mistakesCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {mistakesCount}
              </span>
            )}
          </button>
        </div>

        {/* Center: Floating Eye-Off / Tajweed Colors / Peek Word / Peek Ayah / Prev Strip */}
        <div className="pointer-events-auto h-10 px-1 rounded-full bg-white/95 dark:bg-[#1B241F]/95 shadow-md border border-black/6 dark:border-white/10 flex items-center gap-0.5">
          <button
            type="button"
            onClick={toggleHideVerses}
            title={hideVerses ? 'Ayetleri göster' : 'Ayetleri gizle'}
            className={`w-9 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              hideVerses
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            {hideVerses ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>

          {onToggleTajweedColors && (
            <button
              type="button"
              onClick={onToggleTajweedColors}
              title={showTajweedColors ? 'Tecvit renklerini kapat' : 'Tecvit renklerini aç'}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                showTajweedColors
                  ? 'bg-amber-100/90 text-[#14533C] dark:bg-emerald-900/40 dark:text-emerald-300'
                  : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Palette className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleHideLastWord}
            title={hideVerses ? 'Son kelimeyi gizle' : 'Önceki sayfa'}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#374151] dark:text-[#D1D5DB] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handlePeekNextWord}
            title={hideVerses ? 'Sonraki kelimeyi aç' : 'Sonraki sayfa'}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#374151] dark:text-[#D1D5DB] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handlePeekNextAyah}
            title={hideVerses ? 'Sonraki ayeti aç' : '5 sayfa ileri'}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#374151] dark:text-[#D1D5DB] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Signature Glowing Emerald Circular Mic FAB */}
        <button
          type="button"
          onClick={() => {
            if (mic.isListening) {
              playStartEndCue(soundAlerts, 'end');
              const statuses = Array.from(liveMatch.statusMap.values()).filter(
                (v) => v === 'correct' || v === 'close' || v === 'wrong'
              );
              if (statuses.length >= 2) {
                const wrongs = statuses.filter((v) => v === 'wrong' || v === 'close').length;
                const accuracy = Math.round(((statuses.length - wrongs) / statuses.length) * 100);
                onRecordSession?.({ pageNumber, accuracy, wrongCount: wrongs, source: 'mushaf' });
              }
              mic.stop();
            } else {
              if (liveMatch.completedPage) {
                mic.resetTranscript();
              }
              playStartEndCue(soundAlerts, 'start');
              void mic.start();
            }
          }}
          aria-label={mic.isListening ? 'Kıraatı durdur' : 'Kıraatı başlat'}
          className={`pointer-events-auto w-14 h-14 rounded-full flex items-center justify-center text-white transition-transform active:scale-95 cursor-pointer shrink-0 ${
            mic.isListening ? 'mic-fab-active' : 'mic-fab-idle'
          }`}
        >
          {mic.isListening ? (
            <Square className="w-5 h-5 fill-white text-white rounded-[3px]" />
          ) : (
            <Mic className="w-6 h-6" />
          )}
        </button>
      </div>
    </div>
  );
};
