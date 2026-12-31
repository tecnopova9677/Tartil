import { UiLanguage } from '../types/quran';

export interface UiLabels {
  dir: 'ltr' | 'rtl';
  langName: string;
  nav: {
    mushaf: string;
    tajweed: string;
    hifz: string;
    tafsir: string;
    settings: string;
  };
  headers: {
    tajweedTitle: string;
    hifzTitle: string;
    tafsirTitle: string;
    settingsTitle: string;
    page: string;
    juz: string;
    hizb: string;
  };
  mushaf: {
    mistakes: string;
    hideActive: string;
    hideOff: string;
    offlineBadge: string;
  };
  actions: {
    voiceCorrection: string;
    coachNote: string;
    stopVoice: string;
    similarVerses: string;
    installApp: string;
    recitersOffline: string;
  };
  settings: {
    interfaceLang: string;
    soundAlerts: string;
    hapticAlerts: string;
    modesSection: string;
    viewSection: string;
    translationsSection: string;
    bookmarksSection: string;
    offlineSection: string;
  };
  plan: {
    ottomanTitle: string;
    lessonHam: string;
    lessonHas: string;
    distantReview: string;
    completeLesson: string;
    completedToday: string;
    heatmapTitle: string;
    streak: string;
    avgAccuracy: string;
    recentHistory: string;
    noHistory: string;
    openInCourse: string;
    openInMushaf: string;
  };
}

export const UI_LABELS: Record<UiLanguage, UiLabels> = {
  tr: {
    dir: 'ltr',
    langName: 'Türkçe',
    nav: {
      mushaf: 'Mushaf',
      tajweed: 'Tecvit',
      hifz: 'Ezber',
      tafsir: 'Tefsir',
      settings: 'Ayarlar',
    },
    headers: {
      tajweedTitle: 'Tecvit Düzeltme',
      hifzTitle: 'Hafızlık & Kurs',
      tafsirTitle: 'Tefsir & Meal',
      settingsTitle: 'Ayarlar',
      page: 'Sayfa',
      juz: 'Cüz',
      hizb: 'Hizb',
    },
    mushaf: {
      mistakes: 'Hatalar',
      hideActive: 'Ayetleri gizle: Aktif',
      hideOff: 'Ayetleri gizle: Devre Dışı',
      offlineBadge: 'Çevrimdışı mod',
    },
    actions: {
      voiceCorrection: 'Sesli Düzeltme',
      coachNote: 'Hoca Notu',
      stopVoice: 'Sesi Durdur',
      similarVerses: 'Benzer Ayetler (Müteşabihat)',
      installApp: 'Uygulamayı Kur',
      recitersOffline: 'Hafız & Çevrimdışı Sesler',
    },
    settings: {
      interfaceLang: 'Arayüz Dili',
      soundAlerts: 'Sesli Uyarılar (Doğru/Hata Tonu)',
      hapticAlerts: 'Titreşimli Hata Uyarısı',
      modesSection: 'Kullanım Modları',
      viewSection: 'Kur’an Görünümü',
      translationsSection: 'Mealler ve Tefsir',
      bookmarksSection: 'Ayraçlar',
      offlineSection: 'Çevrimdışı & Hafızlar',
    },
    plan: {
      ottomanTitle: 'Osmanlı Hafızlık Planı',
      lessonHam: 'Bugünkü Ders (Ham)',
      lessonHas: 'Cüz İçi Tekrar (Has)',
      distantReview: 'Uzak Tekrar',
      completeLesson: 'Dersi Tamamlandı İşaretle',
      completedToday: 'Bugün Tamamlandı',
      heatmapTitle: '28 Günlük Aktivite Haritası',
      streak: 'Günlük Seri',
      avgAccuracy: 'Ort. Doğruluk',
      recentHistory: 'Son Kıraat Geçmişi',
      noHistory: 'Henüz kayıtlı kıraat oturumu yok.',
      openInCourse: 'Kursta Aç',
      openInMushaf: 'Mushaf’ta Aç',
    },
  },
  ug: {
    dir: 'rtl',
    langName: 'ئۇيغۇرچە',
    nav: {
      mushaf: 'مۇسھەپ',
      tajweed: 'تەجۋىد',
      hifz: 'يادلاش',
      tafsir: 'تەپسىر',
      settings: 'تەڭشەكلەر',
    },
    headers: {
      tajweedTitle: 'تەجۋىد تۈزىتىش',
      hifzTitle: 'ھىفز ۋە كۇرس',
      tafsirTitle: 'تەپسىر ۋە تەرجىمە',
      settingsTitle: 'تەڭشەكلەر',
      page: 'بەت',
      juz: 'پارە',
      hizb: 'ھىزب',
    },
    mushaf: {
      mistakes: 'خاتالىقلار',
      hideActive: 'ئايەتلەرنى يوشۇرۇش: ئاكتىپ',
      hideOff: 'ئايەتلەرنى يوشۇرۇش: توختىتىلدى',
      offlineBadge: 'تورسىز ھالەت',
    },
    actions: {
      voiceCorrection: 'ئاۋازلىق تۈزىتىش',
      coachNote: 'ئۇستاز نوتى',
      stopVoice: 'ئاۋازنى توختىتىش',
      similarVerses: 'ئۆخشاش ئايەتلەر (مۇتەشابىھات)',
      installApp: 'ئەپنى قاچىلاش',
      recitersOffline: 'قارىيلار ۋە تورسىز ئاۋازلار',
    },
    settings: {
      interfaceLang: 'ئارايۈز تىلى',
      soundAlerts: 'ئاۋازلىق ئەسكەرتىش',
      hapticAlerts: 'تىتىرەش ئاگاھلاندۇرۇشى',
      modesSection: 'ئىشلىتىش ھالىتى',
      viewSection: 'قۇرئان كۆرۈنۈشى',
      translationsSection: 'تەرجىمە ۋە تەپسىر',
      bookmarksSection: 'خەتكۈچلەر',
      offlineSection: 'تورسىز ساقلاش ۋە قارىيلار',
    },
    plan: {
      ottomanTitle: 'ئوسمانىي ھىفز پىلانى',
      lessonHam: 'بۈگۈنكى دەرس (خام)',
      lessonHas: 'پارە ئىچى تەكرار (خاس)',
      distantReview: 'يىراق تەكرار',
      completeLesson: 'دەرسنى تاماملاندى قىلىش',
      completedToday: 'بۈگۈن تاماملاندى',
      heatmapTitle: '28 كۈنلۈك پائالىيەت خەرىتىسى',
      streak: 'كۈنلۈك ئىزچىللىق',
      avgAccuracy: 'ئوتتۇرىچە توغرىلىق',
      recentHistory: 'يېقىنقى قىرائەت تارىخى',
      noHistory: 'ھازىرچە خاتىرىلەنگەن قىرائەت يوق.',
      openInCourse: 'كۇرستا ئېچىش',
      openInMushaf: 'مۇسھەپتە ئېچىش',
    },
  },
  ar: {
    dir: 'rtl',
    langName: 'العربية',
    nav: {
      mushaf: 'المصحف',
      tajweed: 'التجويد',
      hifz: 'الحفظ',
      tafsir: 'التفسير',
      settings: 'الإعدادات',
    },
    headers: {
      tajweedTitle: 'تصحيح التجويد',
      hifzTitle: 'الحفظ والدورة',
      tafsirTitle: 'التفسير والترجمة',
      settingsTitle: 'الإعدادات',
      page: 'صفحة',
      juz: 'جزء',
      hizb: 'حزب',
    },
    mushaf: {
      mistakes: 'الأخطاء',
      hideActive: 'إخفاء الآيات: مفعل',
      hideOff: 'إخفاء الآيات: متوقف',
      offlineBadge: 'وضع بدون إنترنت',
    },
    actions: {
      voiceCorrection: 'تصحيح صوتي',
      coachNote: 'ملاحظة المعلم',
      stopVoice: 'إيقاف الصوت',
      similarVerses: 'آيات متشابهة',
      installApp: 'تثبيت التطبيق',
      recitersOffline: 'القراء والصوت بدون إنترنت',
    },
    settings: {
      interfaceLang: 'لغة الواجهة',
      soundAlerts: 'التنبيهات الصوتية',
      hapticAlerts: 'تنبيه الاهتزاز',
      modesSection: 'أوضاع القراءة',
      viewSection: 'مظهر المصحف',
      translationsSection: 'الترجمات والتفسير',
      bookmarksSection: 'الفواصل',
      offlineSection: 'القراء والتخزين المحلي',
    },
    plan: {
      ottomanTitle: 'خطة الحفظ العثمانية',
      lessonHam: 'درس اليوم (الجديد)',
      lessonHas: 'مراجعة الجزء (القريب)',
      distantReview: 'المراجعة البعيدة',
      completeLesson: 'تحديد كمكتمل',
      completedToday: 'مكتمل اليوم',
      heatmapTitle: 'سجل النشاط (٢٨ يوماً)',
      streak: 'أيام متتالية',
      avgAccuracy: 'متوسط الدقة',
      recentHistory: 'سجل التلاوة الأخير',
      noHistory: 'لا توجد جلسات مسجلة بعد.',
      openInCourse: 'فتح في الدورة',
      openInMushaf: 'فتح في المصحف',
    },
  },
  en: {
    dir: 'ltr',
    langName: 'English',
    nav: {
      mushaf: 'Mushaf',
      tajweed: 'Tajweed',
      hifz: 'Hifz',
      tafsir: 'Tafsir',
      settings: 'Settings',
    },
    headers: {
      tajweedTitle: 'Tajweed Check',
      hifzTitle: 'Hifz Studio',
      tafsirTitle: 'Tafsir & Meaning',
      settingsTitle: 'Settings',
      page: 'Page',
      juz: 'Juz',
      hizb: 'Hizb',
    },
    mushaf: {
      mistakes: 'Mistakes',
      hideActive: 'Hide verses: On',
      hideOff: 'Hide verses: Off',
      offlineBadge: 'Offline mode',
    },
    actions: {
      voiceCorrection: 'Voice Correction',
      coachNote: 'Teacher Note',
      stopVoice: 'Stop Voice',
      similarVerses: 'Similar Verses (Mutashabihat)',
      installApp: 'Install App',
      recitersOffline: 'Reciters & Offline Audio',
    },
    settings: {
      interfaceLang: 'Interface Language',
      soundAlerts: 'Sound Chimes (Right/Wrong)',
      hapticAlerts: 'Haptic Mistake Alert',
      modesSection: 'Modes',
      viewSection: 'Quran Appearance',
      translationsSection: 'Translations & Tafsir',
      bookmarksSection: 'Bookmarks',
      offlineSection: 'Offline & Reciters',
    },
    plan: {
      ottomanTitle: 'Ottoman Hifz Plan',
      lessonHam: "Today's New Lesson",
      lessonHas: 'Same-Juz Review',
      distantReview: 'Distant Review',
      completeLesson: 'Mark Lesson Complete',
      completedToday: 'Completed Today',
      heatmapTitle: '28-Day Activity Heatmap',
      streak: 'Day Streak',
      avgAccuracy: 'Avg Accuracy',
      recentHistory: 'Recent Recitation History',
      noHistory: 'No recorded recitation sessions yet.',
      openInCourse: 'Open in Course',
      openInMushaf: 'Open in Mushaf',
    },
  },
};
