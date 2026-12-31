// Curated index of frequently confused similar verses (Mutashabihat)
// Displayed strictly inside VerseActionSheet / TafsirExplorerView — NEVER at the bottom of pure Mushaf pages.

export interface MutashabihatHint {
  similarRefs: string[]; // e.g. ["67:2", "3:185"]
  noteTr: string;
  noteUg: string;
  noteAr: string;
  noteEn: string;
}

export const MUTASHABIHAT_MAP: Record<string, MutashabihatHint> = {
  '67:1': {
    similarRefs: ['25:1', '43:85'],
    noteTr: '«تَبَارَكَ الَّذِي» başlangıcı Furkân 1 ve Zuhruf 85 ile karıştırılabilir.',
    noteUg: '«تَبَارَكَ الَّذِي» باشلىنىشى فۇرقان 1 ۋە زۇخرۇف 85 بىلەن ئارىلىشىپ قېلىشى مۇمكىن.',
    noteAr: 'بداية «تَبَارَكَ الَّذِي» تتشابه مع الفرقان ١ والزخرف ٨٥.',
    noteEn: 'The opening "Tabaraka alladhi" also appears in Al-Furqan 25:1 and Az-Zukhruf 43:85.',
  },
  '67:2': {
    similarRefs: ['18:7', '11:7'],
    noteTr: '«أَيُّكُمْ أَحْسَنُ عَمَلًا» ifadesi Hûd 7 ve Kehf 7’de de geçer.',
    noteUg: '«أَيُّكُمْ أَحْسَنُ عَمَلًا» ئىپادىسى ھۇد 7 ۋە كەھف 7 دە بار.',
    noteAr: 'عبارة «أَيُّكُمْ أَحْسَنُ عَمَلًا» تتشابه مع هود ٧ والكهف ٧.',
    noteEn: '"Ayyukum ahsanu amalan" is echoed in Hud 11:7 and Al-Kahf 18:7.',
  },
  '67:6': {
    similarRefs: ['2:126', '3:162'],
    noteTr: '«وَبِئْسَ الْمَصِيرُ» sonuna dikkat: Bakara 126 ve Mülk 6.',
    noteUg: '«وَبِئْسَ الْمَصِيرُ» ئاخىرىغا دىققەت قىلىڭ.',
    noteAr: 'انتبه لخاتمة الآية «وَبِئْسَ الْمَصِيرُ».',
    noteEn: 'Watch the verse ending "wa bi’sa al-masir" compared to similar endings.',
  },
  '2:3': {
    similarRefs: ['2:25', '2:43'],
    noteTr: 'Müttakîlerin vasıfları sırasına dikkat: gayba iman, namaz, infak.',
    noteUg: 'تەقۋادارلارنىڭ سۈپەتلىرىنىڭ تەرتىپىگە دىققەت قىلىڭ.',
    noteAr: 'انتبه لترتيب صفات المتقين: الغيب ثم الصلاة ثم الإنفاق.',
    noteEn: 'Keep the order: belief in the unseen, establishing prayer, then spending.',
  },
  '2:142': {
    similarRefs: ['2:144', '2:150'],
    noteTr: '2. Cüz başlangıcı — kıble ayetlerinde «حَيْثُ مَا كُنْتُمْ» tekrarlarına dikkat.',
    noteUg: '2-پارە باشلىنىشى — قىبلە ئايەتلىرىدىكى تەكرار ئىپادىلەرگە دىققەت.',
    noteAr: 'بداية الجزء الثاني — انتبه لتشابه عبارات تحويل القبلة.',
    noteEn: 'Start of Juz 2 — notice recurring qiblah phrases across 2:142–150.',
  },
  '112:3': {
    similarRefs: ['112:4'],
    noteTr: 'İhlâs 3–4’te «يَلِدْ / يُولَدْ» ve «كُفُوًا» harekelerine dikkat.',
    noteUg: 'ئىخلاس 3–4 تە «يَلِدْ / يُولَدْ» ۋە «كُفُوًا» ھەرىكىلىرىگە دىققەت.',
    noteAr: 'انتبه لضبط «يَلِدْ وَلَمْ يُولَدْ» و«كُفُوًا» في الإخلاص.',
    noteEn: 'Watch vowelization on "yalid / yulad" and "kufuwan".',
  },
  '113:3': {
    similarRefs: ['113:4', '113:5'],
    noteTr: 'Felak suresindeki üç «وَمِن شَرِّ» sırasını karıştırmayın: gâsik, neffâsât, hâsid.',
    noteUg: 'فەلەق سۈرىسىدىكى ئۈچ «وَمِن شَرِّ» نىڭ تەرتىپىگە دىققەت قىلىڭ.',
    noteAr: 'انتبه لترتيب الاستعاذات: غاسق ثم النفاثات ثم حاسد.',
    noteEn: 'Notice the sequence: darkness (ghasiq), blowers (naffathat), envier (hasid).',
  },
  '114:2': {
    similarRefs: ['114:1', '114:3'],
    noteTr: 'Nâs 1–3 sırası: «رَبِّ النَّاسِ» → «مَلِكِ النَّاسِ» → «إِلَٰهِ النَّاسِ».',
    noteUg: 'ناس 1–3 تەرتىپى: رَبِّ → مَلِكِ → إِلَٰهِ.',
    noteAr: 'ترتيب الفواتح: رَبِّ النَّاسِ ← مَلِكِ النَّاسِ ← إِلَٰهِ النَّاسِ.',
    noteEn: 'Sequence: Rabb → Malik → Ilah an-nas.',
  },
  '1:6': {
    similarRefs: ['1:7'],
    noteTr: '«الصِّرَاطَ الْمُسْتَقِيمَ» (1:6) ve «صِرَاطَ الَّذِينَ» (1:7) geçişine dikkat.',
    noteUg: '«الصِّرَاطَ الْمُسْتَقِيمَ» دىن «صِرَاطَ الَّذِينَ» غا ئۆتۈشكە دىققەت.',
    noteAr: 'انتبه للانتقال بين «الصِّرَاطَ الْمُسْتَقِيمَ» و«صِرَاطَ الَّذِينَ».',
    noteEn: 'Notice the transition from "as-sirata al-mustaqim" to "sirata alladhina".',
  },
  '109:2': {
    similarRefs: ['109:3', '109:4', '109:5'],
    noteTr: 'Kâfirûn 2–5’te şimdiki/gelecek zaman «أَعْبُدُ» ve geçmiş «عَبَدْتُمْ» farkına dikkat.',
    noteUg: 'كافىرۇن 2–5 تە «أَعْبُدُ» بىلەن «عَبَدْتُمْ» پەرقىگە دىققەت.',
    noteAr: 'انتبه للفرق بين «لَا أَعْبُدُ» و«مَا عَبَدْتُمْ» في سورة الكافرون.',
    noteEn: 'Watch the alternating tense between "a’budu / abidun" and "abadtum".',
  },
};

export function getMutashabihatNote(hint: MutashabihatHint, lang: 'tr' | 'ug' | 'ar' | 'en'): string {
  if (lang === 'ug') return hint.noteUg;
  if (lang === 'ar') return hint.noteAr;
  if (lang === 'en') return hint.noteEn;
  return hint.noteTr;
}
