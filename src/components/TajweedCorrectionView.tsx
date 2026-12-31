import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  AlertCircle,
} from 'lucide-react';
import {
  MistakeRecord,
  MushafPageData,
  MushafVerse,
} from '../types/quran';
import { getAyahAudioUrl, getSurahMeta, toArabicDigits } from '../data/surahs';
import { fetchMushafPage, fetchTajweedTipFromServer } from '../services/quranApi';
import { evaluateRecitationWords } from '../utils/arabicMatch';
import { useRecitationMic } from '../hooks/useRecitationMic';

interface TajweedCorrectionViewProps {
  pageNumber: number;
  initialVerseKey?: string;
  initialWordPosition?: number;
  reciterId: string;
  strictMode: boolean;
  autoAdvancePage: boolean;
  uiLanguage: 'tr' | 'ug';
  onChangePage: (page: number) => void;
  onToggleStrictMode: (strict: boolean) => void;
  onLogMistake: (mistake: Omit<MistakeRecord, 'createdAt' | 'resolved'>) => void;
  onActiveMicChange: (active: boolean) => void;
  onOpenJumpModal: () => void;
  onAutoAdvanceNotice: (msg: string) => void;
}

export const TajweedCorrectionView: React.FC<TajweedCorrectionViewProps> = ({
  pageNumber,
  initialVerseKey,
  initialWordPosition,
  reciterId,
  strictMode,
  autoAdvancePage,
  uiLanguage,
  onChangePage,
  onToggleStrictMode,
  onLogMistake,
  onActiveMicChange,
  onOpenJumpModal,
  onAutoAdvanceNotice,
}) => {
  const [pageData, setPageData] = useState<MushafPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeVerseIdx, setActiveVerseIdx] = useState(0);
  const [startWordIdx, setStartWordIdx] = useState(0);
  const [completedVerses, setCompletedVerses] = useState<Set<string>>(new Set());
  const [aiTip, setAiTip] = useState<string>('');
  const [loadingTip, setLoadingTip] = useState(false);

  const mic = useRecitationMic();
  const advancedForVerseRef = useRef<string | null>(null);
  const loggedMistakesRef = useRef<Set<string>>(new Set());
  const activeVerseElRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onActiveMicChange(mic.isListening);
  }, [mic.isListening, onActiveMicChange]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchMushafPage(pageNumber, true)
      .then((data) => {
        if (cancelled) return;
        setPageData(data);
        setLoading(false);
        if (initialVerseKey) {
          const foundIdx = data.verses.findIndex((v) => v.verseKey === initialVerseKey);
          if (foundIdx >= 0) {
            setActiveVerseIdx(foundIdx);
            if (initialWordPosition && initialWordPosition > 1) {
              setStartWordIdx(initialWordPosition - 1);
            } else {
              setStartWordIdx(0);
            }
          } else {
            setActiveVerseIdx(0);
            setStartWordIdx(0);
          }
        } else {
          setActiveVerseIdx(0);
          setStartWordIdx(0);
        }
        advancedForVerseRef.current = null;
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pageNumber, initialVerseKey, initialWordPosition]);

  const activeVerse: MushafVerse | undefined = pageData?.verses[activeVerseIdx];

  const evaluation = useMemo(() => {
    if (!activeVerse) return null;
    return evaluateRecitationWords(activeVerse.words, mic.fullTranscript, strictMode, startWordIdx);
  }, [activeVerse, mic.fullTranscript, strictMode, startWordIdx]);

  // Keep active verse scrolled smoothly into view inside the BOTTOM scrollable half
  useEffect(() => {
    activeVerseElRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeVerseIdx]);

  // Log wrong words & auto-advance verse (and auto-advance page when finishing last ayah!)
  useEffect(() => {
    if (!activeVerse || !evaluation || !pageData) return;

    // Log newly detected wrong words once per verse session
    if (mic.fullTranscript.trim().length > 0) {
      evaluation.results.forEach((r) => {
        if (r.status === 'wrong') {
          const key = `${activeVerse.verseKey}:${r.position}`;
          if (!loggedMistakesRef.current.has(key)) {
            loggedMistakesRef.current.add(key);
            onLogMistake({
              id: key,
              verseKey: activeVerse.verseKey,
              surah: activeVerse.surah,
              ayah: activeVerse.ayah,
              pageNumber,
              wordPosition: r.position,
              expectedText: r.word,
              spokenText: r.spoken || '',
              score: r.similarity,
              strictMode,
              source: 'tajweed',
            });
          }
        }
      });
    }

    // Verse passed!
    if (evaluation.versePassed && advancedForVerseRef.current !== activeVerse.verseKey) {
      advancedForVerseRef.current = activeVerse.verseKey;
      setCompletedVerses((prev) => new Set(prev).add(activeVerse.verseKey));

      const timer = window.setTimeout(() => {
        mic.resetTranscript();
        setAiTip('');
        if (activeVerseIdx + 1 < pageData.verses.length) {
          setActiveVerseIdx((i) => i + 1);
          setStartWordIdx(0);
        } else if (autoAdvancePage && pageNumber < 604) {
          onAutoAdvanceNotice(`Sayfa ${pageNumber} tamamlandı! Sayfa ${pageNumber + 1}'e geçiliyor...`);
          onChangePage(pageNumber + 1);
        }
      }, 900);

      return () => window.clearTimeout(timer);
    }
  }, [
    activeVerse,
    evaluation,
    pageData,
    mic,
    activeVerseIdx,
    autoAdvancePage,
    pageNumber,
    onChangePage,
    onAutoAdvanceNotice,
    onLogMistake,
    strictMode,
  ]);

  const handleSelectVerse = (idx: number, wordIdx = 0) => {
    setActiveVerseIdx(idx);
    setStartWordIdx(wordIdx);
    mic.resetTranscript();
    setAiTip('');
    advancedForVerseRef.current = null;
  };

  const handlePlayActiveAudio = () => {
    if (!activeVerse) return;
    const audio = new Audio(getAyahAudioUrl(reciterId, activeVerse.surah, activeVerse.ayah));
    audio.play().catch(() => {});
  };

  const handleFetchAiTip = async () => {
    if (!activeVerse || !evaluation) return;
    setLoadingTip(true);
    try {
      const tip = await fetchTajweedTipFromServer({
        expectedArabic: activeVerse.textUthmani,
        spokenArabic: mic.fullTranscript,
        score: evaluation.overallScore,
        strictMode,
        language: uiLanguage,
      });
      setAiTip(tip);
    } catch {
      setAiTip('Bu ayetteki med, gunne ve mahreçlere dikkat ederek tekrar okuyun.');
    } finally {
      setLoadingTip(false);
    }
  };

  const firstWrongNote = evaluation?.results.find((r) => (r.status === 'wrong' || r.status === 'close') && r.note)?.note;
  const surahMeta = activeVerse ? getSurahMeta(activeVerse.surah) : null;
  const threshold = strictMode ? 80 : 50;

  return (
    <div className="flex flex-col w-full h-full min-h-0 overflow-hidden bg-[#F6F2E9] dark:bg-[#0D1310]">
      {/* ============================================================
          FIXED TOP HALF — ALWAYS VISIBLE FEEDBACK & CONTROLS
          User never has to scroll up/down to see right/wrong results!
         ============================================================ */}
      <section className="shrink-0 w-full bg-[#FFFDF8] dark:bg-[#131A16] border-b-2 border-[#DFD2B5] dark:border-[#2A3830] shadow-xs px-3 sm:px-5 py-2.5 flex flex-col gap-2 max-h-[48%] overflow-y-auto thin-scroll">
        {/* Top row: Page/Verse info + Threshold mode toggle */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onOpenJumpModal}
              className="text-xs font-semibold text-[#14533C] dark:text-[#6EE7B7] hover:underline whitespace-nowrap tabular-nums cursor-pointer"
            >
              {surahMeta ? `${surahMeta.nameTurkish} ${activeVerse?.ayah}` : `Sayfa ${pageNumber}`} · s.{pageNumber}
            </button>
            <span className="text-[11px] text-[#6B614D] dark:text-[#98A69E] tabular-nums whitespace-nowrap">
              ({activeVerseIdx + 1}/{pageData?.verses.length || 0})
            </span>
          </div>

          {/* 50% Normal vs 80% Tecvitli switch */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#EAE3D3] dark:bg-[#1C2620] shrink-0">
            <button
              type="button"
              onClick={() => onToggleStrictMode(false)}
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !strictMode
                  ? 'bg-white dark:bg-[#0F1512] text-[#14533C] dark:text-[#6EE7B7] shadow-xs'
                  : 'text-[#5A5344] dark:text-[#A9B5AE]'
              }`}
            >
              Normal %50
            </button>
            <button
              type="button"
              onClick={() => onToggleStrictMode(true)}
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                strictMode
                  ? 'bg-[#14533C] text-white shadow-xs'
                  : 'text-[#5A5344] dark:text-[#A9B5AE]'
              }`}
            >
              Tecvitli %80
            </button>
          </div>
        </div>

        {/* Fixed Score & Right/Wrong Counters Bar */}
        <div className="grid grid-cols-3 gap-2 items-center py-1.5 px-3 rounded-xl bg-[#F6F2E9]/90 dark:bg-[#19231E] border border-[#EAE3D3] dark:border-[#24322A]">
          <div className="text-center">
            <div className="text-[11px] text-[#5A5344] dark:text-[#9EB0A6]">Doğruluk</div>
            <div
              className={`text-lg font-bold tabular-nums ${
                (evaluation?.overallScore || 0) >= threshold
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : (evaluation?.overallScore || 0) > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-[#1A1D1B] dark:text-[#ECE7DC]'
              }`}
            >
              %{evaluation?.overallScore || 0}
            </div>
          </div>

          <div className="text-center border-x border-[#DFD2B5] dark:border-[#2C3A32]">
            <div className="text-[11px] text-[#5A5344] dark:text-[#9EB0A6]">Doğru</div>
            <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {evaluation?.passedCount || 0}
            </div>
          </div>

          <div className="text-center">
            <div className="text-[11px] text-[#5A5344] dark:text-[#9EB0A6]">Hatalı</div>
            <div className="text-lg font-bold text-rose-700 dark:text-rose-400 tabular-nums">
              {evaluation?.wrongCount || 0}
            </div>
          </div>
        </div>

        {/* Live word-by-word status pills for active verse (fixed in view!) */}
        {evaluation && (
          <div
            dir="rtl"
            className="flex flex-wrap gap-1.5 justify-center py-1.5 px-2 rounded-lg bg-white dark:bg-[#101613] border border-[#EAE3D3] dark:border-[#233029] max-h-24 overflow-y-auto thin-scroll"
          >
            {evaluation.results.map((r) => (
              <span
                key={r.position}
                className={`font-quran text-lg sm:text-xl px-2 py-0.5 rounded-md border transition-colors ${
                  r.status === 'correct'
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                    : r.status === 'wrong'
                    ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-300'
                    : r.status === 'close'
                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                    : r.status === 'current'
                    ? 'bg-[#FFF3CD] dark:bg-[#3A2E14] border-[#C9A243] text-[#1A1D1B] dark:text-[#FDE68A] font-semibold'
                    : 'bg-transparent border-transparent text-[#5A625D] dark:text-[#8E9B94]'
                }`}
              >
                {r.word}
              </span>
            ))}
          </div>
        )}

        {/* Primary Mic Control + Audio Level Meter + Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (mic.isListening ? mic.stop() : void mic.start())}
            className={`flex-1 min-h-[42px] px-3 rounded-xl font-medium text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              mic.isListening
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-[#14533C] text-white hover:bg-[#0E3B2B]'
            }`}
          >
            {mic.isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{mic.isListening ? 'Dinlemeyi Durdur' : 'Mikrofonu Aç ve Oku'}</span>
          </button>

          <button
            type="button"
            onClick={handlePlayActiveAudio}
            title="Ayeti dinle"
            className="w-10 h-10 rounded-xl border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#19231E] flex items-center justify-center text-[#14533C] dark:text-[#D4B16A] cursor-pointer shrink-0"
          >
            <Volume2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              mic.resetTranscript();
              setAiTip('');
              advancedForVerseRef.current = null;
            }}
            title="Sıfırla"
            className="w-10 h-10 rounded-xl border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#19231E] flex items-center justify-center text-[#5A625D] dark:text-[#A9B5AE] cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={activeVerseIdx <= 0}
            onClick={() => handleSelectVerse(activeVerseIdx - 1)}
            title="Önceki ayet"
            className="w-9 h-10 rounded-xl border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#19231E] flex items-center justify-center disabled:opacity-35 cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!pageData || activeVerseIdx >= pageData.verses.length - 1}
            onClick={() => handleSelectVerse(activeVerseIdx + 1)}
            title="Sonraki ayet"
            className="w-9 h-10 rounded-xl border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#19231E] flex items-center justify-center disabled:opacity-35 cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Smooth Live Volume Level Bar (never false-warns user) */}
        {mic.isListening && (
          <div className="flex items-center gap-2 text-[11px] text-[#5A625D] dark:text-[#9EB0A6]">
            <span className="shrink-0 font-medium">
              {mic.isSpeaking ? 'Ses algılanıyor' : 'Dinliyor...'}
            </span>
            <div className="flex-1 h-2 rounded-full bg-[#EAE3D3] dark:bg-[#1F2A24] overflow-hidden">
              <div
                className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-75"
                style={{ width: `${Math.max(4, mic.audioLevel)}%` }}
              />
            </div>
            <span className="tabular-nums w-8 text-right">{mic.audioLevel}%</span>
          </div>
        )}

        {/* Live heard Arabic text + quick fallback & AI tip */}
        <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
          {evaluation?.versePassed ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Geçti (%{evaluation.overallScore} ≥ %{threshold}) — Sonraki ayete geçiliyor</span>
            </span>
          ) : mic.error ? (
            <span className="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{mic.error}</span>
            </span>
          ) : mic.fullTranscript ? (
            <p dir="rtl" className="font-quran text-base text-[#1A1D1B] dark:text-[#ECE7DC] truncate max-w-[70%]">
              {mic.fullTranscript}
            </p>
          ) : (
            <span className="text-[#6B614D] dark:text-[#98A69E]">
              Aşağıdan bir ayet veya kelimeye dokunup okuyun. Geçme eşiği: %{threshold}.
            </span>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            {mic.isListening && (
              <button
                type="button"
                disabled={mic.isTranscribingServer}
                onClick={() => void mic.transcribeLastClipWithServer(activeVerse?.textUthmani)}
                className="px-2 py-1 text-[11px] font-medium rounded-md border border-[#14533C]/40 text-[#14533C] dark:text-[#6EE7B7] hover:bg-[#14533C]/10 cursor-pointer"
              >
                {mic.isTranscribingServer ? 'Kontrol ediliyor...' : 'Sesle Doğrula'}
              </button>
            )}
            {mic.fullTranscript && (
              <button
                type="button"
                disabled={loadingTip}
                onClick={() => void handleFetchAiTip()}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-[#EAE3D3]/80 dark:bg-[#1F2A24] text-[#1A1D1B] dark:text-[#ECE7DC] cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-[#B8934A]" />
                <span>{loadingTip ? '...' : 'Tecvit İpucu'}</span>
              </button>
            )}
          </div>
        </div>

        {(firstWrongNote || aiTip) && (
          <p className="text-xs text-[#5A5344] dark:text-[#C5BBA4] bg-[#F6F2E9] dark:bg-[#19231E] px-3 py-1.5 rounded-lg border border-[#EAE3D3] dark:border-[#24322A]">
            {aiTip || firstWrongNote}
          </p>
        )}
      </section>

      {/* ============================================================
          SCROLLABLE BOTTOM HALF — FULL PAGE TAJWEED VERSES
          Independent scrolling so the top feedback panel NEVER moves!
         ============================================================ */}
      <section className="flex-1 min-h-0 overflow-y-auto thin-scroll px-3 sm:px-5 py-3">
        {loading ? (
          <div className="h-full flex items-center justify-center gap-2 text-xs text-[#5A625D]">
            <Loader2 className="w-5 h-5 animate-spin text-[#14533C]" />
            <span>Sayfa {pageNumber} yükleniyor...</span>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-2.5 pb-6">
            {pageData?.verses.map((v, idx) => {
              const isActive = idx === activeVerseIdx;
              const isDone = completedVerses.has(v.verseKey);

              return (
                <div
                  key={v.verseKey}
                  ref={isActive ? activeVerseElRef : null}
                  onClick={() => handleSelectVerse(idx, 0)}
                  className={`p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#FFFDF8] dark:bg-[#17211B] border-[#14533C] dark:border-[#4ADE80]/60 shadow-xs'
                      : isDone
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/60'
                      : 'bg-[#FFFDF8]/75 dark:bg-[#131A16] border-[#EAE3D3] dark:border-[#223028] hover:border-[#C9B282]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5 text-[11px] text-[#6B614D] dark:text-[#98A69E]">
                    <span className="font-medium tabular-nums">
                      {getSurahMeta(v.surah).nameTurkish} · Ayet {v.ayah}
                    </span>
                    <span className="flex items-center gap-1.5">
                      {isDone && (
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Okundu
                        </span>
                      )}
                      {isActive && !isDone && (
                        <span className="text-[#14533C] dark:text-[#6EE7B7] font-semibold">Aktif</span>
                      )}
                    </span>
                  </div>

                  <div dir="rtl" className="font-quran text-2xl sm:text-[26px] leading-[2.1] text-right text-[#1A1D1B] dark:text-[#ECE7DC]">
                    {v.tajweedSegments && v.tajweedSegments.length > 0 ? (
                      v.tajweedSegments.map((seg, sIdx) => (
                        <span key={sIdx} className={seg.rule ? `tj-${seg.rule}` : ''}>
                          {seg.text}
                        </span>
                      ))
                    ) : (
                      v.words
                        .filter((w) => w.charType === 'word')
                        .map((w, wIdx) => (
                          <button
                            key={w.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectVerse(idx, wIdx);
                            }}
                            className="inline px-0.5 rounded hover:bg-[#14533C]/10 cursor-pointer"
                          >
                            {w.textUthmani}{' '}
                          </button>
                        ))
                    )}
                    <span className="text-[#14533C] dark:text-[#D4B16A] ayah-end-badge mx-1 text-[0.78em]">
                      ﴿{toArabicDigits(v.ayah)}﴾
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Bottom page navigation buttons */}
            <div className="flex items-center justify-between pt-3">
              <button
                type="button"
                disabled={pageNumber >= 604}
                onClick={() => onChangePage(pageNumber + 1)}
                className="px-4 py-2 text-xs font-medium rounded-xl bg-[#14533C] text-white disabled:opacity-40 cursor-pointer"
              >
                Sonraki Sayfa ({Math.min(604, pageNumber + 1)})
              </button>
              <button
                type="button"
                disabled={pageNumber <= 1}
                onClick={() => onChangePage(pageNumber - 1)}
                className="px-4 py-2 text-xs font-medium rounded-xl border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#19231E] disabled:opacity-40 cursor-pointer"
              >
                Önceki Sayfa ({Math.max(1, pageNumber - 1)})
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
