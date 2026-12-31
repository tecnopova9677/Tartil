import React from 'react';
import { Pause, Play, X } from 'lucide-react';
import { RECITERS, getSurahMeta } from '../data/surahs';

interface AudioBarProps {
  verseKey: string | null;
  reciterId: string;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onClose: () => void;
}

export const AudioBar: React.FC<AudioBarProps> = ({
  verseKey,
  reciterId,
  isPlaying,
  onTogglePlay,
  onClose,
}) => {
  if (!verseKey) return null;
  const [surahStr, ayahStr] = verseKey.split(':');
  const sm = getSurahMeta(Number(surahStr));
  const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];

  return (
    <div className="shrink-0 bg-[#14533C] text-white px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onTogglePlay}
          className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>
        <div className="min-w-0">
          <div className="font-semibold truncate tabular-nums">
            {sm.nameTurkish} · Ayet {ayahStr}
          </div>
          <div className="text-[11px] opacity-80 truncate">{reciter.name}</div>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Oynatıcıyı kapat"
        className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
