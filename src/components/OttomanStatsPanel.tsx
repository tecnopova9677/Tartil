import React, { useMemo } from 'react';
import {
  BookOpen,
  CalendarCheck,
  Check,
  CheckCircle2,
  Flame,
  GraduationCap,
  RotateCcw,
} from 'lucide-react';
import { OttomanPlanState, RecitationHistoryEntry, UiLanguage } from '../types/quran';
import { getJuzEndPage, JUZ_START_PAGES } from '../data/surahs';
import { UI_LABELS } from '../i18n/uiLabels';

interface OttomanStatsPanelProps {
  ottomanPlan: OttomanPlanState;
  history: RecitationHistoryEntry[];
  language: UiLanguage;
  onUpdateOttomanPlan: (patch: Partial<OttomanPlanState>) => void;
  onCompleteLessonPage: (page: number) => void;
  onOpenInCourse: (page: number) => void;
  onOpenInMushaf: (page: number) => void;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export const OttomanStatsPanel: React.FC<OttomanStatsPanelProps> = ({
  ottomanPlan,
  history,
  language,
  onUpdateOttomanPlan,
  onCompleteLessonPage,
  onOpenInCourse,
  onOpenInMushaf,
}) => {
  const t = UI_LABELS[language];
  const selectedJuz = Math.max(1, Math.min(30, ottomanPlan.currentJuz || 30));
  const startPg = JUZ_START_PAGES[selectedJuz - 1] || 1;
  const endPg = getJuzEndPage(selectedJuz);
  const completedSet = useMemo(() => new Set(ottomanPlan.completedPages), [ottomanPlan.completedPages]);

  // Ottoman reverse page order within a Juz (20 pages -> end back to start or start to end)
  const orderedPages = useMemo(() => {
    const arr: number[] = [];
    for (let p = startPg; p <= endPg; p++) arr.push(p);
    return arr;
  }, [startPg, endPg]);

  const juzCompletedCount = orderedPages.filter((p) => completedSet.has(p)).length;
  const juzPct = Math.round((juzCompletedCount / Math.max(1, orderedPages.length)) * 100);
  const nextLessonPage = orderedPages.find((p) => !completedSet.has(p)) ?? startPg;
  const hasPagesInJuz = orderedPages.filter((p) => completedSet.has(p)).slice(-4);
  const distantPages = ottomanPlan.completedPages
    .filter((p) => p < startPg || p > endPg)
    .slice(-4);

  const todayKey = isoDate(new Date());
  const isTodayLogged = (ottomanPlan.dailyLog[todayKey] || 0) > 0;

  // 28-day activity heatmap
  const heatmapDays = useMemo(() => {
    const days: { key: string; label: string; count: number }[] = [];
    const now = new Date();
    for (let i = 27; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = isoDate(d);
      days.push({
        key: k,
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        count: ottomanPlan.dailyLog[k] || 0,
      });
    }
    return days;
  }, [ottomanPlan.dailyLog]);

  // Streak calculation
  const streakDays = useMemo(() => {
    let s = 0;
    const now = new Date();
    for (let i = 0; i < 60; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      if ((ottomanPlan.dailyLog[isoDate(d)] || 0) > 0) s++;
      else if (i > 0) break;
    }
    return s;
  }, [ottomanPlan.dailyLog]);

  const avgAccuracy = useMemo(() => {
    if (history.length === 0) return null;
    const sum = history.reduce((acc, h) => acc + h.accuracy, 0);
    return Math.round(sum / history.length);
  }, [history]);

  return (
    <div className="space-y-4">
      {/* KPI strip: Streak, Avg Accuracy, Total Memorized */}
      <div className="grid grid-cols-3 gap-2">
        <div className="p-3 rounded-2xl bg-white dark:bg-[#141C18] shadow-xs text-center">
          <div className="inline-flex items-center gap-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>{t.plan.streak}</span>
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-[#111827] dark:text-[#ECE7DC]">
            {streakDays}
          </div>
        </div>
        <div className="p-3 rounded-2xl bg-white dark:bg-[#141C18] shadow-xs text-center">
          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">{t.plan.avgAccuracy}</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {avgAccuracy !== null ? `%${avgAccuracy}` : '—'}
          </div>
        </div>
        <div className="p-3 rounded-2xl bg-white dark:bg-[#141C18] shadow-xs text-center">
          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Sayfa</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-[#111827] dark:text-[#ECE7DC]">
            {ottomanPlan.completedPages.length}
            <span className="text-xs font-normal text-[#9CA3AF]">/604</span>
          </div>
        </div>
      </div>

      {/* Ottoman Hifz Plan (Ham / Has / Uzak Tekrar + Juz Grid) */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#141C18] shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-4.5 h-4.5 text-[#B8934A]" />
            <h4 className="text-xs font-bold text-[#111827] dark:text-[#ECE7DC]">
              {t.plan.ottomanTitle}
            </h4>
          </div>
          <select
            value={selectedJuz}
            onChange={(e) => onUpdateOttomanPlan({ currentJuz: Number(e.target.value) })}
            className="h-8 px-2.5 rounded-lg bg-[#F3F4F6] dark:bg-[#1B241F] text-xs font-semibold text-[#111827] dark:text-[#ECE7DC]"
          >
            {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
              <option key={j} value={j}>
                {t.headers.juz} {j} ({JUZ_START_PAGES[j - 1]}–{getJuzEndPage(j)})
              </option>
            ))}
          </select>
        </div>

        {/* Today's Ham lesson card */}
        <div className="p-3 rounded-xl bg-emerald-50/75 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                {t.plan.lessonHam}
              </div>
              <div className="text-lg font-bold tabular-nums text-[#111827] dark:text-white">
                {t.headers.page} {nextLessonPage}
              </div>
            </div>
            <span className="text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
              {juzCompletedCount}/{orderedPages.length} (%{juzPct})
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenInCourse(nextLessonPage)}
              className="h-9 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{t.plan.openInCourse}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenInMushaf(nextLessonPage)}
              className="h-9 rounded-xl bg-white dark:bg-[#141C18] border border-[#E5E7EB] dark:border-[#2C3A32] text-xs font-medium text-[#111827] dark:text-[#ECE7DC] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{t.plan.openInMushaf}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onCompleteLessonPage(nextLessonPage)}
            className="w-full h-8.5 rounded-lg bg-[#B8934A]/15 text-[#7C5F22] dark:text-[#E6CB86] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {isTodayLogged && completedSet.has(nextLessonPage)
                ? t.plan.completedToday
                : t.plan.completeLesson}
            </span>
          </button>
        </div>

        {/* 20-page Juz Grid */}
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
          {orderedPages.map((pg) => {
            const done = completedSet.has(pg);
            const isNext = pg === nextLessonPage;
            return (
              <button
                key={pg}
                type="button"
                onClick={() => onOpenInCourse(pg)}
                className={`h-9 rounded-lg text-[11px] font-semibold tabular-nums flex items-center justify-center gap-0.5 border cursor-pointer ${
                  done
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : isNext
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-[#F9FAFB] dark:bg-[#1A241E] border-[#E5E7EB] dark:border-[#26332C] text-[#374151] dark:text-[#D1D5DB]'
                }`}
              >
                <span>{pg}</span>
                {done && <Check className="w-2.5 h-2.5 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Has & Distant review chips */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="p-2.5 rounded-xl bg-[#F9FAFB] dark:bg-[#1A241E]">
            <div className="text-[10.5px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-1.5">
              {t.plan.lessonHas}
            </div>
            <div className="flex flex-wrap gap-1">
              {hasPagesInJuz.length === 0 ? (
                <span className="text-[11px] text-[#9CA3AF]">—</span>
              ) : (
                hasPagesInJuz.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onOpenInMushaf(p)}
                    className="px-2 py-0.5 rounded bg-white dark:bg-[#141C18] text-[11px] font-semibold tabular-nums border border-[#E5E7EB] dark:border-[#2C3A32] cursor-pointer"
                  >
                    s.{p}
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#F9FAFB] dark:bg-[#1A241E]">
            <div className="flex items-center gap-1 text-[10.5px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-1.5">
              <RotateCcw className="w-3 h-3" />
              <span>{t.plan.distantReview}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {(distantPages.length > 0 ? distantPages : [1, 562, 604]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onOpenInCourse(p)}
                  className="px-2 py-0.5 rounded bg-white dark:bg-[#141C18] text-[11px] font-semibold tabular-nums border border-[#E5E7EB] dark:border-[#2C3A32] cursor-pointer"
                >
                  s.{p}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 28-Day Tarteel Activity Heatmap */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#141C18] shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-[#111827] dark:text-[#ECE7DC]">
            {t.plan.heatmapTitle}
          </h4>
          <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">28g</span>
        </div>
        <div className="grid grid-cols-14 gap-1">
          {heatmapDays.map((d) => (
            <div
              key={d.key}
              title={`${d.label}: ${d.count}`}
              className={`aspect-square rounded-[4px] ${
                d.count === 0
                  ? 'bg-[#EAECEF] dark:bg-[#1D2822]'
                  : d.count === 1
                  ? 'bg-emerald-500/35'
                  : d.count <= 3
                  ? 'bg-emerald-500/70'
                  : 'bg-emerald-500'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Recent Recitation History */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#141C18] shadow-xs space-y-2">
        <h4 className="text-xs font-bold text-[#111827] dark:text-[#ECE7DC]">
          {t.plan.recentHistory}
        </h4>
        {history.length === 0 ? (
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">{t.plan.noHistory}</p>
        ) : (
          <div className="divide-y divide-[#F3F4F6] dark:divide-[#1F2B24]">
            {history.slice(0, 8).map((h) => (
              <div key={h.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onOpenInMushaf(h.pageNumber)}
                  className="text-left min-w-0 cursor-pointer"
                >
                  <div className="font-semibold text-[#111827] dark:text-[#ECE7DC] truncate">
                    s.{h.pageNumber} · {h.surahLabel}
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                    {new Date(h.timestamp).toLocaleDateString()} · {h.wrongCount}✗
                  </div>
                </button>
                <span
                  className={`font-bold tabular-nums shrink-0 ${
                    h.accuracy >= 85
                      ? 'text-emerald-600'
                      : h.accuracy >= 60
                      ? 'text-amber-600'
                      : 'text-rose-600'
                  }`}
                >
                  %{h.accuracy}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
