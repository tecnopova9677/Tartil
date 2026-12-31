import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionResultItem {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionResultItem;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export interface UseRecitationMicReturn {
  isListening: boolean;
  audioLevel: number; // 0..100 smoothed RMS level
  isSpeaking: boolean;
  transcript: string;
  interimTranscript: string;
  fullTranscript: string;
  error: string | null;
  isSpeechApiSupported: boolean;
  isTranscribingServer: boolean;
  start: () => Promise<void>;
  stop: () => void;
  resetTranscript: () => void;
  appendManualTranscript: (text: string) => void;
  transcribeLastClipWithServer: (expectedArabic?: string) => Promise<string | null>;
}

/**
 * Dual-engine Arabic recitation microphone hook:
 * 1) Live Web Speech API (ar-SA, continuous + interimResults + safe auto-restart)
 * 2) Calibrated Web Audio AnalyserNode (ultra-responsive gain curve, zero false "speak closer" alerts)
 * 3) Optional MediaRecorder -> server /api/recitation/transcribe fallback (Gemini 3.5 Transcribe)
 */
export function useRecitationMic(): UseRecitationMicReturn {
  const [isListening, setIsListening] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [finalTranscript, setFinalTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isTranscribingServer, setIsTranscribingServer] = useState(false);

  const activeRef = useRef(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const lastMimeRef = useRef<string>('audio/webm');
  const smoothedLevelRef = useRef(0);
  const sessionBaseTranscriptRef = useRef('');
  const sessionFinalRef = useRef('');
  const lastInterimRef = useRef('');

  const getSpeechCtor = (): (new () => SpeechRecognitionLike) | null => {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return w.SpeechRecognition || w.webkitSpeechRecognition || null;
  };

  const isSpeechApiSupported = Boolean(getSpeechCtor());

  const cleanupAudio = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    smoothedLevelRef.current = 0;
    setAudioLevel(0);
    setIsSpeaking(false);
  }, []);

  const stop = useCallback(() => {
    activeRef.current = false;
    setIsListening(false);
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    cleanupAudio();
  }, [cleanupAudio]);

  const startAudioMeter = useCallback(async (stream: MediaStream) => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    audioCtxRef.current = ctx;

    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.55;
    source.connect(analyser);

    const buffer = new Uint8Array(analyser.fftSize);

    const tick = () => {
      if (!activeRef.current) return;
      analyser.getByteTimeDomainData(buffer);

      // Compute RMS amplitude around 128 center
      let sumSq = 0;
      for (let i = 0; i < buffer.length; i++) {
        const norm = (buffer[i] - 128) / 128;
        sumSq += norm * norm;
      }
      const rms = Math.sqrt(sumSq / buffer.length);

      // High-sensitivity logarithmic perceptual scaling so normal speech hits 35-85 cleanly
      const scaled = Math.min(100, Math.round(Math.pow(rms * 6.8, 0.72) * 100));
      smoothedLevelRef.current = Math.round(smoothedLevelRef.current * 0.45 + scaled * 0.55);
      setAudioLevel(smoothedLevelRef.current);
      // Very gentle threshold so quiet clear speech is always detected as speaking
      setIsSpeaking(smoothedLevelRef.current >= 7);

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startRecognitionLoop = useCallback(() => {
    const SpeechCtor = getSpeechCtor();
    if (!SpeechCtor || !activeRef.current) return;

    const rec = new SpeechCtor();
    rec.lang = 'ar-SA';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;

    rec.onresult = (ev) => {
      if (!activeRef.current) return;
      let rebuiltFinal = '';
      let rebuiltInterim = '';
      for (let i = 0; i < ev.results.length; i++) {
        const result = ev.results[i];
        const text = (result[0]?.transcript || '').trim();
        if (!text) continue;
        if (result.isFinal) {
          rebuiltFinal += (rebuiltFinal ? ' ' : '') + text;
        } else {
          rebuiltInterim += (rebuiltInterim ? ' ' : '') + text;
        }
      }
      sessionFinalRef.current = rebuiltFinal;
      lastInterimRef.current = rebuiltInterim;
      const combinedFinal = [sessionBaseTranscriptRef.current, rebuiltFinal]
        .filter(Boolean)
        .join(' ')
        .trim();
      setFinalTranscript(combinedFinal);
      setInterimTranscript(rebuiltInterim);
    };

    rec.onerror = (ev) => {
      // Transient browser speech errors should auto-recover without alarming the user
      if (ev.error === 'no-speech' || ev.error === 'aborted') {
        return;
      }
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setError('Mikrofon izni verilmedi. Tarayıcı ayarlarından mikrofonu açıp tekrar deneyin.');
        stop();
      } else if (ev.error === 'network') {
        setError('Canlı ses tanıma ağına ulaşılamadı. Kaydı durdurup "Sesle Kontrol Et" ile doğrulayabilirsiniz.');
      } else if (ev.error === 'audio-capture') {
        setError('Mikrofon bulunamadı veya başka bir uygulama tarafından kullanılıyor.');
      }
    };

    rec.onend = () => {
      if (!activeRef.current) return;
      // Preserve everything confirmed in this session (plus trailing interim) before restarting
      const committed = [
        sessionBaseTranscriptRef.current,
        sessionFinalRef.current,
        lastInterimRef.current,
      ]
        .filter(Boolean)
        .join(' ')
        .trim();
      sessionBaseTranscriptRef.current = committed;
      sessionFinalRef.current = '';
      lastInterimRef.current = '';
      setFinalTranscript(committed);
      setInterimTranscript('');
      // Seamless auto-restart so continuous recitation never silently dies
      restartTimerRef.current = window.setTimeout(() => {
        if (activeRef.current) {
          startRecognitionLoop();
        }
      }, 120);
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      // Retry shortly if already transitioning
      restartTimerRef.current = window.setTimeout(() => {
        if (activeRef.current) {
          try {
            rec.start();
          } catch {
            // ignore
          }
        }
      }, 300);
    }
  }, [stop]);

  const start = useCallback(async () => {
    setError(null);
    stop();
    activeRef.current = true;
    recordedChunksRef.current = [];

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Bu tarayıcı mikrofon erişimini desteklemiyor.');
      activeRef.current = false;
      return;
    }

    try {
      // Disable aggressive noise suppression/autoGainCutoff issues that mute Quranic recitation tails
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });

      if (!activeRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      mediaStreamRef.current = stream;
      setIsListening(true);

      await startAudioMeter(stream);

      // Keep a parallel MediaRecorder buffer so users can trigger server-side transcription if needed
      if (typeof MediaRecorder !== 'undefined') {
        try {
          const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
          const supported = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t));
          const recorder = supported ? new MediaRecorder(stream, { mimeType: supported }) : new MediaRecorder(stream);
          lastMimeRef.current = recorder.mimeType || 'audio/webm';
          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) {
              recordedChunksRef.current.push(ev.data);
              // Keep rolling buffer reasonable (~60s)
              if (recordedChunksRef.current.length > 60) {
                recordedChunksRef.current.shift();
              }
            }
          };
          recorder.start(1000);
          mediaRecorderRef.current = recorder;
        } catch {
          // Non-fatal
        }
      }

      if (getSpeechCtor()) {
        startRecognitionLoop();
      } else {
        setError('Tarayıcı canlı Arapça tanımayı desteklemiyor; okuduktan sonra "AI ile Doğrula" düğmesine basın.');
      }
    } catch (err) {
      activeRef.current = false;
      setIsListening(false);
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError('Mikrofon izni reddedildi. Lütfen adres çubuğundan mikrofon izni verin.');
      } else if (name === 'NotFoundError') {
        setError('Bağlı mikrofon cihazı bulunamadı.');
      } else {
        setError('Mikrofon başlatılamadı. Lütfen tekrar deneyin.');
      }
    }
  }, [startAudioMeter, startRecognitionLoop, stop]);

  const resetTranscript = useCallback(() => {
    sessionBaseTranscriptRef.current = '';
    sessionFinalRef.current = '';
    lastInterimRef.current = '';
    setFinalTranscript('');
    setInterimTranscript('');
    recordedChunksRef.current = [];
  }, []);

  const appendManualTranscript = useCallback((text: string) => {
    if (!text.trim()) return;
    const next = [sessionBaseTranscriptRef.current, text.trim()].filter(Boolean).join(' ').trim();
    sessionBaseTranscriptRef.current = next;
    setFinalTranscript(next);
  }, []);

  const transcribeLastClipWithServer = useCallback(async (expectedArabic?: string): Promise<string | null> => {
    if (recordedChunksRef.current.length === 0) {
      setError('Önce mikrofonu açıp ayeti okuyun.');
      return null;
    }
    setIsTranscribingServer(true);
    setError(null);
    try {
      const blob = new Blob(recordedChunksRef.current, { type: lastMimeRef.current });
      const arrayBuf = await blob.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);

      const res = await fetch('/api/recitation/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: lastMimeRef.current,
          expectedArabic,
        }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'Ses doğrulanamadı.');
      }
      const data = (await res.json()) as { transcript?: string };
      const text = (data.transcript || '').trim();
      if (text) {
        sessionBaseTranscriptRef.current = text;
        sessionFinalRef.current = '';
        lastInterimRef.current = '';
        setFinalTranscript(text);
        setInterimTranscript('');
        return text;
      }
      setError('Kayıtta anlaşılır bir tilavet algılanamadı. Tekrar deneyin.');
      return null;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sunucu doğrulaması başarısız.');
      return null;
    } finally {
      setIsTranscribingServer(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const fullTranscript = [finalTranscript, interimTranscript].filter(Boolean).join(' ').trim();

  return {
    isListening,
    audioLevel,
    isSpeaking,
    transcript: finalTranscript,
    interimTranscript,
    fullTranscript,
    error,
    isSpeechApiSupported,
    isTranscribingServer,
    start,
    stop,
    resetTranscript,
    appendManualTranscript,
    transcribeLastClipWithServer,
  };
}
