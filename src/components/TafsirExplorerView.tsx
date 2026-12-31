import React, { useEffect, useState } from 'react';
import {
  BookOpenText,
  ChevronDown,
  ChevronUp,
  Loader2,
  Mic,
  Volume2,
} from 'lucide-react';
import {
  TafsirSlug,
  TranslationEdition,
  UiLanguage,
} from '../types/quran';
import {
  getAyahAudioUrl,
  getSurahMeta,
  SURAHS,
  TAFSIR_OPTIONS,
  toArabicDigits,
  TRANSLATION_OPTIONS,
} from '../data/surahs';
import { getMutashabihatNote, MUTASHABIHAT_MAP } from '../data/mutashabihat';
import { fetchSurahVersesText, fetchTafsirForVerse } from '../services/quranApi';
import { UI_LABELS } from '../i18n/uiLabels';

interface TafsirExplorerViewProps {
  initialSurah: number;
  defaultTranslation: TranslationEdition;
  defaultTafsir: TafsirSlug;
  reciterId: string;
  uiLanguage?: UiLanguage;
  onChangeDefaultTranslation: (ed: TranslationEdition) => void;
  onChangeDefaultTafsir: (slug: TafsirSlug) => void;
  onStartHifzFromAyah: (surah: number, ayah: number, page: number) => void;
}

export const TafsirExplorerView: React.FC<TafsirExplorerViewProps> = ({
  initialSurah,
  defaultTranslation,
  defaultTafsir,
  reciterId,
  uiLanguage = 'tr',
  onChangeDefaultTranslation,
  onChangeDefaultTafsir,
  onStartHifzFromAyah,
}) => {
  const [selectedSurah, setSelectedSurah] = useState(initialSurah || 1);
  const [translationEd, setTranslationEd] = useState<TranslationEdition>(defaultTranslation);
  const [tafsirSlug, setTafsirSlug] = useState<TafsirSlug>(defaultTafsir);
  const [verses, setVerses] = useState<{ ayah: number; arabic: string; translation: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedAyah, setExpandedAyah] = useState<number | null>(1);
  const [tafsirCache, setTafsirCache] = useState<Map<string, string>>(new Map());
  const [loadingTafsirKey, setLoadingTafsirKey] = useState<string | null>(null);
  const [playingAyah, setPlayingAyah] = useState<number | null>(null);

  const surahMeta = getSurahMeta(selectedSurah);
  const trMeta = TRANSLATION_OPTIONS.find((t) => t.id === translationEd);
  const tfMeta = TAFSIR_OPTIONS.find((t) => t.id === tafsirSlug);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchSurahVersesText(selectedSurah, translationEd)
      .then((list) => {
        if (!cancelled) {
          setVerses(list);
          setLoading(false);
          setExpandedAyah(list.length > 0 ? list[0].ayah : null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Sûre yüklenemedi.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSurah, translationEd]);

  const loadTafsir = async (ayah: number, slug: TafsirSlug) => {
    const key = `${slug}:${selectedSurah}:${ayah}`;
    if (tafsirCache.has(key)) return;
    setLoadingTafsirKey(key);
    try {
      const text = await fetchTafsirForVerse(slug, selectedSurah, ayah);
      setTafsirCache((prev) => {
        const next = new Map(prev);
        next.set(key, text);
        return next;
      });
    } catch {
      setTafsirCache((prev) => {
        const next = new Map(prev);
        next.set(key, 'Bu ayetin tefsiri şu an yüklenemedi.');
        return next;
      });
    } finally {
      setLoadingTafsirKey(null);
    }
  };

  useEffect(() => {
    if (expandedAyah !== null) {
      void loadTafsir(expandedAyah, tafsirSlug);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedAyah, tafsirSlug, selectedSurah]);

  const playAudio = (ayah: number) => {
    try {
      setPlayingAyah(ayah);
      const audio = new Audio(getAyahAudioUrl(reciterId, selectedSurah, ayah));
      audio.onended = () => setPlayingAyah(null);
      audio.onerror = () => setPlayingAyah(null);
      audio.play().catch(() => setPlayingAyah(null));
    } catch {
      setPlayingAyah(null);
    }
  };

  return (
    <div className="flex flex-col w-full h-full min-h-0 overflow-hidden bg-[#F6F2E9] dark:bg-[#0D1310]">
      {/* Filter / Edition toolbar */}
      <div className="shrink-0 bg-[#FFFDF8] dark:bg-[#131A16] border-b border-[#DFD2B5] dark:border-[#24322A] px-3 sm:px-5 py-2.5">
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-2">
          <select
            value={selectedSurah}
            onChange={(e) => setSelectedSurah(Number(e.target.value))}
            aria-label="Sûre seç"
            className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#19231E] text-[#1A1D1B] dark:text-[#ECE7DC]"
          >
            {SURAHS.map((s) => (
              <option key={s.number} value={s.number}>
                {s.number}. {s.nameTurkish} — {s.nameArabic} ({s.nameUyghur})
              </option>
            ))}
          </select>

          <select
            value={translationEd}
            onChange={(e) => {
              const val = e.target.value as TranslationEdition;
              setTranslationEd(val);
              onChangeDefaultTranslation(val);
            }}
            aria-label="Tercüme seç"
            className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#19231E] text-[#1A1D1B] dark:text-[#ECE7DC]"
          >
            {TRANSLATION_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={tafsirSlug}
            onChange={(e) => {
              const val = e.target.value as TafsirSlug;
              setTafsirSlug(val);
              onChangeDefaultTafsir(val);
            }}
            aria-label="Tefsir seç"
            className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-[#DFD2B5] dark:border-[#2C3A32] bg-white dark:bg-[#19231E] text-[#1A1D1B] dark:text-[#ECE7DC]"
          >
            {TAFSIR_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Quick 1-tap switch between Uyghur & Turkish editions */}
        <div className="max-w-4xl mx-auto flex items-center gap-2 mt-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setTranslationEd('uyghur_saleh');
              setTafsirSlug('uyghur-mokhtasar');
              onChangeDefaultTranslation('uyghur_saleh');
              onChangeDefaultTafsir('uyghur-mokhtasar');
            }}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              translationEd === 'uyghur_saleh' && tafsirSlug === 'uyghur-mokhtasar'
                ? 'bg-[#14533C] text-white'
                : 'bg-[#EAE3D3] dark:bg-[#1B241F] text-[#1A1D1B] dark:text-[#ECE7DC]'
            }`}
          >
            ئۇيغۇرچە تەرجىمە + تەپسىر
          </button>
          <button
            type="button"
            onClick={() => {
              setTranslationEd('uyghur_okyanus');
              setTafsirSlug('uyghur-mokhtasar');
              onChangeDefaultTranslation('uyghur_okyanus');
              onChangeDefaultTafsir('uyghur-mokhtasar');
            }}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              translationEd === 'uyghur_okyanus'
                ? 'bg-[#14533C] text-white'
                : 'bg-[#EAE3D3] dark:bg-[#1B241F] text-[#1A1D1B] dark:text-[#ECE7DC]'
            }`}
          >
            Okyanus ئۇيغۇرچە (GitHub)
          </button>
          <button
            type="button"
            onClick={() => {
              setTranslationEd('tr.diyanet');
              setTafsirSlug('turkish-mokhtasar');
              onChangeDefaultTranslation('tr.diyanet');
              onChangeDefaultTafsir('turkish-mokhtasar');
            }}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              translationEd === 'tr.diyanet' && tafsirSlug === 'turkish-mokhtasar'
                ? 'bg-[#14533C] text-white'
                : 'bg-[#EAE3D3] dark:bg-[#1B241F] text-[#1A1D1B] dark:text-[#ECE7DC]'
            }`}
          >
            Türkçe Meal + Muhtasar Tefsir
          </button>
          <span className="text-[11px] text-[#6B614D] dark:text-[#98A69E] ml-auto">
            {surahMeta.revelationType} · {surahMeta.ayahCount} ayet · s.{surahMeta.startPage}
          </span>
        </div>
      </div>

      {/* Scrollable Verses + Full Translation + Expandable Tafsir */}
      <div className="flex-1 min-h-0 overflow-y-auto thin-scroll px-3 sm:px-5 py-3">
        {loading ? (
          <div className="py-16 flex flex-col items-center gap-2 text-xs text-[#5A625D]">
            <Loader2 className="w-6 h-6 animate-spin text-[#14533C]" />
            <span>{surahMeta.nameTurkish} sûresi ve tercümesi yükleniyor...</span>
          </div>
        ) : error ? (
          <div className="py-12 text-center text-sm text-rose-700 dark:text-rose-400">{error}</div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-3 pb-10">
            {verses.map((v) => {
              const isOpen = expandedAyah === v.ayah;
              const cacheKey = `${tafsirSlug}:${selectedSurah}:${v.ayah}`;
              const tfText = tafsirCache.get(cacheKey);
              const tfLoading = loadingTafsirKey === cacheKey;

              return (
                <article
                  key={v.ayah}
                  className="p-4 rounded-xl bg-[#FFFDF8] dark:bg-[#141C18] border border-[#EAE3D3] dark:border-[#24322A] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B614D] dark:text-[#98A69E]">
                    <span className="font-semibold text-[#14533C] dark:text-[#6EE7B7] tabular-nums">
                      {selectedSurah}:{v.ayah} · {surahMeta.nameTurkish}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => playAudio(v.ayah)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-[#EAE3D3]/60 dark:hover:bg-[#1E2A24] cursor-pointer"
                      >
                        <Volume2 className={`w-3.5 h-3.5 ${playingAyah === v.ayah ? 'text-[#14533C]' : ''}`} />
                        <span>Dinle</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartHifzFromAyah(selectedSurah, v.ayah, surahMeta.startPage)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-[#EAE3D3]/60 dark:hover:bg-[#1E2A24] cursor-pointer"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>Ezber</span>
                      </button>
                    </div>
                  </div>

                  {/* Arabic Verse */}
                  <p dir="rtl" className="font-quran text-2xl sm:text-[27px] leading-[2.15] text-right text-[#1A1D1B] dark:text-[#ECE7DC]">
                    {v.arabic}{' '}
                    <span className="text-[#14533C] dark:text-[#D4B16A] ayah-end-badge text-[0.76em]">
                      ﴿{toArabicDigits(v.ayah)}﴾
                    </span>
                  </p>

                  {/* Full Translation */}
                  {v.translation && (
                    <p
                      dir={trMeta?.dir || 'ltr'}
                      className={`${
                        trMeta?.lang === 'ug'
                          ? 'font-uyghur text-lg text-right'
                          : 'text-sm leading-relaxed'
                      } text-[#333A36] dark:text-[#CFD8D3] pt-2 border-t border-[#EAE3D3]/80 dark:border-[#223028]`}
                    >
                      {v.translation}
                    </p>
                  )}

                  {/* Tafsir Toggle */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setExpandedAyah(isOpen ? null : v.ayah)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14533C] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                    >
                      <BookOpenText className="w-3.5 h-3.5" />
                      <span>{tfMeta?.shortLabel || 'Tefsir'}</span>
                      {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {isOpen && (
                      <div className="mt-2 space-y-2">
                        {MUTASHABIHAT_MAP[`${selectedSurah}:${v.ayah}`] && (
                          <div className="p-2.5 rounded-lg bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/40 text-xs space-y-0.5">
                            <div className="font-semibold text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2 text-[11px]">
                              <span>{UI_LABELS[uiLanguage].actions.similarVerses}</span>
                              <span className="tabular-nums opacity-80">
                                {MUTASHABIHAT_MAP[`${selectedSurah}:${v.ayah}`].similarRefs.join(', ')}
                              </span>
                            </div>
                            <p className="text-[#374151] dark:text-[#D1D5DB]">
                              {getMutashabihatNote(MUTASHABIHAT_MAP[`${selectedSurah}:${v.ayah}`], uiLanguage)}
                            </p>
                          </div>
                        )}
                        <div className="p-3.5 rounded-lg bg-[#F6F2E9]/90 dark:bg-[#0F1512] border border-[#EAE3D3] dark:border-[#223028]">
                          {tfLoading ? (
                            <div className="flex items-center gap-2 text-xs text-[#5A625D]">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#14533C]" />
                              <span>Tefsir yükleniyor...</span>
                            </div>
                          ) : (
                            <div
                              dir={tfMeta?.dir || 'ltr'}
                              className={`${
                                tfMeta?.lang === 'ug'
                                  ? 'font-uyghur text-[17px] text-right leading-[2]'
                                  : tfMeta?.lang === 'ar'
                                  ? 'font-quran text-xl text-right leading-[2.1]'
                                  : 'text-xs sm:text-sm leading-relaxed'
                              } text-[#1A1D1B] dark:text-[#E2E7E4] whitespace-pre-line`}
                            >
                              {tfText || 'Yükleniyor...'}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
