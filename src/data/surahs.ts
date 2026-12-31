import { CustomReciter, ReciterMeta, SurahMeta, TafsirSlug, TranslationEdition } from '../types/quran';

export const JUZ_START_PAGES: number[] = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182,
  201, 222, 242, 262, 282, 302, 322, 342, 362, 382,
  402, 422, 442, 462, 482, 502, 522, 542, 562, 582,
];

export const RECITERS: ReciterMeta[] = [
  { id: 'alafasy', name: 'Mişari Raşid el-Afasi', style: 'Murattal', everyAyahFolder: 'Alafasy_128kbps' },
  { id: 'husary', name: 'Mahmud Halil el-Husari', style: 'Murattal (Ezber için önerilir)', everyAyahFolder: 'Husary_128kbps' },
  { id: 'husary_mujawwad', name: 'Mahmud Halil el-Husari', style: 'Mücevved (Tecvitli)', everyAyahFolder: 'Husary_Mujawwad_64kbps' },
  { id: 'minshawi', name: 'Muhammed Sıddık el-Minşavi', style: 'Murattal', everyAyahFolder: 'Minshawy_Murattal_128kbps' },
  { id: 'minshawi_teacher', name: 'Muhammed Sıddık el-Minşavi', style: 'Muallim (Tekrarlı)', everyAyahFolder: 'Minshawy_Teacher_128kbps' },
  { id: 'minshawi_mujawwad', name: 'Muhammed Sıddık el-Minşavi', style: 'Mücevved', everyAyahFolder: 'Minshawy_Mujawwad_192kbps' },
  { id: 'abdulbasit', name: 'Abdülbasit Abdüssamed', style: 'Murattal', everyAyahFolder: 'Abdul_Basit_Murattal_192kbps' },
  { id: 'abdulbasit_mujawwad', name: 'Abdülbasit Abdüssamed', style: 'Mücevved', everyAyahFolder: 'Abdul_Basit_Mujawwad_128kbps' },
  { id: 'sudais', name: 'Abdurrahman es-Sudeys', style: 'Harem-i Şerif', everyAyahFolder: 'Abdurrahmaan_As-Sudais_192kbps' },
  { id: 'shuraym', name: 'Suud eş-Şureym', style: 'Harem-i Şerif', everyAyahFolder: 'Saood_ash-Shuraym_128kbps' },
  { id: 'shatri', name: 'Ebu Bekir eş-Şatri', style: 'Murattal', everyAyahFolder: 'Abu_Bakr_Ash-Shaatree_128kbps' },
  { id: 'maher', name: 'Mahir el-Muaykili', style: 'Murattal', everyAyahFolder: 'MaherAlMuaiqly128kbps' },
  { id: 'hudhaify', name: 'Ali bin Abdurrahman el-Huzeyfi', style: 'Medine', everyAyahFolder: 'Hudhaify_128kbps' },
  { id: 'ajamy', name: 'Ahmed bin Ali el-Acemi', style: 'Murattal', everyAyahFolder: 'ahmed_ibn_ali_al_ajamy_128kbps' },
  { id: 'ghamadi', name: 'Saad el-Gamidi', style: 'Murattal', everyAyahFolder: 'Ghamadi_40kbps' },
  { id: 'ayyoub', name: 'Muhammed Eyyüb', style: 'Medine', everyAyahFolder: 'Muhammad_Ayyoub_128kbps' },
  { id: 'jibreel', name: 'Muhammed Cibril', style: 'Murattal', everyAyahFolder: 'Muhammad_Jibreel_128kbps' },
  { id: 'hanirifai', name: 'Hani er-Rifai', style: 'Murattal', everyAyahFolder: 'Hani_Rifai_192kbps' },
  { id: 'basfar', name: 'Abdullah Basfar', style: 'Murattal', everyAyahFolder: 'Abdullah_Basfar_192kbps' },
  { id: 'aymanswoaid', name: 'Eymen Rüşdi Süveyd', style: 'Tecvit / Talim', everyAyahFolder: 'Ayman_Sowaid_64kbps' },
  { id: 'parhizgar', name: 'Şehriyar Perhizgar', style: 'Murattal', everyAyahFolder: 'Parhizgar_48kbps' },
  { id: 'ibrahimakhbar', name: 'İbrahim el-Ahdar', style: 'Medine', everyAyahFolder: 'Ibrahim_Akhdar_32kbps' },
];

export const TRANSLATION_OPTIONS: { id: TranslationEdition; label: string; lang: 'ug' | 'tr' | 'uz' | 'az' | 'tt'; dir: 'rtl' | 'ltr'; source: string }[] = [
  // Uyghur
  { id: 'uyghur_saleh', label: 'ئۇيغۇرچە تەرجىمە — مۇھەممەد سالىھ (İzahlı)', lang: 'ug', dir: 'rtl', source: 'QuranEnc' },
  { id: 'uyghur_okyanus', label: 'ئۇيغۇرچە — Okyanus (تازا تېكىست / GitHub)', lang: 'ug', dir: 'rtl', source: 'uyghur-language.github.io' },
  { id: 'uig-shaykhmuhammads', label: 'ئۇيغۇرچە — شەيخ مۇھەممەد سالىھ (Tam)', lang: 'ug', dir: 'rtl', source: 'Open Quran API' },
  { id: 'uig-muhammadsaleh', label: 'ئۇيغۇرچە — مۇھەممەد سالىھ (Klasik)', lang: 'ug', dir: 'rtl', source: 'Open Quran API' },
  // Turkish Core & Classic Meals
  { id: 'tr.diyanet', label: 'Diyanet İşleri Meali (Türkçe)', lang: 'tr', dir: 'ltr', source: 'AlQuran Cloud' },
  { id: 'tur-diyanetvakfi', label: 'Türkiye Diyanet Vakfı Meali', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  { id: 'tur-elmallsadelesti', label: 'Elmalılı Hamdi Yazır (Sadeleştirilmiş)', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  { id: 'tur-elmalilihamdiya', label: 'Elmalılı Hamdi Yazır (Orijinal)', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  { id: 'tur-hasanbasricanta', label: 'Hasan Basri Çantay Meali', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  { id: 'tur-fizilalilkuran', label: 'Fî Zilâlil Kur’ân — Seyyid Kutub', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  { id: 'tur-tefhimulkuran', label: 'Tefhîmül Kur’ân — Mevdûdî', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  { id: 'tur-ibnikesir', label: 'İbn Kesîr (Türkçe Meal)', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  { id: 'tur-muhammedesed', label: 'Muhammed Esed — Kur’ân Mesajı', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  { id: 'tur-suatyildirim', label: 'Prof. Dr. Suat Yıldırım Meali', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  { id: 'tur-alifikriyavuz', label: 'Ali Fikri Yavuz Meali', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  { id: 'tur-celalyldrm', label: 'Celal Yıldırım Meali', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  { id: 'tur-ademugur', label: 'Adem Uğur Meali', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  { id: 'turkish_rwwad', label: 'Rowwad Türkçe Meali', lang: 'tr', dir: 'ltr', source: 'QuranEnc' },
  { id: 'turkish_shahin', label: 'Dr. Ali Özek ve Heyet (Türkçe)', lang: 'tr', dir: 'ltr', source: 'QuranEnc' },
  { id: 'turkish_shaban', label: 'Şaban Piriş Meali (Türkçe)', lang: 'tr', dir: 'ltr', source: 'QuranEnc' },
  { id: 'tr.bulac', label: 'Ali Bulaç Meali (Türkçe)', lang: 'tr', dir: 'ltr', source: 'AlQuran Cloud' },
  { id: 'tr.ates', label: 'Süleyman Ateş Meali (Türkçe)', lang: 'tr', dir: 'ltr', source: 'AlQuran Cloud' },
  { id: 'tr.golpinarli', label: 'Abdulbakî Gölpınarlı Meali', lang: 'tr', dir: 'ltr', source: 'AlQuran Cloud' },
  { id: 'tr.ozturk', label: 'Yaşar Nuri Öztürk Meali', lang: 'tr', dir: 'ltr', source: 'AlQuran Cloud' },
  { id: 'tr.yuksel', label: 'Edip Yüksel Meali', lang: 'tr', dir: 'ltr', source: 'AlQuran Cloud' },
  { id: 'tur-muhammetabay', label: 'Türkçe Okunuş (Latin Transliterasyon)', lang: 'tr', dir: 'ltr', source: 'Open Quran API' },
  // Uzbek / Azerbaijani / Tatar (Turkic)
  { id: 'uzbek_rwwad', label: 'Oʻzbekcha — Rowwad (Özbekçe)', lang: 'uz', dir: 'ltr', source: 'QuranEnc' },
  { id: 'uzbek_mansour', label: 'Oʻzbekcha — Alouddin Mansur (Özbekçe)', lang: 'uz', dir: 'ltr', source: 'QuranEnc' },
  { id: 'uz.sodik', label: 'Ўзбекча — Муҳаммад Содиқ (Özbekçe)', lang: 'uz', dir: 'ltr', source: 'AlQuran Cloud' },
  { id: 'az.mammadaliyev', label: 'Azərbaycanca — Məmmədəliyev & Bünyadov', lang: 'az', dir: 'ltr', source: 'AlQuran Cloud' },
  { id: 'az.musayev', label: 'Azərbaycanca — Alixan Musayev', lang: 'az', dir: 'ltr', source: 'AlQuran Cloud' },
  { id: 'tt.nugman', label: 'Татарча — Якуб ибн Нугман (Tatarca)', lang: 'tt', dir: 'ltr', source: 'AlQuran Cloud' },
];

export const TAFSIR_OPTIONS: { id: TafsirSlug; label: string; lang: 'ug' | 'tr' | 'ar' | 'en'; dir: 'rtl' | 'ltr'; shortLabel: string }[] = [
  // Uyghur
  { id: 'uyghur-mokhtasar', label: 'ئۇيغۇرچە قىسقىچە تەپسىر (المختصر)', lang: 'ug', dir: 'rtl', shortLabel: 'Uygurca Muhtasar' },
  // Turkish
  { id: 'turkish-mokhtasar', label: 'Türkçe Muhtasar Tefsir (Al-Mukhtasar)', lang: 'tr', dir: 'ltr', shortLabel: 'Türkçe Muhtasar' },
  { id: 'turkish-tafsir-as-saadi-turkish', label: "Sa'dî Tefsiri (Türkçe)", lang: 'tr', dir: 'ltr', shortLabel: "Türkçe Sa'dî" },
  { id: 'tr-tafsir-ibne-kathir', label: 'İbn Kesîr Tefsiri (Türkçe)', lang: 'tr', dir: 'ltr', shortLabel: 'Türkçe İbn Kesîr' },
  // Arabic Classics & Modern
  { id: 'ar-tafsir-al-mukhtasar', label: 'التفسير المختصر في تفسير القرآن الكريم', lang: 'ar', dir: 'rtl', shortLabel: 'Arapça Muhtasar' },
  { id: 'ar-tafsir-muyassar', label: 'التفسير الميسر (المجمع)', lang: 'ar', dir: 'rtl', shortLabel: 'Muyassar' },
  { id: 'ar-tafsir-as-saadi', label: 'تفسير السعدي (تيسير الكريم الرحمن)', lang: 'ar', dir: 'rtl', shortLabel: "Arapça Sa'dî" },
  { id: 'ar-tafsir-ibn-kathir', label: 'تفسير ابن كثير (العربية)', lang: 'ar', dir: 'rtl', shortLabel: 'İbn Kesîr (Ar)' },
  { id: 'ar-tafsir-al-jalalayn', label: 'تفسير الجلالين', lang: 'ar', dir: 'rtl', shortLabel: 'Celâleyn' },
  { id: 'ar-tafsir-al-tabari', label: 'تفسير الطبري (جامع البيان)', lang: 'ar', dir: 'rtl', shortLabel: 'Taberî' },
  { id: 'ar-tafseer-al-qurtubi', label: 'تفسير القرطبي (الجامع لأحكام القرآن)', lang: 'ar', dir: 'rtl', shortLabel: 'Kurtubî' },
  { id: 'ar-tafsir-al-baghawi', label: 'تفسير البغوي (معالم التنزيل)', lang: 'ar', dir: 'rtl', shortLabel: 'Begavî' },
  { id: 'tafsir-ibn-uthaymeen', label: 'تفسير ابن عثيمين', lang: 'ar', dir: 'rtl', shortLabel: 'İbn Useymîn' },
  { id: 'ar-asbab-al-nuzul-al-wahidi', label: 'أسباب النزول للواحدي', lang: 'ar', dir: 'rtl', shortLabel: 'Esbâb-ı Nüzûl' },
  { id: 'ar-tafsir-al-wasit', label: 'التفسير الوسيط (طنطاوي)', lang: 'ar', dir: 'rtl', shortLabel: 'Vasît' },
  { id: 'asseraj-fi-bayan-gharib-alquran', label: 'السراج في بيان غريب القرآن', lang: 'ar', dir: 'rtl', shortLabel: 'Garîbül Kur’ân' },
  { id: 'tadabbur-wa-amal', label: 'القرآن تدبر وعمل', lang: 'ar', dir: 'rtl', shortLabel: 'Tedebbür ve Amel' },
  // English
  { id: 'en-tafsir-al-mukhtasar', label: 'English Al-Mukhtasar Tafsir', lang: 'en', dir: 'ltr', shortLabel: 'English Muhtasar' },
];

export const TAJWEED_LEGEND: { cls: string; name: string; desc: string }[] = [
  { cls: 'tj-ghunnah', name: 'Gunne', desc: 'Genizden 2 hareke tutarak okuma (نّ / مّ)' },
  { cls: 'tj-ikhfa', name: 'İhfâ', desc: 'Harfi gizleyerek gunne ile okuma' },
  { cls: 'tj-idgham_ghunnah', name: 'İdgâm-ı Meal Gunne', desc: 'Birleştirerek ve gunneli geçiş' },
  { cls: 'tj-qalqalah', name: 'Kalkale', desc: 'Sakin ق ط ب ج د harflerini titreterek okuma' },
  { cls: 'tj-madd_obligatory', name: 'Medd-i Vâcib / Lâzım', desc: '4–6 hareke uzatma' },
  { cls: 'tj-madd_normal', name: 'Medd-i Tabiî / Câiz', desc: '2–4 hareke doğal uzatma' },
  { cls: 'tj-iqlab', name: 'İklâb', desc: 'Nûn-ı sâkini م sesine çevirerek okuma' },
  { cls: 'tj-ham_wasl', name: 'Okunmayan / Vasl', desc: 'Geçişte düşen hemze-i vasl veya şemsî lâm' },
];

// Compact complete index of all 114 surahs with exact Madinah Mushaf start pages
export const SURAHS: SurahMeta[] = [
  { number: 1, nameArabic: 'الفاتحة', nameTurkish: 'Fâtiha', nameUyghur: 'فاتىھە', ayahCount: 7, revelationType: 'Mekke', startPage: 1, juz: 1 },
  { number: 2, nameArabic: 'البقرة', nameTurkish: 'Bakara', nameUyghur: 'بەقەرە', ayahCount: 286, revelationType: 'Medine', startPage: 2, juz: 1 },
  { number: 3, nameArabic: 'آل عمران', nameTurkish: 'Âl-i İmrân', nameUyghur: 'ئال ئىمران', ayahCount: 200, revelationType: 'Medine', startPage: 50, juz: 3 },
  { number: 4, nameArabic: 'النساء', nameTurkish: 'Nisâ', nameUyghur: 'نىسا', ayahCount: 176, revelationType: 'Medine', startPage: 77, juz: 4 },
  { number: 5, nameArabic: 'المائدة', nameTurkish: 'Mâide', nameUyghur: 'مائىدە', ayahCount: 120, revelationType: 'Medine', startPage: 106, juz: 6 },
  { number: 6, nameArabic: 'الأنعام', nameTurkish: 'Enâm', nameUyghur: 'ئەنئام', ayahCount: 165, revelationType: 'Mekke', startPage: 128, juz: 7 },
  { number: 7, nameArabic: 'الأعراف', nameTurkish: 'Arâf', nameUyghur: 'ئەئراف', ayahCount: 206, revelationType: 'Mekke', startPage: 151, juz: 8 },
  { number: 8, nameArabic: 'الأنفال', nameTurkish: 'Enfâl', nameUyghur: 'ئەنفال', ayahCount: 75, revelationType: 'Medine', startPage: 177, juz: 9 },
  { number: 9, nameArabic: 'التوبة', nameTurkish: 'Tevbe', nameUyghur: 'تەۋبە', ayahCount: 129, revelationType: 'Medine', startPage: 187, juz: 10 },
  { number: 10, nameArabic: 'يونس', nameTurkish: 'Yûnus', nameUyghur: 'يۇنۇس', ayahCount: 109, revelationType: 'Mekke', startPage: 208, juz: 11 },
  { number: 11, nameArabic: 'هود', nameTurkish: 'Hûd', nameUyghur: 'ھۇد', ayahCount: 123, revelationType: 'Mekke', startPage: 221, juz: 11 },
  { number: 12, nameArabic: 'يوسف', nameTurkish: 'Yûsuf', nameUyghur: 'يۇسۇف', ayahCount: 111, revelationType: 'Mekke', startPage: 235, juz: 12 },
  { number: 13, nameArabic: 'الرعد', nameTurkish: 'Rad', nameUyghur: 'رەئد', ayahCount: 43, revelationType: 'Medine', startPage: 249, juz: 13 },
  { number: 14, nameArabic: 'إبراهيم', nameTurkish: 'İbrâhîm', nameUyghur: 'ئىبراھىم', ayahCount: 52, revelationType: 'Mekke', startPage: 255, juz: 13 },
  { number: 15, nameArabic: 'الحجر', nameTurkish: 'Hicr', nameUyghur: 'ھىجر', ayahCount: 99, revelationType: 'Mekke', startPage: 262, juz: 14 },
  { number: 16, nameArabic: 'النحل', nameTurkish: 'Nahl', nameUyghur: 'نەھل', ayahCount: 128, revelationType: 'Mekke', startPage: 267, juz: 14 },
  { number: 17, nameArabic: 'الإسراء', nameTurkish: 'İsrâ', nameUyghur: 'ئىسرا', ayahCount: 111, revelationType: 'Mekke', startPage: 282, juz: 15 },
  { number: 18, nameArabic: 'الكهف', nameTurkish: 'Kehf', nameUyghur: 'كەھف', ayahCount: 110, revelationType: 'Mekke', startPage: 293, juz: 15 },
  { number: 19, nameArabic: 'مريم', nameTurkish: 'Meryem', nameUyghur: 'مەريەم', ayahCount: 98, revelationType: 'Mekke', startPage: 305, juz: 16 },
  { number: 20, nameArabic: 'طه', nameTurkish: 'Tâhâ', nameUyghur: 'تاھا', ayahCount: 135, revelationType: 'Mekke', startPage: 312, juz: 16 },
  { number: 21, nameArabic: 'الأنبياء', nameTurkish: 'Enbiyâ', nameUyghur: 'ئەنبىيا', ayahCount: 112, revelationType: 'Mekke', startPage: 322, juz: 17 },
  { number: 22, nameArabic: 'الحج', nameTurkish: 'Hac', nameUyghur: 'ھەج', ayahCount: 78, revelationType: 'Medine', startPage: 332, juz: 17 },
  { number: 23, nameArabic: 'المؤمنون', nameTurkish: 'Müminûn', nameUyghur: 'مۆئمىنۇن', ayahCount: 118, revelationType: 'Mekke', startPage: 342, juz: 18 },
  { number: 24, nameArabic: 'النور', nameTurkish: 'Nûr', nameUyghur: 'نۇر', ayahCount: 64, revelationType: 'Medine', startPage: 350, juz: 18 },
  { number: 25, nameArabic: 'الفرقان', nameTurkish: 'Furkân', nameUyghur: 'فۇرقان', ayahCount: 77, revelationType: 'Mekke', startPage: 359, juz: 18 },
  { number: 26, nameArabic: 'الشعراء', nameTurkish: 'Şuarâ', nameUyghur: 'شۇئەرا', ayahCount: 227, revelationType: 'Mekke', startPage: 367, juz: 19 },
  { number: 27, nameArabic: 'النمل', nameTurkish: 'Neml', nameUyghur: 'نەمل', ayahCount: 93, revelationType: 'Mekke', startPage: 377, juz: 19 },
  { number: 28, nameArabic: 'القصص', nameTurkish: 'Kasas', nameUyghur: 'قەسەس', ayahCount: 88, revelationType: 'Mekke', startPage: 385, juz: 20 },
  { number: 29, nameArabic: 'العنكبوت', nameTurkish: 'Ankebût', nameUyghur: 'ئەنكەبۇت', ayahCount: 69, revelationType: 'Mekke', startPage: 396, juz: 20 },
  { number: 30, nameArabic: 'الروم', nameTurkish: 'Rûm', nameUyghur: 'رۇم', ayahCount: 60, revelationType: 'Mekke', startPage: 404, juz: 21 },
  { number: 31, nameArabic: 'لقمان', nameTurkish: 'Lokmân', nameUyghur: 'لۇقمان', ayahCount: 34, revelationType: 'Mekke', startPage: 411, juz: 21 },
  { number: 32, nameArabic: 'السجدة', nameTurkish: 'Secde', nameUyghur: 'سەجدە', ayahCount: 30, revelationType: 'Mekke', startPage: 415, juz: 21 },
  { number: 33, nameArabic: 'الأحزاب', nameTurkish: 'Ahzâb', nameUyghur: 'ئەھزاب', ayahCount: 73, revelationType: 'Medine', startPage: 418, juz: 21 },
  { number: 34, nameArabic: 'سبأ', nameTurkish: 'Sebe', nameUyghur: 'سەبەئ', ayahCount: 54, revelationType: 'Mekke', startPage: 428, juz: 22 },
  { number: 35, nameArabic: 'فاطر', nameTurkish: 'Fâtır', nameUyghur: 'فاتىر', ayahCount: 45, revelationType: 'Mekke', startPage: 434, juz: 22 },
  { number: 36, nameArabic: 'يس', nameTurkish: 'Yâsîn', nameUyghur: 'ياسىن', ayahCount: 83, revelationType: 'Mekke', startPage: 440, juz: 22 },
  { number: 37, nameArabic: 'الصافات', nameTurkish: 'Sâffât', nameUyghur: 'ساففات', ayahCount: 182, revelationType: 'Mekke', startPage: 446, juz: 23 },
  { number: 38, nameArabic: 'ص', nameTurkish: 'Sâd', nameUyghur: 'ساد', ayahCount: 88, revelationType: 'Mekke', startPage: 453, juz: 23 },
  { number: 39, nameArabic: 'الزمر', nameTurkish: 'Zümer', nameUyghur: 'زۇمەر', ayahCount: 75, revelationType: 'Mekke', startPage: 458, juz: 23 },
  { number: 40, nameArabic: 'غافر', nameTurkish: 'Mümin (Gâfir)', nameUyghur: 'غافىر', ayahCount: 85, revelationType: 'Mekke', startPage: 467, juz: 24 },
  { number: 41, nameArabic: 'فصلت', nameTurkish: 'Fussilet', nameUyghur: 'فۇسسىلەت', ayahCount: 54, revelationType: 'Mekke', startPage: 477, juz: 24 },
  { number: 42, nameArabic: 'الشورى', nameTurkish: 'Şûrâ', nameUyghur: 'شۇرا', ayahCount: 53, revelationType: 'Mekke', startPage: 483, juz: 25 },
  { number: 43, nameArabic: 'الزخرف', nameTurkish: 'Zuhruf', nameUyghur: 'زۇخرۇف', ayahCount: 89, revelationType: 'Mekke', startPage: 489, juz: 25 },
  { number: 44, nameArabic: 'الدخان', nameTurkish: 'Duhân', nameUyghur: 'دۇخان', ayahCount: 59, revelationType: 'Mekke', startPage: 496, juz: 25 },
  { number: 45, nameArabic: 'الجاثية', nameTurkish: 'Câsiye', nameUyghur: 'جاسىيە', ayahCount: 37, revelationType: 'Mekke', startPage: 499, juz: 25 },
  { number: 46, nameArabic: 'الأحقاف', nameTurkish: 'Ahkâf', nameUyghur: 'ئەھقاف', ayahCount: 35, revelationType: 'Mekke', startPage: 502, juz: 26 },
  { number: 47, nameArabic: 'محمد', nameTurkish: 'Muhammed', nameUyghur: 'مۇھەممەد', ayahCount: 38, revelationType: 'Medine', startPage: 507, juz: 26 },
  { number: 48, nameArabic: 'الفتح', nameTurkish: 'Fetih', nameUyghur: 'فەتھ', ayahCount: 29, revelationType: 'Medine', startPage: 511, juz: 26 },
  { number: 49, nameArabic: 'الحجرات', nameTurkish: 'Hucurât', nameUyghur: 'ھۇجۇرات', ayahCount: 18, revelationType: 'Medine', startPage: 515, juz: 26 },
  { number: 50, nameArabic: 'ق', nameTurkish: 'Kâf', nameUyghur: 'قاف', ayahCount: 45, revelationType: 'Mekke', startPage: 518, juz: 26 },
  { number: 51, nameArabic: 'الذاريات', nameTurkish: 'Zâriyât', nameUyghur: 'زارىيات', ayahCount: 60, revelationType: 'Mekke', startPage: 520, juz: 26 },
  { number: 52, nameArabic: 'الطور', nameTurkish: 'Tûr', nameUyghur: 'تۇر', ayahCount: 49, revelationType: 'Mekke', startPage: 523, juz: 27 },
  { number: 53, nameArabic: 'النجم', nameTurkish: 'Necm', nameUyghur: 'نەجم', ayahCount: 62, revelationType: 'Mekke', startPage: 526, juz: 27 },
  { number: 54, nameArabic: 'القمر', nameTurkish: 'Kamer', nameUyghur: 'قەمەر', ayahCount: 55, revelationType: 'Mekke', startPage: 528, juz: 27 },
  { number: 55, nameArabic: 'الرحمن', nameTurkish: 'Rahmân', nameUyghur: 'رەھمان', ayahCount: 78, revelationType: 'Medine', startPage: 531, juz: 27 },
  { number: 56, nameArabic: 'الواقعة', nameTurkish: 'Vâkıa', nameUyghur: 'ۋاقىئە', ayahCount: 96, revelationType: 'Mekke', startPage: 534, juz: 27 },
  { number: 57, nameArabic: 'الحديد', nameTurkish: 'Hadîd', nameUyghur: 'ھەدىد', ayahCount: 29, revelationType: 'Medine', startPage: 537, juz: 27 },
  { number: 58, nameArabic: 'المجادلة', nameTurkish: 'Mücâdele', nameUyghur: 'مۇجادەلە', ayahCount: 22, revelationType: 'Medine', startPage: 542, juz: 28 },
  { number: 59, nameArabic: 'الحشر', nameTurkish: 'Haşr', nameUyghur: 'ھەشر', ayahCount: 24, revelationType: 'Medine', startPage: 545, juz: 28 },
  { number: 60, nameArabic: 'الممتحنة', nameTurkish: 'Mümtehine', nameUyghur: 'مۇمتەھىنە', ayahCount: 13, revelationType: 'Medine', startPage: 549, juz: 28 },
  { number: 61, nameArabic: 'الصف', nameTurkish: 'Saf', nameUyghur: 'سەف', ayahCount: 14, revelationType: 'Medine', startPage: 551, juz: 28 },
  { number: 62, nameArabic: 'الجمعة', nameTurkish: 'Cuma', nameUyghur: 'جۇمۇئە', ayahCount: 11, revelationType: 'Medine', startPage: 553, juz: 28 },
  { number: 63, nameArabic: 'المنافقون', nameTurkish: 'Münâfikûn', nameUyghur: 'مۇناپىقۇن', ayahCount: 11, revelationType: 'Medine', startPage: 554, juz: 28 },
  { number: 64, nameArabic: 'التغابن', nameTurkish: 'Tegâbün', nameUyghur: 'تەغابۇن', ayahCount: 18, revelationType: 'Medine', startPage: 556, juz: 28 },
  { number: 65, nameArabic: 'الطلاق', nameTurkish: 'Talâk', nameUyghur: 'تەلاق', ayahCount: 12, revelationType: 'Medine', startPage: 558, juz: 28 },
  { number: 66, nameArabic: 'التحريم', nameTurkish: 'Tahrîm', nameUyghur: 'تەھرىم', ayahCount: 12, revelationType: 'Medine', startPage: 560, juz: 28 },
  { number: 67, nameArabic: 'الملك', nameTurkish: 'Mülk', nameUyghur: 'مۈلك', ayahCount: 30, revelationType: 'Mekke', startPage: 562, juz: 29 },
  { number: 68, nameArabic: 'القلم', nameTurkish: 'Kalem', nameUyghur: 'قەلەم', ayahCount: 52, revelationType: 'Mekke', startPage: 564, juz: 29 },
  { number: 69, nameArabic: 'الحاقة', nameTurkish: 'Hâkka', nameUyghur: 'ھاققە', ayahCount: 52, revelationType: 'Mekke', startPage: 566, juz: 29 },
  { number: 70, nameArabic: 'المعارج', nameTurkish: 'Meâric', nameUyghur: 'مەئارىج', ayahCount: 44, revelationType: 'Mekke', startPage: 568, juz: 29 },
  { number: 71, nameArabic: 'نوح', nameTurkish: 'Nûh', nameUyghur: 'نۇھ', ayahCount: 28, revelationType: 'Mekke', startPage: 570, juz: 29 },
  { number: 72, nameArabic: 'الجن', nameTurkish: 'Cin', nameUyghur: 'جىن', ayahCount: 28, revelationType: 'Mekke', startPage: 572, juz: 29 },
  { number: 73, nameArabic: 'المزمل', nameTurkish: 'Müzzemmil', nameUyghur: 'مۇززەممىل', ayahCount: 20, revelationType: 'Mekke', startPage: 574, juz: 29 },
  { number: 74, nameArabic: 'المدثر', nameTurkish: 'Müddessir', nameUyghur: 'مۇددەسسىر', ayahCount: 56, revelationType: 'Mekke', startPage: 575, juz: 29 },
  { number: 75, nameArabic: 'القيامة', nameTurkish: 'Kıyâmet', nameUyghur: 'قىيامەت', ayahCount: 40, revelationType: 'Mekke', startPage: 577, juz: 29 },
  { number: 76, nameArabic: 'الإنسان', nameTurkish: 'İnsân', nameUyghur: 'ئىنسان', ayahCount: 31, revelationType: 'Medine', startPage: 578, juz: 29 },
  { number: 77, nameArabic: 'المرسلات', nameTurkish: 'Mürselât', nameUyghur: 'مۇرسەلات', ayahCount: 50, revelationType: 'Mekke', startPage: 580, juz: 29 },
  { number: 78, nameArabic: 'النبأ', nameTurkish: 'Nebe', nameUyghur: 'نەبەئ', ayahCount: 40, revelationType: 'Mekke', startPage: 582, juz: 30 },
  { number: 79, nameArabic: 'النازعات', nameTurkish: 'Nâziât', nameUyghur: 'نازىئات', ayahCount: 46, revelationType: 'Mekke', startPage: 583, juz: 30 },
  { number: 80, nameArabic: 'عبس', nameTurkish: 'Abese', nameUyghur: 'ئەبەسە', ayahCount: 42, revelationType: 'Mekke', startPage: 585, juz: 30 },
  { number: 81, nameArabic: 'التكوير', nameTurkish: 'Tekvîr', nameUyghur: 'تەكۋىر', ayahCount: 29, revelationType: 'Mekke', startPage: 586, juz: 30 },
  { number: 82, nameArabic: 'الإنفطار', nameTurkish: 'İnfitâr', nameUyghur: 'ئىنفىتار', ayahCount: 19, revelationType: 'Mekke', startPage: 587, juz: 30 },
  { number: 83, nameArabic: 'المطففين', nameTurkish: 'Mutaffifîn', nameUyghur: 'مۇتەففىفىن', ayahCount: 36, revelationType: 'Mekke', startPage: 587, juz: 30 },
  { number: 84, nameArabic: 'الإنشقاق', nameTurkish: 'İnşikâk', nameUyghur: 'ئىنشىقاق', ayahCount: 25, revelationType: 'Mekke', startPage: 589, juz: 30 },
  { number: 85, nameArabic: 'البروج', nameTurkish: 'Burûc', nameUyghur: 'بۇرۇج', ayahCount: 22, revelationType: 'Mekke', startPage: 590, juz: 30 },
  { number: 86, nameArabic: 'الطارق', nameTurkish: 'Târık', nameUyghur: 'تارىق', ayahCount: 17, revelationType: 'Mekke', startPage: 591, juz: 30 },
  { number: 87, nameArabic: 'الأعلى', nameTurkish: 'Alâ', nameUyghur: 'ئەئلا', ayahCount: 19, revelationType: 'Mekke', startPage: 591, juz: 30 },
  { number: 88, nameArabic: 'الغاشية', nameTurkish: 'Gâşiye', nameUyghur: 'غاشىيە', ayahCount: 26, revelationType: 'Mekke', startPage: 592, juz: 30 },
  { number: 89, nameArabic: 'الفجر', nameTurkish: 'Fecr', nameUyghur: 'فەجر', ayahCount: 30, revelationType: 'Mekke', startPage: 593, juz: 30 },
  { number: 90, nameArabic: 'البلد', nameTurkish: 'Beled', nameUyghur: 'بەلەد', ayahCount: 20, revelationType: 'Mekke', startPage: 594, juz: 30 },
  { number: 91, nameArabic: 'الشمس', nameTurkish: 'Şems', nameUyghur: 'شەمس', ayahCount: 15, revelationType: 'Mekke', startPage: 595, juz: 30 },
  { number: 92, nameArabic: 'الليل', nameTurkish: 'Leyl', nameUyghur: 'لەيل', ayahCount: 21, revelationType: 'Mekke', startPage: 595, juz: 30 },
  { number: 93, nameArabic: 'الضحى', nameTurkish: 'Duhâ', nameUyghur: 'دۇھا', ayahCount: 11, revelationType: 'Mekke', startPage: 596, juz: 30 },
  { number: 94, nameArabic: 'الشرح', nameTurkish: 'İnşirâh', nameUyghur: 'شەرھ', ayahCount: 8, revelationType: 'Mekke', startPage: 596, juz: 30 },
  { number: 95, nameArabic: 'التين', nameTurkish: 'Tîn', nameUyghur: 'تىن', ayahCount: 8, revelationType: 'Mekke', startPage: 597, juz: 30 },
  { number: 96, nameArabic: 'العلق', nameTurkish: 'Alak', nameUyghur: 'ئەلەق', ayahCount: 19, revelationType: 'Mekke', startPage: 597, juz: 30 },
  { number: 97, nameArabic: 'القدر', nameTurkish: 'Kadir', nameUyghur: 'قەدر', ayahCount: 5, revelationType: 'Mekke', startPage: 598, juz: 30 },
  { number: 98, nameArabic: 'البينة', nameTurkish: 'Beyyine', nameUyghur: 'بەييىنە', ayahCount: 8, revelationType: 'Medine', startPage: 598, juz: 30 },
  { number: 99, nameArabic: 'الزلزلة', nameTurkish: 'Zilzâl', nameUyghur: 'زەلزەلە', ayahCount: 8, revelationType: 'Medine', startPage: 599, juz: 30 },
  { number: 100, nameArabic: 'العاديات', nameTurkish: 'Âdiyât', nameUyghur: 'ئادىيات', ayahCount: 11, revelationType: 'Mekke', startPage: 599, juz: 30 },
  { number: 101, nameArabic: 'القارعة', nameTurkish: 'Kâria', nameUyghur: 'قارىئە', ayahCount: 11, revelationType: 'Mekke', startPage: 600, juz: 30 },
  { number: 102, nameArabic: 'التكاثر', nameTurkish: 'Tekâsür', nameUyghur: 'تەكاسۇر', ayahCount: 8, revelationType: 'Mekke', startPage: 600, juz: 30 },
  { number: 103, nameArabic: 'العصر', nameTurkish: 'Asr', nameUyghur: 'ئەسر', ayahCount: 3, revelationType: 'Mekke', startPage: 601, juz: 30 },
  { number: 104, nameArabic: 'الهمزة', nameTurkish: 'Hümeze', nameUyghur: 'ھۇمەزە', ayahCount: 9, revelationType: 'Mekke', startPage: 601, juz: 30 },
  { number: 105, nameArabic: 'الفيل', nameTurkish: 'Fîl', nameUyghur: 'فىل', ayahCount: 5, revelationType: 'Mekke', startPage: 601, juz: 30 },
  { number: 106, nameArabic: 'قريش', nameTurkish: 'Kureyş', nameUyghur: 'قۇرەيش', ayahCount: 4, revelationType: 'Mekke', startPage: 602, juz: 30 },
  { number: 107, nameArabic: 'الماعون', nameTurkish: 'Mâûn', nameUyghur: 'مائۇن', ayahCount: 7, revelationType: 'Mekke', startPage: 602, juz: 30 },
  { number: 108, nameArabic: 'الكوثر', nameTurkish: 'Kevser', nameUyghur: 'كەۋسەر', ayahCount: 3, revelationType: 'Mekke', startPage: 602, juz: 30 },
  { number: 109, nameArabic: 'الكافرون', nameTurkish: 'Kâfirûn', nameUyghur: 'كافىرۇن', ayahCount: 6, revelationType: 'Mekke', startPage: 603, juz: 30 },
  { number: 110, nameArabic: 'النصر', nameTurkish: 'Nasr', nameUyghur: 'نەسر', ayahCount: 3, revelationType: 'Medine', startPage: 603, juz: 30 },
  { number: 111, nameArabic: 'المسد', nameTurkish: 'Tebbet', nameUyghur: 'مەسەد', ayahCount: 5, revelationType: 'Mekke', startPage: 603, juz: 30 },
  { number: 112, nameArabic: 'الإخلاص', nameTurkish: 'İhlâs', nameUyghur: 'ئىخلاس', ayahCount: 4, revelationType: 'Mekke', startPage: 604, juz: 30 },
  { number: 113, nameArabic: 'الفلق', nameTurkish: 'Felak', nameUyghur: 'فەلەق', ayahCount: 5, revelationType: 'Mekke', startPage: 604, juz: 30 },
  { number: 114, nameArabic: 'الناس', nameTurkish: 'Nâs', nameUyghur: 'ناس', ayahCount: 6, revelationType: 'Mekke', startPage: 604, juz: 30 },
];

export function getSurahMeta(num: number): SurahMeta {
  return SURAHS.find((s) => s.number === num) || SURAHS[0];
}

export function getJuzForPage(page: number): number {
  let juz = 1;
  for (let i = 0; i < JUZ_START_PAGES.length; i++) {
    if (page >= JUZ_START_PAGES[i]) {
      juz = i + 1;
    } else {
      break;
    }
  }
  return juz;
}

export function getAyahAudioUrl(
  reciterId: string,
  surah: number,
  ayah: number,
  customReciters: CustomReciter[] = []
): string {
  const s = String(surah).padStart(3, '0');
  const a = String(ayah).padStart(3, '0');
  const custom = customReciters.find((c) => c.id === reciterId);
  if (custom && custom.everyAyahBaseUrl) {
    const base = custom.everyAyahBaseUrl.replace(/\/+$/, '');
    return `${base}/${s}${a}.mp3`;
  }
  const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  return `https://everyayah.com/data/${reciter.everyAyahFolder}/${s}${a}.mp3`;
}

export function getJuzEndPage(juzNum: number): number {
  if (juzNum >= 30) return 604;
  return (JUZ_START_PAGES[juzNum] || 605) - 1;
}

export function toArabicDigits(num: number): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => map[Number(d)]);
}
