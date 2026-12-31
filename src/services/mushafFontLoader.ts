/**
 * Dynamic King Fahd Complex (QPC/QCF) page-by-page vector font loader.
 * Powers image-free exact 15-line Madinah Mushaf (V2) and color Tajweed Mushaf (V4 COLRv1).
 */

const loadedFamilies = new Map<string, Promise<string>>();

export function getQpcV2FamilyName(pageNumber: number): string {
  return `QPCV2_P${pageNumber}`;
}

export function getQpcTajweedV4FamilyName(pageNumber: number): string {
  return `QPCTJV4_P${pageNumber}`;
}

function loadFontOnce(family: string, url: string): Promise<string> {
  const existing = loadedFamilies.get(family);
  if (existing) return existing;

  const promise = (async () => {
    if (typeof FontFace === 'undefined' || !document.fonts) {
      throw new Error('FontFace API not supported');
    }
    const font = new FontFace(family, `url(${url}) format('woff2')`, {
      display: 'swap',
    });
    const loaded = await font.load();
    document.fonts.add(loaded);
    return family;
  })().catch((err) => {
    loadedFamilies.delete(family);
    throw err;
  });

  loadedFamilies.set(family, promise);
  return promise;
}

export async function loadMadinahV2PageFont(pageNumber: number): Promise<string> {
  const safe = Math.max(1, Math.min(604, Math.round(pageNumber)));
  const family = getQpcV2FamilyName(safe);
  const url = `https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p${safe}.woff2`;
  return loadFontOnce(family, url);
}

export async function loadTajweedV4PageFont(pageNumber: number): Promise<string> {
  const safe = Math.max(1, Math.min(604, Math.round(pageNumber)));
  const family = getQpcTajweedV4FamilyName(safe);
  const url = `https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p${safe}.woff2`;
  return loadFontOnce(family, url);
}

export function prefetchMushafFonts(pageNumber: number, isTajweed: boolean): void {
  const pages = [pageNumber - 1, pageNumber + 1].filter((p) => p >= 1 && p <= 604);
  for (const p of pages) {
    if (isTajweed) {
      loadTajweedV4PageFont(p).catch(() => {});
    } else {
      loadMadinahV2PageFont(p).catch(() => {});
    }
  }
}

/**
 * Checks if browser natively supports COLRv1 color fonts (Chrome 98+, Firefox 107+, Safari 18+).
 */
export function supportsColrV1(): boolean {
  if (typeof CSS === 'undefined' || !CSS.supports) return false;
  try {
    // Modern Chrome/Safari/Firefox render v4 COLRv1 color Tajweed fonts natively
    const ua = navigator.userAgent;
    if (/Firefox\/(\d+)/.test(ua)) return Number(RegExp.$1) >= 107;
    if (/Chrome\/(\d+)/.test(ua)) return Number(RegExp.$1) >= 98;
    if (/Version\/(\d+).*Safari/.test(ua)) return Number(RegExp.$1) >= 18;
    return true;
  } catch {
    return true;
  }
}
