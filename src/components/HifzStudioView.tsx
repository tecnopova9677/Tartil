import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Volume2,
  Award,
  X,
} from 'lucide-react';
import {
  CustomReciter,
  HifzSubTab,
  MistakeRecord,
  MushafPageData,
  MushafVerse,
  UiLanguage,
} from '../types/quran';
import { getAyahAudioUrl, getSurahMeta, toArabicDigits } from '../data/surahs';
import { fetchMushafPage } from '../services/quranApi';
import { evaluateRecitationWords, wordSimilarity } from '../utils/arabicMatch';
import { useRecitationMic } from '../hooks/useRecitationMic';
import {
  fetchCoachNote,
  playSpokenCorrection,
  stopVoiceCorrection,
} from '../services/voiceCorrection';
import { UI_LABELS } from '../i18n/uiLabels';

interface HifzStudioViewProps {
  subTab: HifzSubTab;
  pageNumber: number;
  initialVerseKey?: string;
  initialWordPosition?: number;
  reciterId: string;
  customReciters?: CustomReciter[];
  uiLanguage?: UiLanguage;
  strictMode: boolean;
  autoAdvancePage: boolean;
  mistakes: MistakeRecord[];
  onChangeSubTab: (t: HifzSubTab) => void;
  onChangePage: (page: number) => void;
  onToggleStrictMode: (strict: boolean) => void;
  onLogMistake: (mistake: Omit<MistakeRecord, 'createdAt' | 'resolved'>) => void;
  onResolveMistake: (id: string) => void;
  onActiveMicChange: (active: boolean) => void;
  onOpenJumpModal: () => void;
  onAutoAdvanceNotice: (msg: string) => void;
}

export const HifzStudioView: React.FC<HifzStudioViewProps> = ({
  subTab,
  pageNumber,
  initialVerseKey,
  initialWordPosition,
  reciterId,
  customReciters = [],
  uiLanguage = 'tr',
  strictMode,
  autoAdvancePage,
  mistakes,
  onChangeSubTab,
  onChangePage,
  onToggleStrictMode,
  onLogMistake,
  onResolveMistake,
  onActiveMicChange,
  onOpenJumpModal,
  onAutoAdvanceNotice,
}) => {
  const [pageData, setPageData] = useState<MushafPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [verseIdx, setVerseIdx] = useState(0);
  const [startWordIdx, setStartWordIdx] = useState(0);
  const [revealAllExam, setRevealAllExam] = useState(false);
  const [peekCount, setPeekCount] = useState(0);
  const [loopAudio, setLoopAudio] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [showResolved, setShowResolved] = useState(false);
  const [practicingMistake, setPracticingMistake] = useState<MistakeRecord | null>(null);
  const [speakingCorrection, setSpeakingCorrection] = useState(false);
  const [coachTip, setCoachTip] = useState<string | null>(null);
  const [loadingCoachTip, setLoadingCoachTip] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const advancedRef = useRef<string | null>(null);
  const loggedRef = useRef<Set<string>>(new Set());

  const mic = useRecitationMic();

  useEffect(() => {
    onActiveMicChange(mic.isListening);
  }, [mic.isListening, onActiveMicChange]);

  // Stop audio when unmounting or changing sub-tab
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    mic.resetTranscript();
    setRevealAllExam(false);
    setPeekCount(0);
    advancedRef.current = null;
    if (subTab !== 'mistakes') {
      setPracticingMistake(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchMushafPage(pageNumber, false)
      .then((data) => {
        if (cancelled) return;
        setPageData(data);
        setLoading(false);
        if (initialVerseKey) {
          const idx = data.verses.findIndex((v) => v.verseKey === initialVerseKey);
          setVerseIdx(idx >= 0 ? idx : 0);
          setStartWordIdx(initialWordPosition && initialWordPosition > 1 ? initialWordPosition - 1 : 0);
        } else {
          setVerseIdx(0);
          setStartWordIdx(0);
        }
        advancedRef.current = null;
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pageNumber, initialVerseKey, initialWordPosition]);

  const activeVerse: MushafVerse | undefined = pageData?.verses[verseIdx];
  const threshold = strictMode ? 80 : 50;

  const evaluation = useMemo(() => {
    if (!activeVerse || subTab === 'mistakes') return null;
    return evaluateRecitationWords(activeVerse.words, mic.fullTranscript, strictMode, startWordIdx);
  }, [activeVerse, mic.fullTranscript, strictMode, startWordIdx, subTab]);

  // Mistake practice live similarity score
  const mistakePracticeScore = useMemo(() => {
    if (!practicingMistake || !mic.fullTranscript.trim()) return 0;
    const target = practicingMistake.expectedText;
    const tokens = mic.fullTranscript.trim().split(/\s+/);
    let best = wordSimilarity(target, mic.fullTranscript, strictMode);
    for (const tok of tokens) {
      best = Math.max(best, wordSimilarity(target, tok, strictMode));
    }
    return best;
  }, [practicingMistake, mic.fullTranscript, strictMode]);

  const mistakePassed = mistakePracticeScore >= threshold;

  // Log mistakes & auto-advance verse / next page when passed
  useEffect(() => {
    if (subTab === 'mistakes' || !activeVerse || !evaluation || !pageData) return;

    if (mic.fullTranscript.trim().length > 0) {
      evaluation.results.forEach((r) => {
        if (r.status === 'wrong') {
          const key = `${activeVerse.verseKey}:${r.position}`;
          if (!loggedRef.current.has(key)) {
            loggedRef.current.add(key);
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
              source: subTab === 'exam' ? 'exam' : 'course',
            });
          }
        }
      });
    }

    if (evaluation.versePassed && advancedRef.current !== activeVerse.verseKey) {
      advancedRef.current = activeVerse.verseKey;
      const timer = window.setTimeout(() => {
        mic.resetTranscript();
        setRevealAllExam(false);
        setPeekCount(0);
        if (verseIdx + 1 < pageData.verses.length) {
          setVerseIdx((i) => i + 1);
          setStartWordIdx(0);
        } else if (autoAdvancePage && pageNumber < 604) {
          onAutoAdvanceNotice(`Sayfa ${pageNumber} tamamlandı! Sayfa ${pageNumber + 1}'e geçiliyor...`);
          onChangePage(pageNumber + 1);
        }
      }, 1000);
      return () => window.clearTimeout(timer);
    }
  }, [
    subTab,
    activeVerse,
    evaluation,
    pageData,
    mic,
    verseIdx,
    autoAdvancePage,
    pageNumber,
    onChangePage,
    onAutoAdvanceNotice,
    onLogMistake,
    strictMode,
  ]);

  const playVerseAudio = (surah: number, ayah: number) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      if (isPlayingAudio) {
        setIsPlayingAudio(false);
        return;
      }
    }
    const audio = new Audio(getAyahAudioUrl(reciterId, surah, ayah));
    audio.loop = loopAudio;
    audio.onplay = () => setIsPlayingAudio(true);
    audio.onended = () => setIsPlayingAudio(false);
    audio.onerror = () => setIsPlayingAudio(false);
    audioRef.current = audio;
    audio.play().catch(() => setIsPlayingAudio(false));
  };

  const activeMistakes = mistakes.filter((m) => !m.resolved);
  const resolvedMistakes = mistakes.filter((m) => m.resolved);
  const displayedMistakes = showResolved ? resolvedMistakes : activeMistakes;

  const surahMeta = activeVerse ? getSurahMeta(activeVerse.surah) : null;

  return (
    <div className="flex flex-col w-full h-full min-h-0 overflow-hidden bg-[#F6F2E9] dark:bg-[#0D1310]">
      {/* CLEAN, SEPARATED HEADER — ZERO OVERLAPPING TEXT */}
      <div className="shrink-0 bg-[#FFFDF8] dark:bg-[#131A16] border-b border-[#DFD2B5] dark:border-[#24322A] px-3 sm:px-5 pt-2.5 pb-2.5 space-y-2.5">
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#EAE3D3] dark:bg-[#1B241F] max-w-2xl mx-auto">
          <button
            type="button"
            onClick={() => onChangeSubTab('course')}
            className={`py-2 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap truncate cursor-pointer ${
              subTab === 'course'
                ? 'bg-white dark:bg-[#0F1512] text-[#14533C] dark:text-[#6EE7B7] shadow-xs'
                : 'text-[#5A5344] dark:text-[#A9B5AE]'
            }`}
          >
            Taklidi Kurs
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('exam')}
            className={`py-2 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap truncate cursor-pointer ${
              subTab === 'exam'
                ? 'bg-white dark:bg-[#0F1512] text-[#14533C] dark:text-[#6EE7B7] shadow-xs'
                : 'text-[#5A5344] dark:text-[#A9B5AE]'
            }`}
          >
            Hafız Sınavı
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('mistakes')}
            className={`py-2 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap truncate cursor-pointer ${
              subTab === 'mistakes'
                ? 'bg-white dark:bg-[#0F1512] text-[#14533C] dark:text-[#6EE7B7] shadow-xs'
                : 'text-[#5A5344] dark:text-[#A9B5AE]'
            }`}
          >
            Hatalarım ({activeMistakes.length})
          </button>
        </div>

        {/* Dedicated second row strictly for active sub-tab meta + threshold toggle (plenty of breathing room) */}
        <div className="flex items-center justify-between gap-3 max-w-2xl mx-auto flex-wrap">
          {subTab !== 'mistakes' ? (
            <button
              type="button"
              onClick={onOpenJumpModal}
              className="text-xs font-medium text-[#14533C] dark:text-[#6EE7B7] hover:underline tabular-nums cursor-pointer"
            >
              {surahMeta ? `${surahMeta.nameTurkish} · Ayet ${activeVerse?.ayah}` : `Sayfa ${pageNumber}`} · s.{pageNumber}
            </button>
          ) : (
            <span className="text-xs font-medium text-[#5A5344] dark:text-[#A9B5AE]">
              Aktif hata: {activeMistakes.length} · Çözülen: {resolvedMistakes.length}
            </span>
          )}

          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#EAE3D3] dark:bg-[#1B241F]">
            <button
              type="button"
              onClick={() => onToggleStrictMode(false)}
              className={`px-2 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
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
              className={`px-2 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                strictMode
                  ? 'bg-[#14533C] text-white shadow-xs'
                  : 'text-[#5A5344] dark:text-[#A9B5AE]'
              }`}
            >
              Tecvitli %80
            </button>
          </div>
        </div>
      </div>

      {/* MAIN BODY */}
      <div className="flex-1 min-h-0 overflow-y-auto thin-scroll px-3 sm:px-5 py-4">
        <div className="max-w-2xl mx-auto space-y-4 pb-8">
          {/* ==========================================================
              TAKLİDİ HAFIZ KURSU & HAFIZ SINAVI — BOTH WITH LIVE MIC!
             ========================================================== */}
          {(subTab === 'course' || subTab === 'exam') && (
            <>
              {loading ? (
                <div className="py-16 flex flex-col items-center gap-2 text-xs text-[#5A625D]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#14533C]" />
                  <span>Ayetler hazırlanıyor...</span>
                </div>
              ) : activeVerse && evaluation ? (
                <>
                  {/* Clear title + status card */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF8] dark:bg-[#141C18] border border-[#DFD2B5] dark:border-[#2A3830] shadow-xs space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <h2 className="text-sm font-semibold text-[#1A1D1B] dark:text-[#ECE7DC]">
                          {subTab === 'course' ? 'Taklidi Hafız Kursu' : 'Hafız Sınavı'}
                        </h2>
                        <p className="text-xs text-[#6B614D] dark:text-[#98A69E] mt-0.5">
                          {subTab === 'course'
                            ? 'Önce ayeti dinleyin, sonra mikrofonu açıp canlı takip ile tekrarlayın.'
                            : 'Ayet gizli başlar; mikrofona okudukça doğru kelimeler yeşil, hatalılar kırmızı açılır.'}
                        </p>
                      </div>

                      {subTab === 'exam' && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPeekCount((c) => c + 1)}
                            className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-[#DFD2B5] dark:border-[#2C3A32] hover:bg-[#EAE3D3]/60 dark:hover:bg-[#1F2A24] cursor-pointer"
                          >
                            İpucu (+1)
                          </button>
                          <button
                            type="button"
                            onClick={() => setRevealAllExam((v) => !v)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-[#DFD2B5] dark:border-[#2C3A32] hover:bg-[#EAE3D3]/60 dark:hover:bg-[#1F2A24] cursor-pointer"
                          >
                            {revealAllExam ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{revealAllExam ? 'Gizle' : 'Göster'}</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Live Arabic word-by-word canvas */}
                    <div
                      dir="rtl"
                      className="min-h-[120px] p-4 rounded-xl bg-[#F6F2E9]/70 dark:bg-[#0F1512] border border-[#EAE3D3] dark:border-[#223028] flex flex-wrap gap-2 items-center justify-center"
                    >
                      {evaluation.results.map((r, idx) => {
                        const isExamHidden =
                          subTab === 'exam' &&
                          !revealAllExam &&
                          r.status !== 'correct' &&
                          r.status !== 'wrong' &&
                          r.status !== 'close' &&
                          idx >= startWordIdx + peekCount;

                        return (
                          <button
                            key={r.position}
                            type="button"
                            onClick={() => {
                              setStartWordIdx(idx);
                              mic.resetTranscript();
                              advancedRef.current = null;
                            }}
                            title="Bu kelimeden itibaren başla"
                            className={`font-quran text-2xl sm:text-3xl px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                              r.status === 'correct'
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-600 text-emerald-800 dark:text-emerald-300'
                                : r.status === 'wrong'
                                ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-400 dark:border-rose-600 text-rose-800 dark:text-rose-300'
                                : r.status === 'close'
                                ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-400 dark:border-amber-600 text-amber-800 dark:text-amber-300'
                                : r.status === 'current' && subTab === 'course'
                                ? 'bg-[#FFF3CD] dark:bg-[#3A2E14] border-[#C9A243] text-[#1A1D1B] dark:text-[#FDE68A]'
                                : isExamHidden
                                ? 'bg-[#E5DEC9] dark:bg-[#1F2B24] border-dashed border-[#B8AC92] dark:border-[#394A40] text-transparent select-none'
                                : 'bg-white dark:bg-[#17201B] border-[#EAE3D3] dark:border-[#24322A] text-[#1A1D1B] dark:text-[#ECE7DC]'
                            }`}
                          >
                            {isExamHidden ? '•••••' : r.word}
                          </button>
                        );
                      })}
                      <span className="font-quran text-xl text-[#14533C] dark:text-[#D4B16A] ayah-end-badge mx-1">
                        ﴿{toArabicDigits(activeVerse.ayah)}﴾
                      </span>
                    </div>

                    {/* Explicit live verdict banner (ALWAYS shows clear Doğru / Hatalı / Bekleniyor feedback!) */}
                    <div className="grid grid-cols-3 gap-2 py-2 px-3 rounded-xl bg-[#F6F2E9] dark:bg-[#19231E] text-center">
                      <div>
                        <div className="text-[11px] text-[#5A5344] dark:text-[#9EB0A6]">Doğruluk</div>
                        <div
                          className={`text-base font-bold tabular-nums ${
                            evaluation.overallScore >= threshold
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : evaluation.overallScore > 0
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-[#1A1D1B] dark:text-[#ECE7DC]'
                          }`}
                        >
                          %{evaluation.overallScore}
                        </div>
                      </div>
                      <div className="border-x border-[#DFD2B5] dark:border-[#2C3A32]">
                        <div className="text-[11px] text-[#5A5344] dark:text-[#9EB0A6]">Doğru</div>
                        <div className="text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {evaluation.passedCount}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[#5A5344] dark:text-[#9EB0A6]">Hatalı</div>
                        <div className="text-base font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                          {evaluation.wrongCount}
                        </div>
                      </div>
                    </div>

                    {/* Explicit status line */}
                    <div className="text-center text-xs font-medium min-h-[20px]">
                      {evaluation.versePassed ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" />
                          Doğru okundu (%{evaluation.overallScore} ≥ %{threshold}) — Sonraki ayete geçiliyor
                        </span>
                      ) : mic.fullTranscript ? (
                        <span
                          className={
                            evaluation.wrongCount > 0
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }
                        >
                          {evaluation.wrongCount > 0
                            ? `${evaluation.wrongCount} kelimede hata algılandı — Devam edin veya tekrar okuyun.`
                            : `Canlı takip aktif: ${evaluation.passedCount} kelime doğru.`}
                        </span>
                      ) : mic.isListening ? (
                        <span className="text-[#14533C] dark:text-[#6EE7B7]">
                          {mic.isSpeaking
                            ? 'Sesiniz net algılanıyor, okumaya devam edin...'
                            : 'Mikrofon açık — Rahat ses tonuyla başlayabilirsiniz.'}
                        </span>
                      ) : (
                        <span className="text-[#6B614D] dark:text-[#98A69E]">
                          Başlamak için mikrofon düğmesine basın.
                        </span>
                      )}
                    </div>

                    {/* Smooth VU level bar */}
                    {mic.isListening && (
                      <div className="flex items-center gap-2 text-[11px] text-[#5A625D] dark:text-[#9EB0A6]">
                        <span>Ses Seviyesi</span>
                        <div className="flex-1 h-2.5 rounded-full bg-[#EAE3D3] dark:bg-[#1E2A24] overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-75"
                            style={{ width: `${Math.max(4, mic.audioLevel)}%` }}
                          />
                        </div>
                        <span className="tabular-nums w-8 text-right">{mic.audioLevel}%</span>
                      </div>
                    )}

                    {/* Error or Live Transcript */}
                    {mic.error && (
                      <div className="flex items-start gap-2 text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-900">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{mic.error}</span>
                      </div>
                    )}

                    {mic.fullTranscript && (
                      <div className="p-2.5 rounded-lg bg-[#F6F2E9] dark:bg-[#101613] border border-[#EAE3D3] dark:border-[#223028]">
                        <div className="text-[11px] text-[#6B614D] dark:text-[#98A69E] mb-0.5">Algılanan Okuma:</div>
                        <p dir="rtl" className="font-quran text-lg text-right text-[#1A1D1B] dark:text-[#ECE7DC]">
                          {mic.fullTranscript}
                        </p>
                      </div>
                    )}

                    {/* Primary Controls */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => (mic.isListening ? mic.stop() : void mic.start())}
                        className={`flex-1 min-h-[46px] px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          mic.isListening
                            ? 'bg-rose-600 text-white hover:bg-rose-700'
                            : 'bg-[#14533C] text-white hover:bg-[#0E3B2B]'
                        }`}
                      >
                        {mic.isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        <span>{mic.isListening ? 'Durdur' : 'Mikrofonu Başlat'}</span>
                      </button>

                      {subTab === 'course' && (
                        <>
                          <button
                            type="button"
                            onClick={() => playVerseAudio(activeVerse.surah, activeVerse.ayah)}
                            className="min-h-[46px] px-3.5 rounded-xl border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#19231E] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                          >
                            <Volume2 className={`w-4 h-4 text-[#14533C] dark:text-[#6EE7B7] ${isPlayingAudio ? 'animate-pulse' : ''}`} />
                            <span>{isPlayingAudio ? 'Dur' : 'Dinle'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setLoopAudio((v) => !v)}
                            className={`min-h-[46px] px-3 rounded-xl border text-xs font-medium cursor-pointer ${
                              loopAudio
                                ? 'border-[#14533C] bg-[#14533C]/10 text-[#14533C] dark:text-[#6EE7B7]'
                                : 'border-[#DFD2B5] dark:border-[#2C3A32] text-[#5A625D] dark:text-[#A9B5AE]'
                            }`}
                          >
                            Tekrar
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          mic.resetTranscript();
                          setPeekCount(0);
                          advancedRef.current = null;
                        }}
                        title="Sıfırla"
                        className="w-11 min-h-[46px] rounded-xl border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#19231E] flex items-center justify-center cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Server-side AI audio check fallback button */}
                    {mic.isListening && (
                      <button
                        type="button"
                        disabled={mic.isTranscribingServer}
                        onClick={() => void mic.transcribeLastClipWithServer(activeVerse.textUthmani)}
                        className="w-full py-2 rounded-lg border border-[#14533C]/35 text-xs font-medium text-[#14533C] dark:text-[#6EE7B7] hover:bg-[#14533C]/8 cursor-pointer"
                      >
                        {mic.isTranscribingServer
                          ? 'Kayıt analiz ediliyor...'
                          : 'Kayıtlı Sesi AI ile Doğrula (Alternatif Kontrol)'}
                      </button>
                    )}

                    {/* Prev / Next verse */}
                    <div className="flex items-center justify-between pt-2 border-t border-[#EAE3D3] dark:border-[#223028]">
                      <button
                        type="button"
                        disabled={verseIdx <= 0}
                        onClick={() => {
                          setVerseIdx((i) => i - 1);
                          setStartWordIdx(0);
                          mic.resetTranscript();
                          setRevealAllExam(false);
                          setPeekCount(0);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg hover:bg-[#EAE3D3]/60 dark:hover:bg-[#1E2A24] disabled:opacity-35 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                        <span>Önceki Ayet</span>
                      </button>
                      <span className="text-xs text-[#6B614D] dark:text-[#98A69E] tabular-nums">
                        {verseIdx + 1} / {pageData?.verses.length || 0}
                      </span>
                      <button
                        type="button"
                        disabled={!pageData || verseIdx >= pageData.verses.length - 1}
                        onClick={() => {
                          setVerseIdx((i) => i + 1);
                          setStartWordIdx(0);
                          mic.resetTranscript();
                          setRevealAllExam(false);
                          setPeekCount(0);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg hover:bg-[#EAE3D3]/60 dark:hover:bg-[#1E2A24] disabled:opacity-35 cursor-pointer"
                      >
                        <span>Sonraki Ayet</span>
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Quick verse selector strip for jumping anywhere on the page */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-[#5A5344] dark:text-[#A9B5AE] px-1">
                      Bu Sayfadaki Ayetler (İstediğiniz ayetten başlayın)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {pageData?.verses.map((v, idx) => (
                        <button
                          key={v.verseKey}
                          type="button"
                          onClick={() => {
                            setVerseIdx(idx);
                            setStartWordIdx(0);
                            mic.resetTranscript();
                            setRevealAllExam(false);
                            setPeekCount(0);
                          }}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border tabular-nums cursor-pointer transition-colors ${
                            idx === verseIdx
                              ? 'bg-[#14533C] text-white border-[#14533C]'
                              : 'bg-[#FFFDF8] dark:bg-[#141C18] border-[#DFD2B5] dark:border-[#2A3830] text-[#1A1D1B] dark:text-[#ECE7DC]'
                          }`}
                        >
                          {v.surah}:{v.ayah}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}
            </>
          )}

          {/* ==========================================================
              HATALARIM — PRACTICE BUTTON → MIC → "ÖĞRENDİM" BUTTON
             ========================================================== */}
          {subTab === 'mistakes' && (
            <div className="space-y-3">
              {/* Toggle Active vs Resolved */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#EAE3D3] dark:bg-[#1B241F]">
                  <button
                    type="button"
                    onClick={() => setShowResolved(false)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      !showResolved
                        ? 'bg-white dark:bg-[#0F1512] text-[#14533C] dark:text-[#6EE7B7] shadow-xs'
                        : 'text-[#5A5344] dark:text-[#A9B5AE]'
                    }`}
                  >
                    Çalışılacak ({activeMistakes.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowResolved(true)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      showResolved
                        ? 'bg-white dark:bg-[#0F1512] text-[#14533C] dark:text-[#6EE7B7] shadow-xs'
                        : 'text-[#5A5344] dark:text-[#A9B5AE]'
                    }`}
                  >
                    Öğrenilen ({resolvedMistakes.length})
                  </button>
                </div>
              </div>

              {/* Active Mistake Practice Card (appears when user taps "Alıştırma Yap") */}
              {practicingMistake && (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF8] dark:bg-[#141C18] border-2 border-[#14533C] dark:border-[#4ADE80]/60 shadow-sm space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1A1D1B] dark:text-[#ECE7DC]">
                        Hata Düzeltme Alıştırması
                      </h3>
                      <p className="text-xs text-[#6B614D] dark:text-[#98A69E]">
                        {getSurahMeta(practicingMistake.surah).nameTurkish} · Ayet {practicingMistake.ayah} · Doğruluk eşiği %{threshold}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        mic.stop();
                        mic.resetTranscript();
                        setPracticingMistake(null);
                      }}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#EAE3D3]/60 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div
                    dir="rtl"
                    className="py-5 px-4 rounded-xl bg-[#F6F2E9] dark:bg-[#0F1512] text-center font-quran text-4xl text-[#1A1D1B] dark:text-[#ECE7DC]"
                  >
                    {practicingMistake.expectedText}
                  </div>

                  {/* Live Score */}
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#EAE3D3]/50 dark:bg-[#1B241F] text-xs">
                    <span>Anlık Eşleşme</span>
                    <span
                      className={`font-bold text-sm tabular-nums ${
                        mistakePassed
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-[#1A1D1B] dark:text-[#ECE7DC]'
                      }`}
                    >
                      %{mistakePracticeScore} {mistakePassed ? '(Doğru!)' : ''}
                    </span>
                  </div>

                  {mic.isListening && (
                    <div className="flex items-center gap-2 text-[11px] text-[#5A625D]">
                      <span>Ses</span>
                      <div className="flex-1 h-2 rounded-full bg-[#EAE3D3] dark:bg-[#1E2A24] overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 transition-all duration-75"
                          style={{ width: `${Math.max(4, mic.audioLevel)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => (mic.isListening ? mic.stop() : void mic.start())}
                      className={`flex-1 min-h-[44px] px-4 rounded-xl text-sm font-medium flex items-center justify-center gap-2 cursor-pointer ${
                        mic.isListening
                          ? 'bg-rose-600 text-white'
                          : 'bg-[#14533C] text-white hover:bg-[#0E3B2B]'
                      }`}
                    >
                      {mic.isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      <span>{mic.isListening ? 'Durdur' : 'Mikrofonu Aç'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => playVerseAudio(practicingMistake.surah, practicingMistake.ayah)}
                      className="min-h-[44px] px-3.5 rounded-xl border border-[#DFD2B5] dark:border-[#2C3A32] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>Dinle</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (speakingCorrection) {
                          stopVoiceCorrection();
                          setSpeakingCorrection(false);
                          return;
                        }
                        void playSpokenCorrection({
                          mode: 'word',
                          targetText: practicingMistake.expectedText,
                          language: uiLanguage,
                          onStart: () => setSpeakingCorrection(true),
                          onEnd: () => setSpeakingCorrection(false),
                        });
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl border border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>
                        {speakingCorrection
                          ? UI_LABELS[uiLanguage].actions.stopVoice
                          : UI_LABELS[uiLanguage].actions.voiceCorrection}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={loadingCoachTip}
                      onClick={async () => {
                        setLoadingCoachTip(true);
                        setCoachTip(null);
                        try {
                          const tip = await fetchCoachNote({
                            language: uiLanguage,
                            mistakes: [
                              {
                                ayah: practicingMistake.ayah,
                                expectedText: practicingMistake.expectedText,
                                spokenText: practicingMistake.spokenText,
                                status: 'wrong',
                              },
                            ],
                          });
                          setCoachTip(tip || 'Tekrar ederek sesleri netleştirebilirsiniz.');
                        } catch {
                          setCoachTip('Hoca notu şu anda alınamadı.');
                        } finally {
                          setLoadingCoachTip(false);
                        }
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl border border-[#DFD2B5] dark:border-[#2C3A32] text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {loadingCoachTip ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                      <span>{UI_LABELS[uiLanguage].actions.coachNote}</span>
                    </button>
                  </div>

                  {coachTip && (
                    <div
                      dir={UI_LABELS[uiLanguage].dir}
                      className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/40 text-xs leading-relaxed text-[#374151] dark:text-[#E5E7EB]"
                    >
                      {coachTip}
                    </div>
                  )}

                  {/* When read accurately, the prominent "Öğrendim" button appears! */}
                  {mistakePassed && (
                    <button
                      type="button"
                      onClick={() => {
                        onResolveMistake(practicingMistake.id);
                        mic.stop();
                        mic.resetTranscript();
                        setPracticingMistake(null);
                      }}
                      className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <Check className="w-5 h-5" />
                      <span>Öğrendim — Hatayı Düzelt</span>
                    </button>
                  )}
                </div>
              )}

              {displayedMistakes.length === 0 ? (
                <div className="py-12 px-6 rounded-2xl bg-[#FFFDF8] dark:bg-[#141C18] border border-[#EAE3D3] dark:border-[#223028] text-center space-y-2">
                  <Award className="w-8 h-8 mx-auto text-[#14533C] dark:text-[#6EE7B7]" />
                  <p className="text-sm font-semibold text-[#1A1D1B] dark:text-[#ECE7DC]">
                    {showResolved ? 'Henüz çözülen hata yok.' : 'Harika! Bekleyen hata kaydı yok.'}
                  </p>
                  <p className="text-xs text-[#6B614D] dark:text-[#98A69E]">
                    Tecvit Kontrolü, Taklidi Kurs veya Hafız Sınavı sırasında hatalı okunan kelimeler burada toplanır.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {displayedMistakes.map((m) => (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl bg-[#FFFDF8] dark:bg-[#141C18] border border-[#EAE3D3] dark:border-[#24322A] flex items-center justify-between gap-3 flex-wrap"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[11px] text-[#6B614D] dark:text-[#98A69E]">
                          <span className="font-medium tabular-nums">
                            {getSurahMeta(m.surah).nameTurkish} {m.ayah}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>s.{m.pageNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">Eşleşme %{m.score}</span>
                        </div>
                        <p dir="rtl" className="font-quran text-2xl text-right text-[#1A1D1B] dark:text-[#ECE7DC] mt-1">
                          {m.expectedText}
                        </p>
                      </div>

                      {!m.resolved ? (
                        <button
                          type="button"
                          onClick={() => {
                            mic.resetTranscript();
                            setPracticingMistake(m);
                            void mic.start();
                          }}
                          className="min-h-[42px] px-4 rounded-xl bg-[#14533C] text-white text-xs font-semibold hover:bg-[#0E3B2B] flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Mic className="w-3.5 h-3.5" />
                          <span>Alıştırma Yap</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Öğrenildi</span>
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
