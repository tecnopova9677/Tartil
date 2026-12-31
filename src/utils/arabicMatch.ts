import { MushafWord, WordMatchResult, WordMatchStatus } from '../types/quran';

// Remove diacritics, Uthmani pause marks, superscript alef marks, and tatweel
export function normalizeArabic(text: string): string {
  return text
    .replace(/\u0648\u0670/g, 'ا') // Uthmani صلوٰة / زكوٰة / حيوٰة -> صلاة / زكاة / حياة
    .replace(/\u0649\u0670/g, 'ا') // Uthmani علىٰ -> علا
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]/g, '')
    .replace(/[ٱأإآءؤئ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064A\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Uthmani script often omits internal long alif (الرحمن, العلمين, ملك, سموت) that ASR emits
function stripMedialAlif(word: string): string {
  if (word.length <= 2) return word;
  return word[0] + word.slice(1).replace(/ا/g, '');
}

// Slightly stricter normalization keeping distinct core letters (used for Tecvitli 80% mode)
export function normalizeArabicStrict(text: string): string {
  return text
    .replace(/\u0648\u0670/g, 'ا')
    .replace(/\u0649\u0670/g, 'ا')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]/g, '')
    .replace(/ٱ/g, 'ا')
    .replace(/[^\u0621-\u064A\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Phonetic skeleton mapping common makhraj confusions (soft credit in normal mode)
function toPhoneticSkeleton(word: string): string {
  return normalizeArabic(word)
    .replace(/ص/g, 'س')
    .replace(/ط/g, 'ت')
    .replace(/ض/g, 'د')
    .replace(/ظ/g, 'ذ')
    .replace(/ق/g, 'ك')
    .replace(/ث/g, 'س')
    .replace(/ذ/g, 'ز');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export function wordSimilarity(expectedRaw: string, spokenRaw: string, strictMode: boolean): number {
  const exp = strictMode ? normalizeArabicStrict(expectedRaw) : normalizeArabic(expectedRaw);
  const spk = strictMode ? normalizeArabicStrict(spokenRaw) : normalizeArabic(spokenRaw);
  if (!exp || !spk) return 0;
  if (exp === spk) return 100;

  // Match Uthmani dagger-alif omissions against standard Arabic speech recognition
  const expNoAlif = stripMedialAlif(normalizeArabic(expectedRaw));
  const spkNoAlif = stripMedialAlif(normalizeArabic(spokenRaw));
  if (!strictMode && expNoAlif && expNoAlif === spkNoAlif) {
    return 98;
  }

  const maxLen = Math.max(exp.length, spk.length);
  const baseSim = Math.round(((maxLen - levenshtein(exp, spk)) / maxLen) * 100);

  if (strictMode) {
    // Allow exact medial-alif orthographic match even in strict mode (e.g. الرحمن vs الرحمان)
    const expStNo = stripMedialAlif(exp);
    const spkStNo = stripMedialAlif(spk);
    if (expStNo && expStNo === spkStNo) return 95;
    // Tecvitli 80% mode penalizes makhraj letter swaps (e.g. ص vs س)
    return Math.max(0, Math.min(100, baseSim));
  }

  // Normal 50% mode gives phonetic + orthographic proximity credit
  let best = baseSim;
  if (expNoAlif && spkNoAlif) {
    const alLen = Math.max(expNoAlif.length, spkNoAlif.length);
    const alSim = Math.round(((alLen - levenshtein(expNoAlif, spkNoAlif)) / alLen) * 100);
    if (alSim > best) best = alSim;
  }
  const expPh = toPhoneticSkeleton(expectedRaw);
  const spkPh = toPhoneticSkeleton(spokenRaw);
  if (expPh && spkPh) {
    const phLen = Math.max(expPh.length, spkPh.length);
    const phSim = Math.round(((phLen - levenshtein(expPh, spkPh)) / phLen) * 100);
    best = Math.max(best, Math.round(phSim * 0.92));
  }
  return Math.max(0, Math.min(100, best));
}

export function detectMakhrajHint(expectedRaw: string, spokenRaw: string): string | undefined {
  const exp = normalizeArabicStrict(expectedRaw);
  const spk = normalizeArabicStrict(spokenRaw);
  if (!exp || !spk || exp === spk) return undefined;

  const checks: { heavy: string; light: string; msg: string }[] = [
    { heavy: 'ص', light: 'س', msg: 'Kalın ص (Sad) harfi س gibi okunmuş olabilir.' },
    { heavy: 'ط', light: 'ت', msg: 'Kalın ط (Tı) harfine dikkat edin.' },
    { heavy: 'ض', light: 'د', msg: 'ض (Dad) harfini mahrecinden okuyun.' },
    { heavy: 'ظ', light: 'ذ', msg: 'Peltek kalın ظ (Zı) harfine dikkat edin.' },
    { heavy: 'ق', light: 'ك', msg: 'ق (Kaf) harfini boğaz kökünden kalın çıkarın.' },
    { heavy: 'ح', light: 'ه', msg: 'ح (Ha) harfini orta boğazdan net okuyun.' },
    { heavy: 'ع', light: 'ا', msg: 'ع (Ayn) harfinin mahrecini belirginleştirin.' },
  ];

  for (const c of checks) {
    if (exp.includes(c.heavy) && !spk.includes(c.heavy) && spk.includes(c.light)) {
      return c.msg;
    }
  }
  return undefined;
}

export function getAccuracyThreshold(strictMode: boolean): number {
  return strictMode ? 80 : 50;
}

/**
 * Aligns a live spoken transcript sequentially against expected words.
 * Supports starting at any word index (so users can tap a word in the middle of a page and begin there!).
 */
export function evaluateRecitationWords(
  expectedWords: MushafWord[],
  transcript: string,
  strictMode: boolean,
  startWordIndex = 0
): {
  results: WordMatchResult[];
  overallScore: number;
  passedCount: number;
  wrongCount: number;
  currentIndex: number;
  allAttempted: boolean;
  versePassed: boolean;
  threshold: number;
} {
  const onlyWords = expectedWords.filter((w) => w.charType === 'word');
  const threshold = getAccuracyThreshold(strictMode);
  const spokenTokens = normalizeArabicStrict(transcript)
    .split(' ')
    .map((t) => t.trim())
    .filter(Boolean);

  let spkCursor = 0;
  let passedCount = 0;
  let wrongCount = 0;
  let totalSim = 0;
  let evaluatedCount = 0;

  const results: WordMatchResult[] = onlyWords.map((w, idx) => {
    if (idx < startWordIndex) {
      return {
        word: w.textUthmani,
        position: w.position,
        status: 'correct' as WordMatchStatus,
        similarity: 100,
      };
    }

    if (spkCursor >= spokenTokens.length) {
      return {
        word: w.textUthmani,
        position: w.position,
        status: 'pending' as WordMatchStatus,
        similarity: 0,
      };
    }

    // Look ahead up to 3 spoken tokens to absorb filler/restarts/joined words
    let bestSim = 0;
    let bestSpkIdx = spkCursor;
    let bestSpoken = spokenTokens[spkCursor];
    const windowEnd = Math.min(spokenTokens.length, spkCursor + 3);

    for (let k = spkCursor; k < windowEnd; k++) {
      const candidate = spokenTokens[k];
      const sim = wordSimilarity(w.textUthmani, candidate, strictMode);
      if (sim > bestSim) {
        bestSim = sim;
        bestSpkIdx = k;
        bestSpoken = candidate;
      }
      // Check merged 2-token spoken word (common in speech recognition for وَهُوَ / بِسْمِ)
      if (k + 1 < spokenTokens.length) {
        const merged = spokenTokens[k] + spokenTokens[k + 1];
        const mSim = wordSimilarity(w.textUthmani, merged, strictMode);
        if (mSim > bestSim) {
          bestSim = mSim;
          bestSpkIdx = k + 1;
          bestSpoken = spokenTokens[k] + ' ' + spokenTokens[k + 1];
        }
      }
    }

    evaluatedCount++;
    totalSim += bestSim;

    let status: WordMatchStatus;
    if (bestSim >= threshold) {
      status = 'correct';
      passedCount++;
      spkCursor = bestSpkIdx + 1;
    } else if (bestSim >= Math.max(30, threshold - 22)) {
      status = 'close';
      wrongCount++;
      spkCursor = bestSpkIdx + 1;
    } else {
      status = 'wrong';
      wrongCount++;
      // Only advance cursor if transcript moved further ahead
      if (bestSpkIdx > spkCursor || spokenTokens.length - spkCursor > 2) {
        spkCursor = bestSpkIdx + 1;
      } else {
        spkCursor++;
      }
    }

    return {
      word: w.textUthmani,
      position: w.position,
      status,
      similarity: bestSim,
      spoken: bestSpoken,
      note: status !== 'correct' ? detectMakhrajHint(w.textUthmani, bestSpoken) : undefined,
    };
  });

  // Mark the first pending word as 'current'
  const firstPendingIdx = results.findIndex((r) => r.status === 'pending');
  if (firstPendingIdx !== -1) {
    results[firstPendingIdx].status = 'current';
  }

  const targetCount = Math.max(1, onlyWords.length - startWordIndex);
  const overallScore = evaluatedCount > 0 ? Math.round(totalSim / evaluatedCount) : 0;
  const allAttempted = firstPendingIdx === -1;
  const versePassed =
    allAttempted &&
    overallScore >= threshold &&
    passedCount / targetCount >= (strictMode ? 0.8 : 0.5);

  return {
    results,
    overallScore,
    passedCount,
    wrongCount,
    currentIndex: firstPendingIdx === -1 ? results.length : firstPendingIdx,
    allAttempted,
    versePassed,
    threshold,
  };
}

export type LiveWordMark = 'correct' | 'close' | 'wrong' | 'current';

const BASMALA_TOKENS = ['بسم', 'الله', 'الرحمن', 'الرحيم'];

/**
 * Resyncing sliding-window live page aligner for continuous Mushaf recitation.
 * - Tolerates Uthmani vs modern Arabic ASR differences
 * - Absorbs leading Basmala when reciting a surah opening
 * - Ignores echoed/repeated already-matched words so the cursor never drifts off
 * - Looks ahead up to 6 words to resync immediately if a word is skipped or misheard
 * - Keeps the trailing interim token highlighted as 'current' instead of premature red
 */
export function alignPageRecitation(params: {
  words: { location: string; word: string; ayah: number; surah: number }[];
  finalTranscript: string;
  interimTranscript: string;
  startIndex: number;
  strictMode: boolean;
}): {
  statusMap: Map<string, LiveWordMark>;
  activeLocation: string | null;
  activeFlatIdx: number;
  completedPage: boolean;
} {
  const { words, finalTranscript, interimTranscript, startIndex, strictMode } = params;
  const statusMap = new Map<string, LiveWordMark>();
  if (words.length === 0) {
    return { statusMap, activeLocation: null, activeFlatIdx: 0, completedPage: false };
  }

  const safeStart = Math.max(0, Math.min(words.length - 1, startIndex));
  const normalize = strictMode ? normalizeArabicStrict : normalizeArabic;
  const finalTokens = normalize(finalTranscript).split(' ').filter(Boolean);
  const interimTokens = normalize(interimTranscript).split(' ').filter(Boolean);
  const allTokens: { text: string; isInterim: boolean }[] = [
    ...finalTokens.map((text) => ({ text, isInterim: false })),
    ...interimTokens.map((text) => ({ text, isInterim: true })),
  ];

  if (allTokens.length === 0) {
    const startLoc = words[safeStart]?.location || null;
    if (startLoc) statusMap.set(startLoc, 'current');
    return { statusMap, activeLocation: startLoc, activeFlatIdx: safeStart, completedPage: false };
  }

  const threshold = strictMode ? 76 : 48;
  const closeThreshold = strictMode ? 55 : 32;
  let tokenStart = 0;

  // Skip optional spoken Basmala if user opens on a surah whose first flat word is not "بسم"
  const firstWordNorm = normalizeArabic(words[safeStart].word);
  if (firstWordNorm !== 'بسم' && words[safeStart].ayah === 1 && allTokens.length >= 2) {
    let matchedBasmala = 0;
    for (let i = 0; i < Math.min(4, allTokens.length); i++) {
      if (wordSimilarity(BASMALA_TOKENS[i], allTokens[i].text, false) >= 62) {
        matchedBasmala++;
      } else {
        break;
      }
    }
    if (matchedBasmala >= 3) {
      tokenStart = matchedBasmala;
    }
  }

  let wordCursor = safeStart;
  let lastMatchedIdx = safeStart;

  for (let s = tokenStart; s < allTokens.length && wordCursor < words.length; s++) {
    const tok = allTokens[s];

    // Check if spoken token is just a repeat/echo of the previous 1–2 matched words
    if (wordCursor > safeStart) {
      const prev1Sim = wordSimilarity(words[wordCursor - 1].word, tok.text, strictMode);
      if (prev1Sim >= 72) {
        continue;
      }
      if (wordCursor - 2 >= safeStart) {
        const prev2Sim = wordSimilarity(words[wordCursor - 2].word, tok.text, strictMode);
        if (prev2Sim >= 82) {
          continue;
        }
      }
    }

    // Look ahead up to 6 words for the best alignment (resyncs cleanly after skipped/misheard word)
    let bestIdx = wordCursor;
    let bestSim = 0;
    let consumeNextToken = false;
    const lookAhead = Math.min(words.length, wordCursor + 6);

    for (let k = wordCursor; k < lookAhead; k++) {
      const sim = wordSimilarity(words[k].word, tok.text, strictMode);
      if (sim > bestSim) {
        bestSim = sim;
        bestIdx = k;
        consumeNextToken = false;
      }
      if (k === wordCursor && s + 1 < allTokens.length) {
        const merged = tok.text + allTokens[s + 1].text;
        const mSim = wordSimilarity(words[k].word, merged, strictMode);
        if (mSim > bestSim + 4) {
          bestSim = mSim;
          bestIdx = k;
          consumeNextToken = true;
        }
      }
    }

    // Prefer immediate match if reasonably strong (avoid accidental jump to a repeated word like الله/من)
    const directSim = wordSimilarity(words[wordCursor].word, tok.text, strictMode);
    if (directSim >= threshold && bestIdx > wordCursor && bestSim - directSim < 18) {
      bestIdx = wordCursor;
      bestSim = directSim;
      consumeNextToken = false;
    }

    if (bestSim >= threshold) {
      // Only jump ahead when either it's adjacent, or the ahead match is strong enough (>= 68%)
      if (bestIdx === wordCursor || bestSim >= 68 || s + 1 < allTokens.length) {
        for (let skipped = wordCursor; skipped < bestIdx; skipped++) {
          if (!statusMap.has(words[skipped].location)) {
            statusMap.set(words[skipped].location, 'wrong');
          }
        }
        statusMap.set(words[bestIdx].location, 'correct');
        lastMatchedIdx = bestIdx;
        wordCursor = bestIdx + 1;
        if (consumeNextToken) s++;
        continue;
      }
    }

    // Trailing interim token: highlight current word warmly without flashing red prematurely
    if (tok.isInterim && s >= allTokens.length - 1) {
      if (bestSim >= closeThreshold) {
        statusMap.set(words[wordCursor].location, 'current');
      } else {
        statusMap.set(words[wordCursor].location, 'current');
      }
      break;
    }

    // Non-interim close word
    if (bestSim >= closeThreshold) {
      statusMap.set(words[wordCursor].location, 'close');
      lastMatchedIdx = wordCursor;
      wordCursor++;
      continue;
    }

    // Otherwise check if the NEXT spoken token matches wordCursor (this token was filler/extra noise)
    if (s + 1 < allTokens.length) {
      const nextDirect = wordSimilarity(words[wordCursor].word, allTokens[s + 1].text, strictMode);
      if (nextDirect >= threshold) {
        // Ignore extra filler token so wordCursor stays perfectly aligned!
        continue;
      }
    }

    // Genuine mismatch on current word
    if (!tok.isInterim) {
      statusMap.set(words[wordCursor].location, 'wrong');
      lastMatchedIdx = wordCursor;
      wordCursor++;
    }
  }

  // Always highlight the next expected word as 'current' so the user sees live position
  let activeLocation: string | null = null;
  if (wordCursor < words.length) {
    activeLocation = words[wordCursor].location;
    if (!statusMap.has(activeLocation)) {
      statusMap.set(activeLocation, 'current');
    }
  } else {
    activeLocation = words[words.length - 1].location;
  }

  const completedPage = wordCursor >= words.length && allTokens.length >= 2;
  return {
    statusMap,
    activeLocation,
    activeFlatIdx: lastMatchedIdx,
    completedPage,
  };
}

