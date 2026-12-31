import React, { useEffect, useState } from 'react';
import {
  BookOpenText,
  Languages,
  Loader2,
  Mic,
  Volume2,
  X,
  Bookmark,
  Sparkles,
} from 'lucide-react';
import {
  CustomReciter,
  TafsirSlug,
  TranslationEdition,
  UiLanguage,
  VerseSelectionTarget,
} from '../types/quran';
import {
  getAyahAudioUrl,
  getSurahMeta,
  TAFSIR_OPTIONS,
  TRANSLATION_OPTIONS,
} from '../data/surahs';
import { getMutashabihatNote, MUTASHABIHAT_MAP } from '../data/mutashabihat';
import { fetchTafsirForVerse, fetchTranslationForVerse } from '../services/quranApi';
import { playSpokenCorrection, stopVoiceCorrection } from '../services/voiceCorrection';
import { UI_LABELS } from '../i18n/uiLabels';

interface VerseActionSheetProps {
  target: VerseSelectionTarget | null;
  reciterId: string;
  customReciters?: CustomReciter[];
  uiLanguage?: UiLanguage;
  defaultTranslation: TranslationEdition;
  defaultTafsir: TafsirSlug;
  onClose: () => void;
  onStartHifzFromHere: (target: VerseSelectionTarget, mode: 'tajweed' | 'course' | 'exam') => void;
  onBookmarkVerse: (target: VerseSelectionTarget) => void;
  onChangeDefaultTranslation: (ed: TranslationEdition) => void;
  onChangeDefaultTafsir: (slug: TafsirSlug) => void;
}

type SheetTab = 'actions' | 'translation' | 'tafsir';

export const VerseActionSheet: React.FC<VerseActionSheetProps> = ({
  target,
  reciterId,
  customReciters = [],
  uiLanguage = 'tr',
  defaultTranslation,
  defaultTafsir,
  onClose,
  onStartHifzFromHere,
  onBookmarkVerse,
  onChangeDefaultTranslation,
  onChangeDefaultTafsir,
}) => {
  const [activeTab, setActiveTab] = useState<SheetTab>('actions');
  const [selectedTranslation, setSelectedTranslation] = useState<TranslationEdition>(defaultTranslation);
  const [selectedTafsir, setSelectedTafsir] = useState<TafsirSlug>(defaultTafsir);
  const [translationText, setTranslationText] = useState<string>('');
  const [translationFootnotes, setTranslationFootnotes] = useState<string>('');
  const [tafsirText, setTafsirText] = useState<string>('');
  const [loadingContent, setLoadingContent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [speakingCorrection, setSpeakingCorrection] = useState(false);

  useEffect(() => {
    setActiveTab('actions');
    setTranslationText('');
    setTranslationFootnotes('');
    setTafsirText('');
    setErrorMsg(null);
  }, [target?.verseKey, target?.wordPosition]);

  useEffect(() => {
    setSelectedTranslation(defaultTranslation);
  }, [defaultTranslation]);

  useEffect(() => {
    setSelectedTafsir(defaultTafsir);
  }, [defaultTafsir]);

  useEffect(() => {
    if (!target) return;
    if (activeTab === 'translation') {
      let cancelled = false;
      setLoadingContent(true);
      setErrorMsg(null);
      fetchTranslationForVerse(selectedTranslation, target.surah, target.ayah)
        .then((res) => {
          if (!cancelled) {
            setTranslationText(res.text);
            setTranslationFootnotes(res.footnotes || '');
            setLoadingContent(false);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setErrorMsg(err instanceof Error ? err.message : 'Tercüme yüklenemedi.');
            setLoadingContent(false);
          }
        });
      return () => {
        cancelled = true;
      };
    }

    if (activeTab === 'tafsir') {
      let cancelled = false;
      setLoadingContent(true);
      setErrorMsg(null);
      fetchTafsirForVerse(selectedTafsir, target.surah, target.ayah)
        .then((text) => {
          if (!cancelled) {
            setTafsirText(text);
            setLoadingContent(false);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setErrorMsg(err instanceof Error ? err.message : 'Tefsir yüklenemedi.');
            setLoadingContent(false);
          }
        });
      return () => {
        cancelled = true;
      };
    }
  }, [activeTab, selectedTranslation, selectedTafsir, target]);

  if (!target) return null;

  const surah = getSurahMeta(target.surah);
  const trOption = TRANSLATION_OPTIONS.find((t) => t.id === selectedTranslation);
  const tfOption = TAFSIR_OPTIONS.find((t) => t.id === selectedTafsir);
  const mutashabihat = MUTASHABIHAT_MAP[target.verseKey];
  const labels = UI_LABELS[uiLanguage];

  const handleVoiceCorrect = () => {
    if (speakingCorrection) {
      stopVoiceCorrection();
      setSpeakingCorrection(false);
      return;
    }
    void playSpokenCorrection({
      mode: 'word',
      targetText: target.wordText || target.verseText,
      language: uiLanguage,
      onStart: () => setSpeakingCorrection(true),
      onEnd: () => setSpeakingCorrection(false),
    });
  };

  const playUrl = (url: string) => {
    try {
      setPlayingAudio(true);
      const audio = new Audio(url);
      audio.onended = () => setPlayingAudio(false);
      audio.onerror = () => setPlayingAudio(false);
      audio.play().catch(() => setPlayingAudio(false));
    } catch {
      setPlayingAudio(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[85dvh] rounded-t-2xl sm:rounded-2xl bg-[#FFFDF8] dark:bg-[#141C18] border border-[#DFD2B5] dark:border-[#2A3830] shadow-xl flex flex-col overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle (mobile) */}
        <div className="sm:hidden w-10 h-1 rounded-full bg-[#C9B282]/70 mx-auto mt-2.5" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 pt-3 pb-2.5 border-b border-[#EAE3D3] dark:border-[#223028] shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#1A1D1B] dark:text-[#ECE7DC] truncate">
              {surah.nameTurkish} ({surah.nameArabic}) · Ayet {target.ayah}
            </h3>
            <p className="text-xs text-[#6B614D] dark:text-[#A9B5AE] tabular-nums">
              Sayfa {target.pageNumber}
              {target.wordPosition ? ` · Seçili Kelime #${target.wordPosition}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5A625D] hover:bg-[#EAE3D3]/60 dark:hover:bg-[#223028] cursor-pointer shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Highlighted Arabic snippet */}
        <div className="px-4 py-2.5 bg-[#F6F2E9]/70 dark:bg-[#101613] border-b border-[#EAE3D3] dark:border-[#223028] shrink-0">
          <p
            dir="rtl"
            className="font-quran text-xl sm:text-2xl text-right leading-[2] text-[#1A1D1B] dark:text-[#ECE7DC] max-h-24 overflow-y-auto thin-scroll"
          >
            {target.wordText ? (
              <>
                <span className="inline-block px-2 py-0.5 rounded bg-[#14533C]/12 dark:bg-[#4ADE80]/20 text-[#14533C] dark:text-[#6EE7B7] font-semibold ml-2">
                  {target.wordText}
                </span>
                <span className="text-[#4F5652] dark:text-[#BAC4BE] text-[0.8em]">{target.verseText}</span>
              </>
            ) : (
              target.verseText
            )}
          </p>
        </div>

        {/* Clean segmented tabs: İşlemler / Tercüme / Tefsir */}
        <div className="px-4 pt-2.5 shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#EAE3D3] dark:bg-[#1B241F]">
            <button
              type="button"
              onClick={() => setActiveTab('actions')}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'actions'
                  ? 'bg-white dark:bg-[#0F1512] text-[#14533C] dark:text-[#6EE7B7] shadow-xs'
                  : 'text-[#5A5344] dark:text-[#A9B5AE]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>İşlemler</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('translation')}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'translation'
                  ? 'bg-white dark:bg-[#0F1512] text-[#14533C] dark:text-[#6EE7B7] shadow-xs'
                  : 'text-[#5A5344] dark:text-[#A9B5AE]'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              <span>Tercüme</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tafsir')}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'tafsir'
                  ? 'bg-white dark:bg-[#0F1512] text-[#14533C] dark:text-[#6EE7B7] shadow-xs'
                  : 'text-[#5A5344] dark:text-[#A9B5AE]'
              }`}
            >
              <BookOpenText className="w-3.5 h-3.5" />
              <span>Tefsir</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-4">
          {activeTab === 'actions' && (
            <div className="space-y-2.5">
              {/* Primary action requested by user: Start Hifz / Practice directly from THIS verse/word */}
              <button
                type="button"
                onClick={() => onStartHifzFromHere(target, 'course')}
                className="w-full py-3 px-4 rounded-xl bg-[#14533C] text-white font-medium text-sm flex items-center justify-between hover:bg-[#0E3B2B] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Mic className="w-4 h-4" />
                  <span>
                    {target.wordPosition
                      ? `Bu Kelimeden İtibaren Ezbere Başla (#${target.wordPosition})`
                      : `Ayet ${target.ayah}'den İtibaren Ezbere Başla`}
                  </span>
                </span>
                <span className="text-xs opacity-80">Taklidi</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onStartHifzFromHere(target, 'tajweed')}
                  className="py-2.5 px-3 rounded-xl border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#19231E] text-[#1A1D1B] dark:text-[#ECE7DC] text-xs font-medium flex items-center justify-center gap-1.5 hover:border-[#14533C] cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 text-[#14533C] dark:text-[#6EE7B7]" />
                  <span>Tecvit Kontrolü</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartHifzFromHere(target, 'exam')}
                  className="py-2.5 px-3 rounded-xl border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#19231E] text-[#1A1D1B] dark:text-[#ECE7DC] text-xs font-medium flex items-center justify-center gap-1.5 hover:border-[#14533C] cursor-pointer"
                >
                  <BookOpenText className="w-3.5 h-3.5 text-[#B8934A]" />
                  <span>Hafız Sınavı</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('translation')}
                  className="py-2.5 px-3 rounded-xl border border-[#EAE3D3] dark:border-[#26332C] bg-[#F6F2E9]/60 dark:bg-[#161F1A] text-[#1A1D1B] dark:text-[#ECE7DC] text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-[#EAE3D3]/60 cursor-pointer"
                >
                  <Languages className="w-3.5 h-3.5 text-[#14533C] dark:text-[#6EE7B7]" />
                  <span>Tam Tercümeyi Gör</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('tafsir')}
                  className="py-2.5 px-3 rounded-xl border border-[#EAE3D3] dark:border-[#26332C] bg-[#F6F2E9]/60 dark:bg-[#161F1A] text-[#1A1D1B] dark:text-[#ECE7DC] text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-[#EAE3D3]/60 cursor-pointer"
                >
                  <BookOpenText className="w-3.5 h-3.5 text-[#14533C] dark:text-[#6EE7B7]" />
                  <span>Tefsiri Gör</span>
                </button>
              </div>

              <div className="flex items-center gap-2 pt-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => playUrl(getAyahAudioUrl(reciterId, target.surah, target.ayah, customReciters))}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-[#EAE3D3] dark:border-[#26332C] text-xs font-medium text-[#1A1D1B] dark:text-[#ECE7DC] flex items-center justify-center gap-1.5 hover:bg-[#EAE3D3]/50 dark:hover:bg-[#1E2A24] cursor-pointer"
                >
                  <Volume2 className={`w-3.5 h-3.5 ${playingAudio ? 'text-[#14533C] dark:text-[#6EE7B7]' : ''}`} />
                  <span>{playingAudio ? 'Çalınıyor...' : 'Ayeti Dinle'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleVoiceCorrect}
                  className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                    speakingCorrection
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-[#EAE3D3] dark:border-[#26332C] text-[#1A1D1B] dark:text-[#ECE7DC] hover:bg-[#EAE3D3]/50 dark:hover:bg-[#1E2A24]'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>{speakingCorrection ? labels.actions.stopVoice : labels.actions.voiceCorrection}</span>
                </button>
                {target.wordAudioUrl && (
                  <button
                    type="button"
                    onClick={() => playUrl(target.wordAudioUrl!)}
                    className="py-2.5 px-3 rounded-xl border border-[#EAE3D3] dark:border-[#26332C] text-xs font-medium text-[#1A1D1B] dark:text-[#ECE7DC] flex items-center justify-center gap-1.5 hover:bg-[#EAE3D3]/50 dark:hover:bg-[#1E2A24] cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Kelime</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onBookmarkVerse(target)}
                  title="Bu ayeti kaydet"
                  className="py-2.5 px-3 rounded-xl border border-[#EAE3D3] dark:border-[#26332C] text-[#14533C] dark:text-[#D4B16A] hover:bg-[#EAE3D3]/50 dark:hover:bg-[#1E2A24] cursor-pointer"
                >
                  <Bookmark className="w-4 h-4" />
                </button>
              </div>

              {mutashabihat && (
                <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/40 space-y-1">
                  <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
                    <span>{labels.actions.similarVerses}</span>
                    <span className="tabular-nums opacity-80">{mutashabihat.similarRefs.join(', ')}</span>
                  </div>
                  <p className="text-xs text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                    {getMutashabihatNote(mutashabihat, uiLanguage)}
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'translation' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <select
                  value={selectedTranslation}
                  onChange={(e) => {
                    const val = e.target.value as TranslationEdition;
                    setSelectedTranslation(val);
                    onChangeDefaultTranslation(val);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#1A241E] text-[#1A1D1B] dark:text-[#ECE7DC]"
                >
                  {TRANSLATION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {loadingContent ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#5A625D]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#14533C]" />
                  <span>Tercüme yükleniyor...</span>
                </div>
              ) : errorMsg ? (
                <p className="text-xs text-rose-700 dark:text-rose-400 py-4">{errorMsg}</p>
              ) : (
                <div className="space-y-2">
                  <p
                    dir={trOption?.dir || 'ltr'}
                    className={`${
                      trOption?.lang === 'ug'
                        ? 'font-uyghur text-lg text-right'
                        : 'text-sm leading-relaxed'
                    } text-[#1A1D1B] dark:text-[#ECE7DC]`}
                  >
                    {translationText}
                  </p>
                  {translationFootnotes && (
                    <p
                      dir={trOption?.dir || 'ltr'}
                      className="text-xs text-[#5A625D] dark:text-[#A9B5AE] pt-2 border-t border-[#EAE3D3] dark:border-[#223028] leading-relaxed"
                    >
                      {translationFootnotes}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'tafsir' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <select
                  value={selectedTafsir}
                  onChange={(e) => {
                    const val = e.target.value as TafsirSlug;
                    setSelectedTafsir(val);
                    onChangeDefaultTafsir(val);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#1A241E] text-[#1A1D1B] dark:text-[#ECE7DC]"
                >
                  {TAFSIR_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {loadingContent ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#5A625D]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#14533C]" />
                  <span>Tefsir yükleniyor...</span>
                </div>
              ) : errorMsg ? (
                <p className="text-xs text-rose-700 dark:text-rose-400 py-4">{errorMsg}</p>
              ) : (
                <div
                  dir={tfOption?.dir || 'ltr'}
                  className={`${
                    tfOption?.lang === 'ug'
                      ? 'font-uyghur text-lg text-right leading-[2]'
                      : tfOption?.lang === 'ar'
                      ? 'font-quran text-xl text-right leading-[2.1]'
                      : 'text-sm leading-relaxed'
                  } text-[#1A1D1B] dark:text-[#ECE7DC] whitespace-pre-line`}
                >
                  {tafsirText}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
