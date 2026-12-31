import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Loader2,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { CustomReciter } from '../types/quran';
import { getAyahAudioUrl, getSurahMeta, RECITERS } from '../data/surahs';
import { fetchMushafPage } from '../services/quranApi';
import {
  clearOfflineVault,
  deleteReciterAudioOffline,
  downloadVerseBatchOffline,
  formatBytes,
  getOfflineAudioStats,
} from '../utils/offlineDb';

interface ReciterManagerModalProps {
  open: boolean;
  currentPage: number;
  selectedReciterId: string;
  customReciters: CustomReciter[];
  isOnline: boolean;
  onClose: () => void;
  onSelectReciter: (id: string) => void;
  onAddCustomReciter: (r: CustomReciter) => void;
  onRemoveCustomReciter: (id: string) => void;
}

export const ReciterManagerModal: React.FC<ReciterManagerModalProps> = ({
  open,
  currentPage,
  selectedReciterId,
  customReciters,
  isOnline,
  onClose,
  onSelectReciter,
  onAddCustomReciter,
  onRemoveCustomReciter,
}) => {
  const [query, setQuery] = useState('');
  const [stats, setStats] = useState<{
    totalFiles: number;
    totalBytes: number;
    byReciter: Record<string, { count: number; bytes: number }>;
  }>({ totalFiles: 0, totalBytes: 0, byReciter: {} });
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<{
    reciterId: string;
    label: string;
    done: number;
    total: number;
  } | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('https://everyayah.com/data/Husary_64kbps');
  const [formErr, setFormErr] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const refreshStats = async () => {
    const s = await getOfflineAudioStats();
    setStats(s);
  };

  useEffect(() => {
    if (open) {
      refreshStats();
    } else {
      audioRef.current?.pause();
      setPreviewId(null);
      abortRef.current?.abort();
    }
  }, [open]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      abortRef.current?.abort();
    };
  }, []);

  const allReciters = useMemo(() => {
    const base = RECITERS.map((r) => ({
      id: r.id,
      name: r.name,
      style: r.style,
      isCustom: false,
    }));
    const custom = customReciters.map((c) => ({
      id: c.id,
      name: c.name,
      style: 'Özel EveryAyah',
      isCustom: true,
    }));
    const q = query.trim().toLowerCase();
    return [...custom, ...base].filter(
      (r) => !q || r.name.toLowerCase().includes(q) || r.style.toLowerCase().includes(q)
    );
  }, [customReciters, query]);

  if (!open) return null;

  const togglePreview = (reciterId: string) => {
    if (previewId === reciterId) {
      audioRef.current?.pause();
      setPreviewId(null);
      return;
    }
    audioRef.current?.pause();
    const audio = new Audio(getAyahAudioUrl(reciterId, 1, 1, customReciters));
    audioRef.current = audio;
    setPreviewId(reciterId);
    audio.onended = () => setPreviewId(null);
    audio.onerror = () => setPreviewId(null);
    audio.play().catch(() => setPreviewId(null));
  };

  const handleDownloadCurrentPage = async (reciterId: string) => {
    if (!isOnline || downloading) return;
    try {
      const pageData = await fetchMushafPage(currentPage, false);
      const items = pageData.verses.map((v) => ({
        verseKey: v.verseKey,
        url: getAyahAudioUrl(reciterId, v.surah, v.ayah, customReciters),
      }));
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setDownloading({ reciterId, label: `Sayfa ${currentPage}`, done: 0, total: items.length });
      await downloadVerseBatchOffline({
        reciterId,
        items,
        signal: ctrl.signal,
        onProgress: (done, total) => setDownloading({ reciterId, label: `Sayfa ${currentPage}`, done, total }),
      });
      await refreshStats();
    } finally {
      setDownloading(null);
      abortRef.current = null;
    }
  };

  const handleDownloadFirstSurah = async (reciterId: string) => {
    if (!isOnline || downloading) return;
    try {
      const pageData = await fetchMushafPage(currentPage, false);
      const surahNum = pageData.verses[0]?.surah || 1;
      const sm = getSurahMeta(surahNum);
      const items = Array.from({ length: sm.ayahCount }, (_, i) => ({
        verseKey: `${surahNum}:${i + 1}`,
        url: getAyahAudioUrl(reciterId, surahNum, i + 1, customReciters),
      }));
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setDownloading({ reciterId, label: sm.nameTurkish, done: 0, total: items.length });
      await downloadVerseBatchOffline({
        reciterId,
        items,
        signal: ctrl.signal,
        onProgress: (done, total) => setDownloading({ reciterId, label: sm.nameTurkish, done, total }),
      });
      await refreshStats();
    } finally {
      setDownloading(null);
      abortRef.current = null;
    }
  };

  const handleDeleteReciter = async (reciterId: string) => {
    await deleteReciterAudioOffline(reciterId);
    await refreshStats();
  };

  const handleAddCustom = () => {
    const cleanName = newName.trim();
    const cleanUrl = newUrl.trim().replace(/\/+$/, '');
    if (!cleanName) {
      setFormErr('Lütfen hafız adını girin.');
      return;
    }
    if (!cleanUrl.startsWith('https://')) {
      setFormErr('Geçerli bir https:// EveryAyah klasör URL adresi girin.');
      return;
    }
    setFormErr(null);
    onAddCustomReciter({
      id: `custom_${Date.now()}`,
      name: cleanName,
      everyAyahBaseUrl: cleanUrl,
    });
    setNewName('');
    setShowAddForm(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl h-[86dvh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#141C18] shadow-2xl flex flex-col overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-[#D1D5DB] dark:bg-[#374151] mx-auto mt-2.5 shrink-0" />

        <div className="px-4 py-3 border-b border-[#F3F4F6] dark:border-[#1F2B24] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Volume2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#111827] dark:text-[#ECE7DC] truncate">
                Hafızlar &amp; Çevrimdışı Sesler
              </h2>
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                Önbellek: {stats.totalFiles} ayet · {formatBytes(stats.totalBytes)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-8.5 h-8.5 rounded-full flex items-center justify-center text-[#6B7280] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Search + Add Custom + Clear Cache */}
        <div className="px-4 py-2.5 border-b border-[#F3F4F6] dark:border-[#1F2B24] space-y-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Hafız ara (Husari, Minşavi, Afasi...)"
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#F3F4F6] dark:bg-[#1B241F] text-xs text-[#111827] dark:text-[#ECE7DC]"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="h-9 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ekle</span>
            </button>
          </div>

          {showAddForm && (
            <div className="p-3 rounded-xl bg-[#F9FAFB] dark:bg-[#1A241E] border border-[#E5E7EB] dark:border-[#24322B] space-y-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Hafız adı"
                className="w-full h-8.5 px-3 rounded-lg bg-white dark:bg-[#141C18] border border-[#E5E7EB] dark:border-[#2C3A32] text-xs"
              />
              <input
                type="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://everyayah.com/data/Klasor_Adi"
                className="w-full h-8.5 px-3 rounded-lg bg-white dark:bg-[#141C18] border border-[#E5E7EB] dark:border-[#2C3A32] text-xs font-mono"
              />
              {formErr && <p className="text-[11px] text-rose-600">{formErr}</p>}
              <button
                type="button"
                onClick={handleAddCustom}
                className="w-full h-8 rounded-lg bg-[#111827] dark:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
              >
                Özel Hafızı Kaydet
              </button>
            </div>
          )}

          {downloading && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-800 dark:text-emerald-200">
              <span className="flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>
                  {downloading.label}: {downloading.done}/{downloading.total}
                </span>
              </span>
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="text-[11px] font-semibold text-rose-600 cursor-pointer"
              >
                İptal
              </button>
            </div>
          )}
        </div>

        {/* Reciter list */}
        <div className="flex-1 min-h-0 overflow-y-auto thin-scroll px-3 py-2 space-y-1.5">
          {allReciters.map((r) => {
            const active = selectedReciterId === r.id;
            const cached = stats.byReciter[r.id];
            return (
              <div
                key={r.id}
                className={`p-3 rounded-2xl border transition-colors ${
                  active
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 dark:border-emerald-700'
                    : 'border-[#F3F4F6] dark:border-[#1F2B24] bg-[#FAFAFA] dark:bg-[#18211C]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectReciter(r.id)}
                    className="flex-1 text-left min-w-0 cursor-pointer flex items-center gap-2.5"
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                        active
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-[#D1D5DB] dark:border-[#4B5563]'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#111827] dark:text-[#ECE7DC] truncate">
                        {r.name}
                      </div>
                      <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
                        {r.style}
                        {cached ? ` · ${cached.count} ayet (${formatBytes(cached.bytes)})` : ''}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePreview(r.id)}
                      title="Dinle (Fâtiha 1)"
                      className="w-8 h-8 rounded-lg flex items-center justify-center bg-white dark:bg-[#141C18] border border-[#E5E7EB] dark:border-[#2C3A32] text-[#111827] dark:text-[#ECE7DC] cursor-pointer"
                    >
                      {previewId === r.id ? (
                        <Pause className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {r.isCustom && (
                      <button
                        type="button"
                        onClick={() => onRemoveCustomReciter(r.id)}
                        title="Hafızı kaldır"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Offline download actions */}
                <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                  <button
                    type="button"
                    disabled={!isOnline || Boolean(downloading)}
                    onClick={() => void handleDownloadCurrentPage(r.id)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#141C18] border border-[#E5E7EB] dark:border-[#2C3A32] text-[11px] font-medium text-[#374151] dark:text-[#D1D5DB] flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="w-3 h-3 text-emerald-600" />
                    <span>s.{currentPage} İndir</span>
                  </button>
                  <button
                    type="button"
                    disabled={!isOnline || Boolean(downloading)}
                    onClick={() => void handleDownloadFirstSurah(r.id)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#141C18] border border-[#E5E7EB] dark:border-[#2C3A32] text-[11px] font-medium text-[#374151] dark:text-[#D1D5DB] flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="w-3 h-3 text-emerald-600" />
                    <span>Sureyi İndir</span>
                  </button>
                  {cached && cached.count > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteReciter(r.id)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Önbelleği Sil</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {stats.totalFiles > 0 && (
          <div className="px-4 py-2.5 border-t border-[#F3F4F6] dark:border-[#1F2B24] flex items-center justify-between text-xs shrink-0">
            <span className="text-[#6B7280] dark:text-[#9CA3AF]">
              Toplam kayıtlı ses: <strong>{formatBytes(stats.totalBytes)}</strong>
            </span>
            <button
              type="button"
              onClick={async () => {
                await clearOfflineVault();
                await refreshStats();
              }}
              className="text-rose-600 font-semibold cursor-pointer"
            >
              Tümünü Temizle
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
