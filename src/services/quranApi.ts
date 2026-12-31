import {
  MushafPageData,
  MushafVerse,
  MushafWord,
  QpcMushafLine,
  QpcMushafLineWord,
  TafsirSlug,
  TajweedSegment,
  TranslationEdition,
} from '../types/quran';

const pageMemoryCache = new Map<string, MushafPageData>();
const qpcLayoutMemoryCache = new Map<number, QpcMushafLine[]>();
const tafsirMemoryCache = new Map<string, string>();
const translationMemoryCache = new Map<string, string>();

const TAJWEED_CODE_MAP: Record<string, string> = {
  h: 'ham_wasl',
  s: 'slnt',
  l: 'laam_shamsiyah',
  n: 'madd_normal',
  p: 'madd_permissible',
  m: 'madd_necessary',
  q: 'qalqalah',
  o: 'madd_obligatory',
  c: 'ikhfa_shafawi',
  f: 'ikhfa',
  w: 'idgham_shafawi',
  i: 'iqlab',
  a: 'idgham_ghunnah',
  u: 'idgham_wo_ghunnah',
  d: 'idgham_wo_ghunnah',
  b: 'idgham_wo_ghunnah',
  g: 'ghunnah',
};

/**
 * Parses AlQuran Cloud `quran-tajweed` annotated text like:
 * "تَبَ[n[ـٰ]رَكَ [h:9556[ٱ]لَّذِى"
 * into typed segments with rule class keys.
 */
export function parseTajweedText(raw: string): TajweedSegment[] {
  const segments: TajweedSegment[] = [];
  const regex = /\[([a-z])(?::\d+)?\[([^\]]+)\]/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: raw.slice(lastIndex, match.index), rule: null });
    }
    const code = match[1].toLowerCase();
    segments.push({
      text: match[2],
      rule: TAJWEED_CODE_MAP[code] || null,
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < raw.length) {
    segments.push({ text: raw.slice(lastIndex), rule: null });
  }
  return segments;
}

/**
 * Splits a verse's Tajweed segment array into per-word segment arrays at whitespace boundaries.
 * Allows every single word to display exact color-coded Tajweed rules while staying individually
 * clickable, hideable, and highlightable during live recitation tracking.
 */
export function splitTajweedSegmentsByWord(segments: TajweedSegment[]): TajweedSegment[][] {
  const words: TajweedSegment[][] = [];
  let current: TajweedSegment[] = [];

  for (const seg of segments) {
    const parts = seg.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        if (current.length > 0) {
          words.push(current);
          current = [];
        }
      } else {
        current.push({ text: part, rule: seg.rule });
      }
    }
  }
  if (current.length > 0) {
    words.push(current);
  }
  return words;
}

interface QuranComWordRaw {
  id: number;
  position: number;
  audio_url?: string | null;
  char_type_name: string;
  text_uthmani?: string;
  text_indopak?: string;
  code_v1?: string;
  code_v2?: string;
  location?: string;
  text?: string;
  line_number: number;
}

interface QuranComVerseRaw {
  id: number;
  verse_number: number;
  verse_key: string;
  hizb_number: number;
  page_number: number;
  juz_number: number;
  words: QuranComWordRaw[];
}

interface ZonetecdeLineRaw {
  line: number;
  type: 'surah-header' | 'basmala' | 'text';
  text?: string;
  surah?: string;
  qpcV2?: string;
  qpcV1?: string;
  words?: { location?: string; word?: string; qpcV2?: string; qpcV1?: string }[];
}

async function fetchQpcLayoutForPage(pageNumber: number): Promise<QpcMushafLine[] | undefined> {
  const mem = qpcLayoutMemoryCache.get(pageNumber);
  if (mem) return mem;
  try {
    const res = await fetch(
      `https://raw.githubusercontent.com/zonetecde/mushaf-layout/main/mushaf/page-${pageNumber}.json`
    );
    if (!res.ok) return undefined;
    const json = (await res.json()) as { lines?: ZonetecdeLineRaw[] };
    if (!Array.isArray(json.lines)) return undefined;

    const mapped: QpcMushafLine[] = json.lines.map((ln) => {
      const words: QpcMushafLineWord[] | undefined = ln.words?.map((w) => {
        const loc = w.location || '1:1:1';
        const parts = loc.split(':').map(Number);
        const surah = parts[0] || 1;
        const ayah = parts[1] || 1;
        const position = parts[2] || 1;
        const rawWord = w.word || '';
        const isEnd = /^[٠-٩0-9]+$/.test(rawWord.trim());
        return {
          location: loc,
          word: rawWord,
          qpcV2: w.qpcV2 || '',
          qpcV1: w.qpcV1 || '',
          isEnd,
          surah,
          ayah,
          position,
        };
      });

      return {
        line: ln.line,
        type: ln.type,
        text: ln.text,
        surah: ln.surah ? Number(ln.surah) : undefined,
        qpcV2: ln.qpcV2,
        qpcV1: ln.qpcV1,
        words,
      };
    });

    qpcLayoutMemoryCache.set(pageNumber, mapped);
    return mapped;
  } catch {
    return undefined;
  }
}

export async function fetchMushafPage(pageNumber: number, includeTajweed = false): Promise<MushafPageData> {
  const safePage = Math.max(1, Math.min(604, Math.round(pageNumber)));
  const cacheKey = `${safePage}:${includeTajweed ? 'tj' : 'std'}`;
  const mem = pageMemoryCache.get(cacheKey);
  if (mem) return mem;

  // Check if plain page exists in memory and we just need to attach Tajweed
  const baseMem = pageMemoryCache.get(`${safePage}:std`);

  let versesRaw: QuranComVerseRaw[] = [];
  if (baseMem && includeTajweed) {
    const tjMap = await fetchTajweedMapForPage(safePage);
    const enrichedVerses: MushafVerse[] = baseMem.verses.map((v) => ({
      ...v,
      tajweedSegments: tjMap.get(v.verseKey),
    }));
    const result: MushafPageData = {
      ...baseMem,
      verses: enrichedVerses,
    };
    pageMemoryCache.set(cacheKey, result);
    return result;
  }

  const quranComUrl = `https://api.quran.com/api/v4/verses/by_page/${safePage}?words=true&word_fields=text_uthmani,text_indopak,code_v1,code_v2,line_number,location&per_page=50`;
  const [qcRes, tjMap, qpcLines] = await Promise.all([
    fetch(quranComUrl),
    includeTajweed ? fetchTajweedMapForPage(safePage) : Promise.resolve(new Map<string, TajweedSegment[]>()),
    fetchQpcLayoutForPage(safePage),
  ]);

  if (!qcRes.ok) {
    throw new Error(`Sayfa ${safePage} yüklenemedi (HTTP ${qcRes.status}).`);
  }

  const qcJson = (await qcRes.json()) as { verses: QuranComVerseRaw[] };
  versesRaw = qcJson.verses || [];

  const verses: MushafVerse[] = [];
  const lines = new Map<number, MushafWord[]>();
  const surahsSeen = new Set<number>();
  const surahHeaders: { surah: number; beforeLine: number; hasBismillah: boolean }[] = [];

  for (const v of versesRaw) {
    const [surahStr, ayahStr] = v.verse_key.split(':');
    const surah = Number(surahStr);
    const ayah = Number(ayahStr);
    surahsSeen.add(surah);

    const mappedWords: MushafWord[] = (v.words || []).map((w) => {
      const wordObj: MushafWord = {
        id: w.id,
        position: w.position,
        verseKey: v.verse_key,
        surah,
        ayah,
        textUthmani: w.text_uthmani || w.text || '',
        textIndopak: w.text_indopak || w.text_uthmani || w.text || '',
        codeV1: w.code_v1,
        codeV2: w.code_v2,
        location: w.location || `${surah}:${ayah}:${w.position}`,
        lineNumber: w.line_number || 1,
        charType: w.char_type_name,
        audioUrl: w.audio_url ? `https://audio.qurancdn.com/${w.audio_url}` : undefined,
      };
      const existingLine = lines.get(wordObj.lineNumber) || [];
      existingLine.push(wordObj);
      lines.set(wordObj.lineNumber, existingLine);
      return wordObj;
    });

    if (ayah === 1 && mappedWords.length > 0) {
      surahHeaders.push({
        surah,
        beforeLine: mappedWords[0].lineNumber,
        hasBismillah: surah !== 1 && surah !== 9,
      });
    }

    const textUthmani = mappedWords
      .filter((w) => w.charType === 'word')
      .map((w) => w.textUthmani)
      .join(' ');
    const textIndopak = mappedWords
      .filter((w) => w.charType === 'word')
      .map((w) => w.textIndopak)
      .join(' ');

    verses.push({
      id: v.id,
      verseKey: v.verse_key,
      surah,
      ayah,
      juz: v.juz_number,
      hizb: v.hizb_number,
      pageNumber: v.page_number,
      textUthmani,
      textIndopak,
      tajweedSegments: tjMap.get(v.verse_key),
      words: mappedWords,
    });
  }

  const pageData: MushafPageData = {
    pageNumber: safePage,
    juz: verses[0]?.juz || 1,
    hizb: verses[0]?.hizb || 1,
    surahsOnPage: Array.from(surahsSeen),
    verses,
    lines,
    qpcLines,
    surahHeaders,
  };

  pageMemoryCache.set(cacheKey, pageData);
  if (!includeTajweed) {
    pageMemoryCache.set(`${safePage}:std`, pageData);
  }
  return pageData;
}

async function fetchTajweedMapForPage(pageNumber: number): Promise<Map<string, TajweedSegment[]>> {
  const map = new Map<string, TajweedSegment[]>();
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/page/${pageNumber}/quran-tajweed`);
    if (!res.ok) return map;
    const json = (await res.json()) as {
      data?: { ayahs?: { text: string; numberInSurah: number; surah: { number: number } }[] };
    };
    const ayahs = json.data?.ayahs || [];
    for (const a of ayahs) {
      const key = `${a.surah.number}:${a.numberInSurah}`;
      map.set(key, parseTajweedText(a.text));
    }
  } catch {
    // Graceful fallback: plain Uthmani still displays
  }
  return map;
}

export async function fetchTranslationForVerse(
  edition: TranslationEdition,
  surah: number,
  ayah: number
): Promise<{ text: string; footnotes?: string }> {
  const cacheKey = `${edition}:${surah}:${ayah}`;
  const mem = translationMemoryCache.get(cacheKey);
  if (mem) return { text: mem };

  try {
    const lsKey = `taratil_tr_${cacheKey}`;
    const stored = localStorage.getItem(lsKey);
    if (stored) {
      translationMemoryCache.set(cacheKey, stored);
      return { text: stored };
    }
  } catch {
    // ignore storage errors
  }

  let text = '';
  let footnotes = '';

  const isQuranEnc =
    edition === 'uyghur_saleh' ||
    edition === 'turkish_rwwad' ||
    edition === 'turkish_shaban' ||
    edition === 'turkish_shahin' ||
    edition === 'uzbek_rwwad' ||
    edition === 'uzbek_mansour';

  const isQuranApi = edition.startsWith('uig-') || edition.startsWith('tur-');

  if (edition === 'uyghur_okyanus') {
    try {
      const res = await fetch(`/api/okyanus/aya/${surah}/${ayah}`);
      if (res.ok) {
        const json = (await res.json()) as { text_ug?: string };
        text = json.text_ug || '';
      }
    } catch {
      // fall through to direct GitHub raw CDN
    }
    if (!text) {
      const res = await fetch(
        `https://raw.githubusercontent.com/uyghur-language/uyghur-language.github.io/main/quran/data/surah/${surah}.json`
      );
      if (res.ok) {
        const list = (await res.json()) as { ayah: number; text_ug?: string }[];
        const found = Array.isArray(list) ? list.find((r) => Number(r.ayah) === ayah) : undefined;
        text = found?.text_ug || '';
      }
    }
  } else if (isQuranEnc) {
    try {
      const res = await fetch(`/api/quranenc/aya/${edition}/${surah}/${ayah}`);
      if (res.ok) {
        const json = (await res.json()) as { result?: { translation?: string; footnotes?: string } };
        text = json.result?.translation || '';
        footnotes = json.result?.footnotes || '';
      }
    } catch {
      // fall through
    }
    if (!text && edition === 'uyghur_saleh') {
      const res = await fetch(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/ug.saleh`);
      if (res.ok) {
        const json = (await res.json()) as { data?: { text?: string } };
        text = json.data?.text || '';
      }
    }
    if (!text && edition.startsWith('turkish_')) {
      const res = await fetch(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/tr.diyanet`);
      if (res.ok) {
        const json = (await res.json()) as { data?: { text?: string } };
        text = json.data?.text || '';
      }
    }
  } else if (isQuranApi) {
    try {
      const res = await fetch(`/api/quranapi/aya/${encodeURIComponent(edition)}/${surah}/${ayah}`);
      if (res.ok) {
        const json = (await res.json()) as { text?: string };
        text = json.text || '';
      }
    } catch {
      // direct CDN fallback
    }
    if (!text) {
      const res = await fetch(
        `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/${encodeURIComponent(edition)}/${surah}/${ayah}.json`
      );
      if (res.ok) {
        const json = (await res.json()) as { text?: string };
        text = json.text || '';
      }
    }
  } else {
    const res = await fetch(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/${edition}`);
    if (res.ok) {
      const json = (await res.json()) as { data?: { text?: string } };
      text = json.data?.text || '';
    }
  }

  if (!text) {
    throw new Error('Bu ayetin tercümesi şu an yüklenemedi. İnternet bağlantınızı kontrol edin.');
  }

  translationMemoryCache.set(cacheKey, text);
  try {
    localStorage.setItem(`taratil_tr_${cacheKey}`, text);
  } catch {
    // quota safe
  }
  return { text, footnotes };
}

export async function fetchTafsirForVerse(
  slug: TafsirSlug,
  surah: number,
  ayah: number
): Promise<string> {
  const cacheKey = `${slug}:${surah}:${ayah}`;
  const mem = tafsirMemoryCache.get(cacheKey);
  if (mem) return mem;

  try {
    const lsKey = `taratil_tf_${cacheKey}`;
    const stored = localStorage.getItem(lsKey);
    if (stored) {
      tafsirMemoryCache.set(cacheKey, stored);
      return stored;
    }
  } catch {
    // ignore storage errors
  }

  let text = '';
  try {
    const res = await fetch(`/api/tafsir/${slug}/${surah}/${ayah}`);
    if (res.ok) {
      const json = (await res.json()) as { text?: string };
      text = json.text || '';
    }
  } catch {
    // direct CDN fallback
  }

  if (!text) {
    const directRes = await fetch(
      `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${encodeURIComponent(slug)}/${surah}/${ayah}.json`
    );
    if (directRes.ok) {
      const json = (await directRes.json()) as { text?: string };
      text = json.text || '';
    }
  }

  if (!text && slug === 'ar-tafsir-al-mukhtasar') {
    const fb = await fetch(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/ar.muyassar`);
    if (fb.ok) {
      const json = (await fb.json()) as { data?: { text?: string } };
      text = json.data?.text || '';
    }
  }

  if (!text) {
    throw new Error('Bu ayetin tefsiri şu an yüklenemedi. Lütfen tekrar deneyin.');
  }

  tafsirMemoryCache.set(cacheKey, text);
  try {
    localStorage.setItem(`taratil_tf_${cacheKey}`, text);
  } catch {
    // quota safe
  }
  return text;
}

export async function fetchSurahVersesText(
  surah: number,
  translationEdition: TranslationEdition
): Promise<{ ayah: number; arabic: string; translation: string }[]> {
  const arabicRes = await fetch(`https://api.alquran.cloud/v1/surah/${surah}/quran-uthmani`);
  if (!arabicRes.ok) throw new Error('Sûre metni yüklenemedi.');
  const arabicJson = (await arabicRes.json()) as {
    data?: { ayahs?: { numberInSurah: number; text: string }[] };
  };
  const ayahs = arabicJson.data?.ayahs || [];

  const translationMap = new Map<number, string>();
  const isQuranEnc =
    translationEdition === 'uyghur_saleh' ||
    translationEdition === 'turkish_rwwad' ||
    translationEdition === 'turkish_shaban' ||
    translationEdition === 'turkish_shahin' ||
    translationEdition === 'uzbek_rwwad' ||
    translationEdition === 'uzbek_mansour';

  const isQuranApi = translationEdition.startsWith('uig-') || translationEdition.startsWith('tur-');

  try {
    if (translationEdition === 'uyghur_okyanus') {
      let trRes = await fetch(`/api/okyanus/sura/${surah}`);
      if (!trRes.ok) {
        trRes = await fetch(
          `https://raw.githubusercontent.com/uyghur-language/uyghur-language.github.io/main/quran/data/surah/${surah}.json`
        );
      }
      if (trRes.ok) {
        const trJson = (await trRes.json()) as { ayah: number; text_ug?: string }[];
        for (const item of Array.isArray(trJson) ? trJson : []) {
          if (item.text_ug) translationMap.set(Number(item.ayah), item.text_ug);
        }
      }
    } else if (isQuranEnc) {
      const trRes = await fetch(`/api/quranenc/sura/${translationEdition}/${surah}`);
      if (trRes.ok) {
        const trJson = (await trRes.json()) as {
          result?: { aya: string; translation: string }[];
        };
        for (const item of trJson.result || []) {
          translationMap.set(Number(item.aya), item.translation);
        }
      }
    } else if (isQuranApi) {
      let trRes = await fetch(`/api/quranapi/sura/${encodeURIComponent(translationEdition)}/${surah}`);
      if (!trRes.ok) {
        trRes = await fetch(
          `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/${encodeURIComponent(translationEdition)}/${surah}.json`
        );
      }
      if (trRes.ok) {
        const trJson = (await trRes.json()) as {
          chapter?: { verse: number; text: string }[];
        };
        for (const item of trJson.chapter || []) {
          translationMap.set(Number(item.verse), item.text);
        }
      }
    } else {
      const trRes = await fetch(`https://api.alquran.cloud/v1/surah/${surah}/${translationEdition}`);
      if (trRes.ok) {
        const trJson = (await trRes.json()) as {
          data?: { ayahs?: { numberInSurah: number; text: string }[] };
        };
        for (const a of trJson.data?.ayahs || []) {
          translationMap.set(a.numberInSurah, a.text);
        }
      }
    }
  } catch {
    // fallback empty translation map
  }

  // Fallback for uyghur_saleh if QuranEnc proxy unavailable
  if (translationMap.size === 0 && translationEdition === 'uyghur_saleh') {
    const trRes = await fetch(`https://api.alquran.cloud/v1/surah/${surah}/ug.saleh`);
    if (trRes.ok) {
      const trJson = (await trRes.json()) as {
        data?: { ayahs?: { numberInSurah: number; text: string }[] };
      };
      for (const a of trJson.data?.ayahs || []) {
        translationMap.set(a.numberInSurah, a.text);
      }
    }
  }

  return ayahs.map((a) => ({
    ayah: a.numberInSurah,
    arabic: a.text,
    translation: translationMap.get(a.numberInSurah) || '',
  }));
}

export async function fetchTajweedTipFromServer(params: {
  expectedArabic: string;
  spokenArabic: string;
  score: number;
  strictMode: boolean;
  language: 'tr' | 'ug';
}): Promise<string> {
  const res = await fetch('/api/recitation/tajweed-tip', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new Error('Tecvit önerisi şu an alınamadı.');
  }
  const json = (await res.json()) as { tip?: string };
  return json.tip || '';
}
