import React, { useMemo, useRef, useState } from 'react';
import { Bookmark, ChevronRight, Search, X } from 'lucide-react';
import { BookmarkItem } from '../types/quran';
import { getSurahMeta, JUZ_START_PAGES, SURAHS } from '../data/surahs';

interface PageJumpModalProps {
  open: boolean;
  currentPage: number;
  bookmarks?: BookmarkItem[];
  onClose: () => void;
  onSelectPage: (page: number) => void;
}

export const PageJumpModal: React.FC<PageJumpModalProps> = ({
  open,
  currentPage,
  bookmarks = [],
  onClose,
  onSelectPage,
}) => {
  const [tab, setTab] = useState<'surah' | 'juz' | 'bookmarks'>('surah');
  const [query, setQuery] = useState('');
  const [pageInput, setPageInput] = useState(String(currentPage));
  const listRef = useRef<HTMLDivElement | null>(null);

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        s.nameTurkish.toLowerCase().includes(q) ||
        s.nameArabic.includes(q) ||
        s.nameUyghur.includes(q) ||
        String(s.number) === q
    );
  }, [query]);

  // Group surahs by Juz for exact Tarteel drawer visual hierarchy
  const groupedByJuz = useMemo(() => {
    const groups: { juz: number; surahs: typeof SURAHS }[] = [];
    let currentJuz = -1;
    for (const s of filteredSurahs) {
      if (s.juz !== currentJuz) {
        currentJuz = s.juz;
        groups.push({ juz: s.juz, surahs: [s] });
      } else {
        groups[groups.length - 1].surahs.push(s);
      }
    }
    return groups;
  }, [filteredSurahs]);

  if (!open) return null;

  const jump = (p: number) => {
    const clamped = Math.max(1, Math.min(604, Math.round(p)));
    onSelectPage(clamped);
    onClose();
  };

  const currentSurah =
    [...SURAHS].reverse().find((s) => s.startPage <= currentPage) || SURAHS[0];

  const scrollToJuz = (juzNum: number) => {
    if (tab === 'surah') {
      const el = document.getElementById(`drawer-juz-${juzNum}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (tab === 'juz') {
      const el = document.getElementById(`drawer-juz-row-${juzNum}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg h-[84dvh] sm:h-[80dvh] rounded-t-3xl sm:rounded-3xl bg-[#FFFFFF] dark:bg-[#121815] shadow-2xl flex flex-col overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="w-10 h-1 rounded-full bg-black/15 dark:bg-white/20 mx-auto mt-2.5 shrink-0" />

        {/* Header: Search & Close */}
        <div className="flex items-center gap-2 px-4 pt-2.5 pb-2 shrink-0">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8B8F8C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (tab !== 'surah') setTab('surah');
              }}
              placeholder="Sûre veya sayfa ara..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#F3F4F6] dark:bg-[#1B241F] text-[#1A1D1B] dark:text-[#ECE7DC] placeholder:text-[#8B8F8C] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              jump(Number(pageInput) || 1);
            }}
            className="flex items-center gap-1 shrink-0"
          >
            <input
              type="number"
              min={1}
              max={604}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              aria-label="Sayfa no"
              className="w-14 px-2 py-2 text-xs font-semibold text-center tabular-nums rounded-xl bg-[#F3F4F6] dark:bg-[#1B241F] text-[#1A1D1B] dark:text-[#ECE7DC]"
            />
          </form>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#5A625D] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* "Son Okunanlar" emerald resume banner (matches Video #1) */}
        <div className="px-4 pb-2.5 shrink-0">
          <div className="text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-1">
            Son Okunanlar
          </div>
          <button
            type="button"
            onClick={() => jump(currentPage)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-[#ECFDF5] dark:bg-emerald-950/50 border border-[#A7F3D0] dark:border-emerald-800/60 hover:bg-[#D1FAE5] dark:hover:bg-emerald-950/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#141C18] text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {currentSurah.number}:{currentPage}
              </span>
              <div className="text-left min-w-0">
                <div className="text-sm font-semibold text-[#111827] dark:text-[#ECFDF5] truncate">
                  {currentSurah.nameTurkish}
                </div>
                <div className="text-[11px] text-[#047857] dark:text-emerald-300/80 tabular-nums">
                  {currentPage}. Sayfa
                </div>
              </div>
            </div>
            <ChevronRight className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </button>
        </div>

        {/* Segmented tabs: Sureler | Cüzler | Ayraçlar */}
        <div className="px-4 pb-2 shrink-0">
          <div className="text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-1.5">
            Sure ve Cüz Listesi
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F3F4F6] dark:bg-[#1B241F]">
            {[
              { id: 'surah' as const, label: 'Sureler' },
              { id: 'juz' as const, label: 'Cüzler' },
              { id: 'bookmarks' as const, label: 'Ayraçlar' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'bg-white dark:bg-[#0E1310] text-[#111827] dark:text-white shadow-xs'
                    : 'text-[#6B7280] dark:text-[#9CA3AF]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable body + Right-edge 1..30 Juz Jump Rail */}
        <div className="flex-1 min-h-0 flex overflow-hidden relative">
          <div ref={listRef} className="flex-1 overflow-y-auto thin-scroll px-3 pb-6">
            {tab === 'surah' && (
              <div className="space-y-1">
                {groupedByJuz.map((grp) => (
                  <div key={grp.juz} id={`drawer-juz-${grp.juz}`} className="pt-1">
                    <div className="px-2 py-1 text-[11px] font-semibold text-[#9CA3AF] tabular-nums sticky top-0 bg-white/95 dark:bg-[#121815]/95 backdrop-blur-xs z-10">
                      {grp.juz}. Cüz
                    </div>
                    <div className="divide-y divide-[#F3F4F6] dark:divide-[#1E2A24]">
                      {grp.surahs.map((s) => (
                        <button
                          key={s.number}
                          type="button"
                          onClick={() => jump(s.startPage)}
                          className="w-full flex items-center justify-between px-2 py-2.5 hover:bg-[#F9FAFB] dark:hover:bg-[#1A241E] rounded-lg transition-colors text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-6 text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                              {s.number}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6] truncate">
                                {s.nameTurkish}
                              </p>
                              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                                {s.ayahCount} Ayet · {s.revelationType === 'Mekke' ? 'Mekki' : 'Medeni'} · s.{s.startPage}
                              </p>
                            </div>
                          </div>
                          <span className="font-quran text-xl text-[#111827] dark:text-[#E5E7EB] shrink-0">
                            {s.nameArabic}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'juz' && (
              <div className="divide-y divide-[#F3F4F6] dark:divide-[#1E2A24]">
                {JUZ_START_PAGES.map((startP, idx) => {
                  const firstSurah =
                    [...SURAHS].reverse().find((s) => s.startPage <= startP) || SURAHS[0];
                  return (
                    <button
                      key={idx}
                      id={`drawer-juz-row-${idx + 1}`}
                      type="button"
                      onClick={() => jump(startP)}
                      className="w-full flex items-center justify-between px-2 py-3 hover:bg-[#F9FAFB] dark:hover:bg-[#1A241E] rounded-lg text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6] tabular-nums">
                          Cüz {idx + 1}
                        </div>
                        <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                          {firstSurah.nameTurkish} · Sayfa {startP}
                        </div>
                      </div>
                      <span className="font-quran text-lg text-[#14533C] dark:text-emerald-300">
                        {firstSurah.nameArabic}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {tab === 'bookmarks' && (
              <div className="py-4 space-y-2">
                {bookmarks.length === 0 ? (
                  <div className="py-12 px-4 text-center space-y-2">
                    <Bookmark className="w-8 h-8 mx-auto text-[#9CA3AF]" />
                    <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      Henüz hiç ayracınız yok. Okuma sayfasındaki ayraç ikonuna dokunarak ekleyebilirsiniz.
                    </p>
                  </div>
                ) : (
                  bookmarks.map((b) => {
                    const sm = getSurahMeta(b.surah);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => jump(b.pageNumber)}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F9FAFB] dark:bg-[#1A241E] hover:bg-[#ECFDF5] dark:hover:bg-emerald-950/40 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6] truncate">
                            {b.label}
                          </div>
                          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                            {sm.nameArabic} · Sayfa {b.pageNumber}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Right-edge vertical 1..30 Juz Jump Rail (exact Tarteel UX!) */}
          {(tab === 'surah' || tab === 'juz') && (
            <div className="w-6 shrink-0 flex flex-col items-center justify-between py-1 pr-0.5 text-[9px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] select-none overflow-y-auto">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => scrollToJuz(n)}
                  className="w-5 h-4 flex items-center justify-center rounded hover:bg-emerald-100 dark:hover:bg-emerald-900/40 hover:text-emerald-700 cursor-pointer tabular-nums leading-none"
                >
                  {n}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
