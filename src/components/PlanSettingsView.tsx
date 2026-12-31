import React, { useState } from 'react';
import {
  Bell,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Download,
  EyeOff,
  Globe,
  Mic,
  Smartphone,
  Sun,
  Trash2,
  Volume2,
  WifiOff,
} from 'lucide-react';
import {
  AppSettings,
  BookmarkItem,
  HifzPlanState,
  MushafStyle,
  OttomanPlanState,
  RecitationHistoryEntry,
  TafsirSlug,
  TranslationEdition,
  UiLanguage,
} from '../types/quran';
import {
  RECITERS,
  TAFSIR_OPTIONS,
  TRANSLATION_OPTIONS,
} from '../data/surahs';
import { UI_LABELS } from '../i18n/uiLabels';
import { OttomanStatsPanel } from './OttomanStatsPanel';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PlanSettingsViewProps {
  settings: AppSettings;
  plan: HifzPlanState;
  ottomanPlan: OttomanPlanState;
  history: RecitationHistoryEntry[];
  bookmarks: BookmarkItem[];
  currentPage: number;
  wakeLocked: boolean;
  idleReleased: boolean;
  isOnline: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onTogglePageCompletedToday: (page: number) => void;
  onUpdateDailyGoal: (goal: number) => void;
  onUpdateOttomanPlan: (patch: Partial<OttomanPlanState>) => void;
  onCompleteLessonPage: (page: number) => void;
  onOpenInCourse: (page: number) => void;
  onOpenBookmark: (page: number) => void;
  onDeleteBookmark: (id: string) => void;
  onOpenReciterManager: () => void;
}

const MUSHAF_CHOICES: { id: MushafStyle; title: string; subtitle: string }[] = [
  { id: 'madinah', title: 'Medine Mushafı (QPC V2)', subtitle: 'Resimsiz, birebir 15 satır' },
  { id: 'tajweed', title: 'Renkli Tecvitli (V4)', subtitle: 'Her harfte gerçek tecvit rengi' },
  { id: 'irani', title: 'İrani Mushaf', subtitle: 'PakTypeNaskhBasicWide & çift çerçeve' },
  { id: 'indopak', title: 'İndo-Pak Mushaf', subtitle: 'Geniş okunaklı Nesih hat' },
  { id: 'plain', title: 'Uyarlanabilir Mod', subtitle: 'Sade akıcı Kur’an metni' },
];

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75];

const LANG_CHOICES: { id: UiLanguage; label: string }[] = [
  { id: 'tr', label: 'Türkçe' },
  { id: 'ug', label: 'ئۇيغۇرچە' },
  { id: 'ar', label: 'العربية' },
  { id: 'en', label: 'English' },
];

export const PlanSettingsView: React.FC<PlanSettingsViewProps> = ({
  settings,
  plan,
  ottomanPlan,
  history,
  bookmarks,
  currentPage,
  wakeLocked,
  idleReleased,
  isOnline,
  onUpdateSettings,
  onTogglePageCompletedToday,
  onUpdateDailyGoal,
  onUpdateOttomanPlan,
  onCompleteLessonPage,
  onOpenInCourse,
  onOpenBookmark,
  onDeleteBookmark,
  onOpenReciterManager,
}) => {
  const [sectionTab, setSectionTab] = useState<'settings' | 'plan'>('settings');
  const [showIosTip, setShowIosTip] = useState(false);
  const pwa = usePWAInstall();
  const labels = UI_LABELS[settings.uiLanguage];

  const isTodayDone = plan.completedPagesToday.includes(currentPage);
  const progressPct = Math.min(
    100,
    Math.round((plan.completedPagesToday.length / Math.max(1, plan.dailyPagesGoal)) * 100)
  );

  return (
    <div className="flex-1 w-full h-full overflow-y-auto thin-scroll bg-[#F2F2F7] dark:bg-[#0D1310] px-3.5 sm:px-6 py-3">
      <div className="max-w-2xl mx-auto space-y-4 pb-12">
        {/* Clean segmented switcher: Ayarlar | Plan & İstatistik */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#E5E7EB]/80 dark:bg-[#1A241E]">
          <button
            type="button"
            onClick={() => setSectionTab('settings')}
            className={`py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              sectionTab === 'settings'
                ? 'bg-white dark:bg-[#0D1310] text-[#111827] dark:text-[#ECE7DC] shadow-xs'
                : 'text-[#6B7280] dark:text-[#9CA3AF]'
            }`}
          >
            {labels.headers.settingsTitle}
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('plan')}
            className={`py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              sectionTab === 'plan'
                ? 'bg-white dark:bg-[#0D1310] text-[#111827] dark:text-[#ECE7DC] shadow-xs'
                : 'text-[#6B7280] dark:text-[#9CA3AF]'
            }`}
          >
            {labels.plan.ottomanTitle}
          </button>
        </div>

        {!isOnline && (
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>{labels.mushaf.offlineBadge} — İndirilen sesler ve önbellekteki sayfalar kullanılabilir.</span>
          </div>
        )}

        {sectionTab === 'plan' ? (
          <div className="space-y-4">
            {/* Daily Hifz Goal Card */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#141C18] shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <div className="text-sm font-semibold text-[#111827] dark:text-[#ECE7DC] tabular-nums">
                    Bugün {plan.completedPagesToday.length} / {plan.dailyPagesGoal} sayfa (%{progressPct})
                  </div>
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Günlük hedefinize göre ilerlemeniz
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onTogglePageCompletedToday(currentPage)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isTodayDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#10B981] text-white hover:bg-[#059669]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isTodayDone ? `s.${currentPage} Tamam` : `s.${currentPage}'i İşaretle`}</span>
                </button>
              </div>
              <div className="w-full h-2 rounded-full bg-[#F3F4F6] dark:bg-[#1F2B24] overflow-hidden">
                <div
                  className="h-full bg-[#10B981] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex items-center gap-1.5 text-xs flex-wrap">
                <span className="text-[#6B7280] dark:text-[#9CA3AF] mr-1">Hedef:</span>
                {[1, 2, 4, 5, 10, 20].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onUpdateDailyGoal(g)}
                    className={`px-2.5 py-1 rounded-full tabular-nums cursor-pointer ${
                      plan.dailyPagesGoal === g
                        ? 'bg-[#111827] text-white dark:bg-emerald-500 dark:text-[#0D1310] font-semibold'
                        : 'bg-[#F3F4F6] dark:bg-[#1E2A24] text-[#374151] dark:text-[#D1D5DB]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <OttomanStatsPanel
              ottomanPlan={ottomanPlan}
              history={history}
              language={settings.uiLanguage}
              onUpdateOttomanPlan={onUpdateOttomanPlan}
              onCompleteLessonPage={onCompleteLessonPage}
              onOpenInCourse={onOpenInCourse}
              onOpenInMushaf={onOpenBookmark}
            />
          </div>
        ) : (
          <div className="space-y-5">
            {/* Interface Language + PWA Install */}
            <section>
              <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] px-1 mb-2">
                {labels.settings.interfaceLang}
              </h3>
              <div className="rounded-2xl bg-white dark:bg-[#141C18] shadow-xs divide-y divide-[#F3F4F6] dark:divide-[#1F2B24] overflow-hidden">
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center gap-2.5 text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                    <Globe className="w-4.5 h-4.5 text-[#10B981]" />
                    <span>{labels.settings.interfaceLang}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {LANG_CHOICES.map((lc) => (
                      <button
                        key={lc.id}
                        type="button"
                        onClick={() => onUpdateSettings({ uiLanguage: lc.id })}
                        className={`py-2 px-1 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          settings.uiLanguage === lc.id
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-[#F9FAFB] dark:bg-[#1B241F] border-[#E5E7EB] dark:border-[#26332C] text-[#374151] dark:text-[#D1D5DB]'
                        }`}
                      >
                        {lc.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PWA Install Button */}
                {!pwa.isInstalled && (pwa.isInstallable || pwa.isIOS) && (
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Download className="w-4.5 h-4.5 text-[#10B981] shrink-0" />
                      <div>
                        <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                          {labels.actions.installApp}
                        </div>
                        <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                          Ana ekrana ekleyerek çevrimdışı açın
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (pwa.isInstallable) void pwa.install();
                        else setShowIosTip((v) => !v);
                      }}
                      className="px-3.5 py-2 rounded-full bg-emerald-600 text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      Kur
                    </button>
                  </div>
                )}

                {showIosTip && (
                  <div className="px-4 py-3 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs text-emerald-900 dark:text-emerald-200">
                    iPhone/iPad için Safari’de <strong>Paylaş → Ana Ekrana Ekle</strong> seçeneğini kullanın.
                  </div>
                )}
              </div>
            </section>

            {/* Offline & Reciters Manager */}
            <section>
              <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] px-1 mb-2">
                {labels.settings.offlineSection}
              </h3>
              <button
                type="button"
                onClick={onOpenReciterManager}
                className="w-full p-4 rounded-2xl bg-white dark:bg-[#141C18] shadow-xs flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#FAFAFA] dark:hover:bg-[#18211C]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Volume2 className="w-5 h-5 text-[#10B981] shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                      {labels.actions.recitersOffline}
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      22 hafız, özel URL ekleme, sayfa/sure çevrimdışı indirme
                    </div>
                  </div>
                </div>
                <Download className="w-4 h-4 text-[#9CA3AF] shrink-0" />
              </button>
            </section>

            {/* Kullanım Modları */}
            <section>
              <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] px-1 mb-2">
                {labels.settings.modesSection}
              </h3>
              <div className="rounded-2xl bg-white dark:bg-[#141C18] shadow-xs divide-y divide-[#F3F4F6] dark:divide-[#1F2B24] overflow-hidden">
                <label className="p-4 flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-3 min-w-0">
                    <Mic className="w-5 h-5 text-[#10B981] shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                        Kıraat · Tecvitli Sıkı Kontrol (%80)
                      </div>
                      <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        Kapalıyken %50 doğrulukla geçer; açıkken %80 şartı arar.
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.tajweedStrictMode}
                    onChange={(e) => onUpdateSettings({ tajweedStrictMode: e.target.checked })}
                    className="w-5 h-5 accent-[#10B981] shrink-0 cursor-pointer"
                  />
                </label>

                <label className="p-4 flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-3 min-w-0">
                    <Bell className="w-5 h-5 text-[#B8934A] shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                        {labels.settings.soundAlerts}
                      </div>
                      <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        Başlangıç, hata ve sayfa tamamlama ses sinyalleri
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.soundAlerts}
                    onChange={(e) => onUpdateSettings({ soundAlerts: e.target.checked })}
                    className="w-5 h-5 accent-[#10B981] shrink-0 cursor-pointer"
                  />
                </label>

                <label className="p-4 flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-3 min-w-0">
                    <Smartphone className="w-5 h-5 text-[#111827] dark:text-[#E5E7EB] shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                        {labels.settings.hapticAlerts}
                      </div>
                      <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        Destekleyen telefonlarda hata anında hafif titreşim
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.hapticAlerts}
                    onChange={(e) => onUpdateSettings({ hapticAlerts: e.target.checked })}
                    className="w-5 h-5 accent-[#10B981] shrink-0 cursor-pointer"
                  />
                </label>

                {/* Dinleme: Kârî & Hız */}
                <div className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <Volume2 className="w-5 h-5 text-[#111827] dark:text-[#E5E7EB] shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">Dinleme</div>
                      <select
                        value={settings.selectedReciterId}
                        onChange={(e) => onUpdateSettings({ selectedReciterId: e.target.value })}
                        className="mt-1.5 w-full px-3 py-2 text-xs rounded-xl bg-[#F3F4F6] dark:bg-[#1B241F] text-[#111827] dark:text-[#ECE7DC]"
                      >
                        {settings.customReciters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} (Özel)
                          </option>
                        ))}
                        {RECITERS.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} ({r.style})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mb-1.5">Dinleme Hızı</div>
                    <div className="grid grid-cols-6 gap-1 p-1 rounded-xl bg-[#F3F4F6] dark:bg-[#1B241F]">
                      {SPEEDS.map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => onUpdateSettings({ playbackSpeed: spd })}
                          className={`py-1.5 text-[11px] font-semibold rounded-lg tabular-nums cursor-pointer transition-colors ${
                            settings.playbackSpeed === spd
                              ? 'bg-white dark:bg-[#0D1310] text-[#111827] dark:text-emerald-300 shadow-xs'
                              : 'text-[#6B7280] dark:text-[#9CA3AF]'
                          }`}
                        >
                          {spd}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Kur'an Görünümü */}
            <section>
              <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] px-1 mb-2">
                {labels.settings.viewSection}
              </h3>
              <div className="rounded-2xl bg-white dark:bg-[#141C18] shadow-xs divide-y divide-[#F3F4F6] dark:divide-[#1F2B24] overflow-hidden">
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <BookOpen className="w-5 h-5 text-[#111827] dark:text-[#E5E7EB]" />
                    <div>
                      <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                        Mushaf Düzeni (Varsayılan)
                      </div>
                      <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        Değiştirmediğiniz sürece her zaman bu Mushaf açılır.
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {MUSHAF_CHOICES.map((c) => {
                      const active = settings.defaultMushaf === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onUpdateSettings({ defaultMushaf: c.id })}
                          className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-left cursor-pointer border transition-colors ${
                            active
                              ? 'border-[#10B981] bg-[#ECFDF5] dark:bg-emerald-950/40 dark:border-emerald-600'
                              : 'border-[#F3F4F6] dark:border-[#223028] bg-[#FAFAFA] dark:bg-[#18211C]'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-semibold text-[#111827] dark:text-[#ECE7DC]">
                              {c.title}
                            </div>
                            <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                              {c.subtitle}
                            </div>
                          </div>
                          <span
                            className={`w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              active ? 'border-[#10B981]' : 'border-[#D1D5DB] dark:border-[#4B5563]'
                            }`}
                          >
                            {active && <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="p-4 flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 h-5 rounded-full shrink-0 bg-gradient-to-tr from-[#168A45] via-[#0284C7] to-[#DC2626] ring-1 ring-black/10" />
                    <div>
                      <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                        Tecvit renkleri (Renkli harfler)
                      </div>
                      <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        Gunne, ihfâ, kalkale ve med harflerini farklı renklerde gösterir.
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.tajweedColors ?? true}
                    onChange={(e) => onUpdateSettings({ tajweedColors: e.target.checked })}
                    className="w-5 h-5 accent-[#10B981] shrink-0 cursor-pointer"
                  />
                </label>

                <label className="p-4 flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-3 min-w-0">
                    <EyeOff className="w-5 h-5 text-[#111827] dark:text-[#E5E7EB] shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                        Ayet duraklarını gizle
                      </div>
                      <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        Ayetleri gizle modunda ayet numaralarını da saklar.
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.hideAyahMarkers}
                    onChange={(e) => onUpdateSettings({ hideAyahMarkers: e.target.checked })}
                    className="w-5 h-5 accent-[#10B981] shrink-0"
                  />
                </label>

                <label className="p-4 flex items-center justify-between gap-3 cursor-pointer">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                      Hata geçmişini vurgula
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      Sık yanlış okuduğunuz kelimeleri Mushaf sayfasında işaretler.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.highlightMistakesHistory}
                    onChange={(e) => onUpdateSettings({ highlightMistakesHistory: e.target.checked })}
                    className="w-5 h-5 accent-[#10B981] shrink-0"
                  />
                </label>

                <label className="p-4 flex items-center justify-between gap-3 cursor-pointer">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                      Otomatik sonraki sayfaya geç
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      Kıraat veya ezber sırasında sayfa bitince sonraki sayfaya geçer.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.autoAdvancePage}
                    onChange={(e) => onUpdateSettings({ autoAdvancePage: e.target.checked })}
                    className="w-5 h-5 accent-[#10B981] shrink-0"
                  />
                </label>

                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#111827] dark:text-[#ECE7DC]">Mushaf Yazı Boyutu</span>
                    <span className="tabular-nums text-xs font-semibold text-[#10B981]">
                      %{Math.round(settings.fontScale * 100)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.85}
                    max={1.2}
                    step={0.05}
                    value={settings.fontScale}
                    onChange={(e) => onUpdateSettings({ fontScale: Number(e.target.value) })}
                    className="w-full accent-[#10B981]"
                  />
                </div>
              </div>
            </section>

            {/* Mealler ve Tefsir */}
            <section>
              <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] px-1 mb-2">
                {labels.settings.translationsSection}
              </h3>
              <div className="rounded-2xl bg-white dark:bg-[#141C18] shadow-xs divide-y divide-[#F3F4F6] dark:divide-[#1F2B24] overflow-hidden">
                <div className="p-4 space-y-1.5">
                  <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                    Varsayılan Tercüme / Meal
                  </div>
                  <select
                    value={settings.defaultTranslation}
                    onChange={(e) =>
                      onUpdateSettings({ defaultTranslation: e.target.value as TranslationEdition })
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[#F3F4F6] dark:bg-[#1B241F] text-[#111827] dark:text-[#ECE7DC]"
                  >
                    {TRANSLATION_OPTIONS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-4 space-y-1.5">
                  <div className="text-sm font-medium text-[#111827] dark:text-[#ECE7DC]">
                    Varsayılan Tefsir
                  </div>
                  <select
                    value={settings.defaultTafsir}
                    onChange={(e) => onUpdateSettings({ defaultTafsir: e.target.value as TafsirSlug })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[#F3F4F6] dark:bg-[#1B241F] text-[#111827] dark:text-[#ECE7DC]"
                  >
                    {TAFSIR_OPTIONS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-4 flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  <Sun className="w-4 h-4 text-[#B8934A] shrink-0" />
                  <span>
                    Ekran açık tutma (10 dk hareketsizlikte normal kapanır):{' '}
                    <strong className="text-[#111827] dark:text-[#ECE7DC]">
                      {wakeLocked ? 'Açık' : idleReleased ? 'Beklemede' : 'Otomatik'}
                    </strong>
                  </span>
                </div>
              </div>
            </section>

            {/* Ayraçlar */}
            <section>
              <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] px-1 mb-2">
                {labels.settings.bookmarksSection} ({bookmarks.length})
              </h3>
              <div className="rounded-2xl bg-white dark:bg-[#141C18] shadow-xs p-4 space-y-2">
                {bookmarks.length === 0 ? (
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Henüz ayraç eklenmedi. Mushaf üst barındaki ayraç simgesiyle kaydedebilirsiniz.
                  </p>
                ) : (
                  bookmarks.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F9FAFB] dark:bg-[#1A241E]"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenBookmark(b.pageNumber)}
                        className="flex-1 text-left cursor-pointer min-w-0 flex items-center gap-2.5"
                      >
                        <Bookmark className="w-4 h-4 text-[#10B981] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#111827] dark:text-[#ECE7DC] truncate">
                            {b.label}
                          </div>
                          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                            Sayfa {b.pageNumber}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBookmark(b.id)}
                        aria-label="Ayracı sil"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
