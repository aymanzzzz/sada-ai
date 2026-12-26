import { DIALECT_MAP } from '../data/seed';
import type { DialectId, VoiceProfile } from '../types';

const FEMALE_VOICE_HINTS = [
  'female', 'woman', 'laila', 'layla', 'salma', 'mariam', 'maryam', 'fatima',
  'amina', 'amira', 'noor', 'nour', 'zeina', 'zeinab', 'rana', 'sara', 'sarah',
  'mona', 'hoda', 'hala', 'samira', 'jamila', 'sana', 'maya', 'yasmin',
  'ليلى', 'سلمى', 'مريم', 'فاطمة', 'أمينة', 'نور', 'زينة', 'سارة', 'منى', 'هدى',
  'majed', // excluded below
];

const MALE_VOICE_HINTS = ['male', 'maged', 'majed', 'tarik', 'tariq', 'omar', 'naayf', 'youssef', 'ماجد', 'طارق', 'عمر', 'نايف'];

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices();
}

export function getArabicVoices(): SpeechSynthesisVoice[] {
  return getAvailableVoices().filter(
    (v) => v.lang.toLowerCase().startsWith('ar') || /arabic|عرب/i.test(v.name)
  );
}

export function pickBestFemaleArabicVoice(
  dialect: DialectId,
  preferredURI?: string
): SpeechSynthesisVoice | null {
  const voices = getAvailableVoices();
  if (!voices.length) return null;

  if (preferredURI) {
    const exact = voices.find((v) => v.voiceURI === preferredURI);
    if (exact) return exact;
  }

  const arabic = getArabicVoices();
  if (arabic.length === 0) return null;

  const targetLang = DIALECT_MAP[dialect]?.speechLang.toLowerCase() ?? 'ar-sa';

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = v.name.toLowerCase();
    let score = 0;
    if (v.lang.toLowerCase() === targetLang) score += 20;
    else if (v.lang.toLowerCase().startsWith('ar')) score += 10;

    const looksFemale = FEMALE_VOICE_HINTS.some(
      (h) => h !== 'majed' && name.includes(h)
    );
    const looksMale = MALE_VOICE_HINTS.some((h) => name.includes(h));

    if (looksFemale) score += 35;
    if (looksMale) score -= 25;
    if (/natural|neural|google|enhanced|premium|siri/i.test(name)) score += 12;
    return score;
  };

  return [...arabic].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? null;
}

export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' يوجد مقطع برمجي في الرسالة. ')
    .replace(/[*_#`~>]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speakArabic(
  text: string,
  options: {
    dialect: DialectId;
    voice?: VoiceProfile;
    preferredVoiceURI?: string;
    rateOverride?: number;
    pitchOverride?: number;
    onStart?: () => void;
    onEnd?: () => void;
  }
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onEnd?.();
    return false;
  }

  stopSpeaking();
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) {
    options.onEnd?.();
    return false;
  }

  const utterance = new SpeechSynthesisUtterance(cleaned);
  const voice = pickBestFemaleArabicVoice(
    options.dialect,
    options.voice?.preferredVoiceURI || options.preferredVoiceURI
  );

  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = DIALECT_MAP[options.dialect]?.speechLang ?? 'ar-SA';
  }

  // Slight natural female pitch bias if browser only provides a neutral voice
  const basePitch = options.pitchOverride ?? options.voice?.pitch ?? 1.12;
  const baseRate = options.rateOverride ?? options.voice?.rate ?? 0.98;
  utterance.pitch = Math.min(1.5, Math.max(0.7, basePitch));
  utterance.rate = Math.min(1.35, Math.max(0.7, baseRate));

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onEnd?.();

  try {
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options.onEnd?.();
    return false;
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startArabicListening(options: {
  dialect: DialectId;
  onInterim?: (text: string) => void;
  onFinal: (text: string) => void;
  onError?: (msg: string) => void;
  onEnd?: () => void;
}): () => void {
  const w = window as unknown as Record<string, new () => SpeechRecognitionInstance>;
  const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!SR) {
    options.onError?.('المتصفح لا يدعم الإدخال الصوتي المباشر؛ جرب Safari أو Chrome على الآيفون.');
    options.onEnd?.();
    return () => {};
  }

  const recognition = new SR();
  recognition.lang = DIALECT_MAP[options.dialect]?.speechLang ?? 'ar-SA';
  recognition.continuous = false;
  recognition.interimResults = true;

  let finalTranscript = '';

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      const text = result[0]?.transcript ?? '';
      if (result.isFinal) finalTranscript += text + ' ';
      else interim += text;
    }
    if (interim) options.onInterim?.(interim.trim());
    if (finalTranscript.trim()) {
      options.onInterim?.(finalTranscript.trim());
    }
  };

  recognition.onerror = (e) => {
    if (e.error === 'not-allowed') {
      options.onError?.('يرجى السماح بالوصول للميكروفون من إعدادات المتصفح.');
    } else if (e.error !== 'aborted' && e.error !== 'no-speech') {
      options.onError?.('تعذر التقاط الصوت، حاول مرة ثانية.');
    }
  };

  recognition.onend = () => {
    if (finalTranscript.trim()) {
      options.onFinal(finalTranscript.trim());
    }
    options.onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    options.onError?.('الميكروفون غير متاح حالياً.');
    options.onEnd?.();
  }

  return () => {
    try {
      recognition.stop();
    } catch {
      // ignore
    }
  };
}

export function playSoftChime(kind: 'start' | 'reply' | 'end' = 'start'): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const freq = kind === 'start' ? 520 : kind === 'reply' ? 640 : 390;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(kind === 'end' ? 280 : freq * 1.18, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.19);
    setTimeout(() => ctx.close().catch(() => {}), 300);
  } catch {
    // ignore audio restrictions
  }
}
