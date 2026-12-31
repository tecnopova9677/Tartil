export type MushafStyle = 'madinah' | 'tajweed' | 'irani' | 'indopak' | 'plain';

export type AppTab = 'mushaf' | 'tajweed' | 'hifz' | 'tafsir' | 'plan';

export type HifzSubTab = 'course' | 'exam' | 'mistakes';

export type TafsirSlug =
  | 'uyghur-mokhtasar'
  | 'turkish-mokhtasar'
  | 'turkish-tafsir-as-saadi-turkish'
  | 'tr-tafsir-ibne-kathir'
  | 'ar-tafsir-al-mukhtasar'
  | 'ar-tafsir-muyassar'
  | 'ar-tafsir-as-saadi'
  | 'ar-tafsir-ibn-kathir'
  | 'ar-tafsir-al-jalalayn'
  | 'ar-tafsir-al-tabari'
  | 'ar-tafseer-al-qurtubi'
  | 'ar-tafsir-al-baghawi'
  | 'tafsir-ibn-uthaymeen'
  | 'ar-asbab-al-nuzul-al-wahidi'
  | 'ar-tafsir-al-wasit'
  | 'asseraj-fi-bayan-gharib-alquran'
  | 'tadabbur-wa-amal'
  | 'en-tafsir-al-mukhtasar';

export type TranslationEdition =
  | 'uyghur_saleh'
  | 'uyghur_okyanus'
  | 'uig-shaykhmuhammads'
  | 'uig-muhammadsaleh'
  | 'tr.diyanet'
  | 'tur-diyanetvakfi'
  | 'tur-elmallsadelesti'
  | 'tur-elmalilihamdiya'
  | 'tur-hasanbasricanta'
  | 'tur-fizilalilkuran'
  | 'tur-tefhimulkuran'
  | 'tur-ibnikesir'
  | 'tur-muhammedesed'
  | 'tur-suatyildirim'
  | 'tur-alifikriyavuz'
  | 'tur-celalyldrm'
  | 'tur-ademugur'
  | 'turkish_rwwad'
  | 'turkish_shaban'
  | 'turkish_shahin'
  | 'tr.bulac'
  | 'tr.ates'
  | 'tr.golpinarli'
  | 'tr.ozturk'
  | 'tr.yuksel'
  | 'tur-muhammetabay'
  | 'uzbek_rwwad'
  | 'uzbek_mansour'
  | 'uz.sodik'
  | 'az.mammadaliyev'
  | 'az.musayev'
  | 'tt.nugman';

export interface MushafWord {
  id: number;
  position: number;
  verseKey: string;
  surah: number;
  ayah: number;
  textUthmani: string;
  textIndopak: string;
  codeV1?: string;
  codeV2?: string;
  location?: string;
  lineNumber: number;
  charType: 'word' | 'end' | string;
  audioUrl?: string;
}

export interface TajweedSegment {
  text: string;
  rule: string | null; // e.g., 'ghunnah', 'qalqalah', 'madd_necessary', etc.
}

export interface MushafVerse {
  id: number;
  verseKey: string;
  surah: number;
  ayah: number;
  juz: number;
  hizb: number;
  pageNumber: number;
  textUthmani: string;
  textIndopak: string;
  tajweedSegments?: TajweedSegment[];
  words: MushafWord[];
}

export interface QpcMushafLineWord {
  location: string; // "67:1:1"
  word: string;
  qpcV2: string;
  qpcV1: string;
  isEnd?: boolean;
  surah: number;
  ayah: number;
  position: number;
}

export interface QpcMushafLine {
  line: number;
  type: 'surah-header' | 'basmala' | 'text';
  text?: string;
  surah?: number;
  qpcV2?: string;
  qpcV1?: string;
  words?: QpcMushafLineWord[];
}

export interface MushafPageData {
  pageNumber: number;
  juz: number;
  hizb: number;
  surahsOnPage: number[];
  verses: MushafVerse[];
  lines: Map<number, MushafWord[]>;
  qpcLines?: QpcMushafLine[];
  surahHeaders: { surah: number; beforeLine: number; hasBismillah: boolean }[];
}

export interface SurahMeta {
  number: number;
  nameArabic: string;
  nameTurkish: string;
  nameUyghur: string;
  ayahCount: number;
  revelationType: 'Mekke' | 'Medine';
  startPage: number;
  juz: number;
}

export interface ReciterMeta {
  id: string;
  name: string;
  style: string;
  everyAyahFolder: string;
}

export interface MistakeRecord {
  id: string; // `${verseKey}` or `${verseKey}:${wordPosition}`
  verseKey: string;
  surah: number;
  ayah: number;
  pageNumber: number;
  wordPosition?: number;
  expectedText: string;
  spokenText: string;
  score: number;
  strictMode: boolean;
  source: 'tajweed' | 'course' | 'exam';
  createdAt: number;
  resolved: boolean;
  resolvedAt?: number;
}

export interface BookmarkItem {
  id: string;
  pageNumber: number;
  verseKey?: string;
  surah: number;
  ayah?: number;
  label: string;
  createdAt: number;
}

export interface HifzPlanState {
  dailyPagesGoal: number;
  completedPagesToday: number[];
  memorizedSurahs: number[];
  lastReadPage: number;
  lastUpdatedDate: string;
}

export interface VerseSelectionTarget {
  verseKey: string;
  surah: number;
  ayah: number;
  pageNumber: number;
  wordPosition?: number;
  wordText?: string;
  wordAudioUrl?: string;
  verseText: string;
  allWords: MushafWord[];
}

export type UiLanguage = 'tr' | 'ug' | 'ar' | 'en';

export interface CustomReciter {
  id: string;
  name: string;
  everyAyahBaseUrl: string; // e.g., https://everyayah.com/data/Husary_128kbps
}

export interface RecitationHistoryEntry {
  id: string;
  timestamp: number;
  pageNumber: number;
  surahLabel: string;
  accuracy: number;
  wrongCount: number;
  skippedCount: number;
  extraCount: number;
  source: 'mushaf' | 'tajweed' | 'course' | 'exam';
}

export interface OttomanPlanState {
  currentJuz: number; // 1..30
  completedPages: number[]; // list of completed Mushaf page numbers
  dailyLog: Record<string, number>; // "YYYY-MM-DD" -> practice count
}

export interface AppSettings {
  defaultMushaf: MushafStyle;
  defaultTranslation: TranslationEdition;
  defaultTafsir: TafsirSlug;
  selectedReciterId: string;
  customReciters: CustomReciter[];
  playbackSpeed: number; // 0.5 to 1.75
  tajweedStrictMode: boolean; // false = 50% normal, true = 80% tecvitli
  tajweedColors?: boolean; // default true: multi-color Tajweed letters across Mushaf pages
  autoAdvancePage: boolean;
  hideAyahMarkers: boolean;
  highlightMistakesHistory: boolean;
  soundAlerts: boolean;
  hapticAlerts: boolean;
  darkMode: boolean;
  fontScale: number; // 0.85 to 1.25
  uiLanguage: UiLanguage;
}

export type WordMatchStatus = 'pending' | 'current' | 'correct' | 'close' | 'wrong';

export interface WordMatchResult {
  word: string;
  position: number;
  status: WordMatchStatus;
  similarity: number; // 0..100
  spoken?: string;
  note?: string;
}

