import { UiLanguage } from '../types/quran';
import { speakArabicOffline, stopOfflineSpeech } from '../utils/audioFeedback';

let activeVoiceAudio: HTMLAudioElement | null = null;

export function stopVoiceCorrection(): void {
  if (activeVoiceAudio) {
    activeVoiceAudio.pause();
    activeVoiceAudio = null;
  }
  stopOfflineSpeech();
}

export async function playSpokenCorrection(params: {
  mode: 'word' | 'summary';
  targetText?: string;
  mistakes?: { expectedText: string; spokenText?: string; status?: 'wrong' | 'skipped' | 'extra' }[];
  language: UiLanguage;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<{ usedOfflineFallback: boolean }> {
  stopVoiceCorrection();
  params.onStart?.();

  try {
    const resp = await fetch('/api/recite/tts-correct', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: params.mode,
        targetText: params.targetText,
        mistakes: params.mistakes,
        language: params.language,
      }),
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }

    const data = (await resp.json()) as { audioBase64?: string; mimeType?: string };
    if (!data.audioBase64) {
      throw new Error('Empty audio payload');
    }

    const src = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
    const audio = new Audio(src);
    activeVoiceAudio = audio;
    audio.onended = () => {
      activeVoiceAudio = null;
      params.onEnd?.();
    };
    audio.onerror = () => {
      activeVoiceAudio = null;
      params.onEnd?.();
    };
    await audio.play();
    return { usedOfflineFallback: false };
  } catch {
    const fallbackText =
      params.mode === 'word'
        ? params.targetText || ''
        : (params.mistakes || [])
            .filter((m) => m.status !== 'extra')
            .map((m) => m.expectedText)
            .slice(0, 6)
            .join(' ... ');

    if (fallbackText) {
      speakArabicOffline(fallbackText, {
        onEnd: () => params.onEnd?.(),
        onError: () => params.onEnd?.(),
      });
    } else {
      params.onEnd?.();
    }
    return { usedOfflineFallback: true };
  }
}

export async function fetchCoachNote(params: {
  mistakes: { ayah: number; expectedText: string; spokenText?: string; status?: string }[];
  language: UiLanguage;
}): Promise<string> {
  const resp = await fetch('/api/recite/coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!resp.ok) {
    throw new Error('Hoca notu alınamadı.');
  }
  const data = (await resp.json()) as { tip?: string };
  return (data.tip || '').trim();
}
