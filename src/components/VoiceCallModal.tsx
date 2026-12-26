import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Volume2, VolumeX, X } from 'lucide-react';
import { DIALECTS, DIALECT_MAP, VOICE_TONES } from '../data/seed';
import {
  isSpeechRecognitionSupported,
  playSoftChime,
  speakArabic,
  startArabicListening,
  stopSpeaking,
} from '../services/voiceService';
import type { AppSettings, DialectId, Persona } from '../types';

interface VoiceCallModalProps {
  persona: Persona;
  dialect: DialectId;
  settings: AppSettings;
  onChangeDialect: (dialect: DialectId) => void;
  onAskAI: (spokenText: string) => Promise<string>;
  onClose: () => void;
}

type CallState = 'idle' | 'listening' | 'thinking' | 'speaking';

export const VoiceCallModal: React.FC<VoiceCallModalProps> = ({
  persona,
  dialect,
  settings,
  onChangeDialect,
  onAskAI,
  onClose,
}) => {
  const [state, setState] = useState<CallState>('idle');
  const [transcript, setTranscript] = useState<string>(
    DIALECT_MAP[dialect]?.sampleGreeting ?? 'أهلاً بك، اضغط زر الميكروفون وابدأ الحديث.'
  );
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [quickText, setQuickText] = useState('');
  const stopListenRef = useRef<(() => void) | null>(null);
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    playSoftChime('start');
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);

    // Speak warm dialect greeting on open
    const greeting = DIALECT_MAP[dialect]?.sampleGreeting ?? 'أهلاً بك!';
    setState('speaking');
    speakArabic(greeting, {
      dialect,
      voice: persona.voice,
      preferredVoiceURI: settings.preferredVoiceURI,
      onEnd: () => {
        if (aliveRef.current) setState('idle');
      },
    });

    return () => {
      aliveRef.current = false;
      clearInterval(timer);
      stopListenRef.current?.();
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTurn = async (spoken: string) => {
    if (!spoken.trim() || !aliveRef.current) return;
    setTranscript(`أنت: ${spoken}`);
    setState('thinking');
    try {
      const reply = await onAskAI(spoken);
      if (!aliveRef.current) return;
      setTranscript(reply);
      if (!muted) {
        playSoftChime('reply');
        setState('speaking');
        speakArabic(reply, {
          dialect,
          voice: persona.voice,
          preferredVoiceURI: settings.preferredVoiceURI,
          onEnd: () => {
            if (aliveRef.current) setState('idle');
          },
        });
      } else {
        setState('idle');
      }
    } catch {
      if (aliveRef.current) {
        setTranscript('حدث تعثر بسيط، جرّب التحدث مرة ثانية.');
        setState('idle');
      }
    }
  };

  const toggleListen = () => {
    if (state === 'listening') {
      stopListenRef.current?.();
      setState('idle');
      return;
    }
    stopSpeaking();
    if (!isSpeechRecognitionSupported()) {
      setTranscript('الإدخال الصوتي غير متاح هنا — اكتب رسالتك بالأسفل لتستمع للرد بالصوت الأنثوي.');
      return;
    }
    setState('listening');
    setTranscript('أستمع إليك الآن...');
    stopListenRef.current = startArabicListening({
      dialect,
      onInterim: (txt) => setTranscript(txt),
      onFinal: (txt) => {
        if (aliveRef.current) handleTurn(txt);
      },
      onError: (msg) => {
        setTranscript(msg);
        setState('idle');
      },
      onEnd: () => {
        setState((prev) => (prev === 'listening' ? 'idle' : prev));
      },
    });
  };

  const handleEnd = () => {
    playSoftChime('end');
    stopListenRef.current?.();
    stopSpeaking();
    onClose();
  };

  const fmtDuration = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(
    seconds % 60
  ).padStart(2, '0')}`;

  const stateLabel: Record<CallState, string> = {
    idle: 'جاهزة للاستماع',
    listening: 'أستمع لك...',
    thinking: 'أفكر بالرد...',
    speaking: 'تتحدث الآن',
  };

  return (
    <div className="voice-call-overlay" id="voice-call-modal">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 13, color: 'rgba(242,240,235,0.72)' }}>
            مكالمة صوتية · {fmtDuration}
          </div>
          <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>
            {VOICE_TONES[persona.voice.tone]?.label}
          </div>
        </div>
        <button
          className="icon-btn"
          style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'transparent' }}
          onClick={handleEnd}
          aria-label="إغلاق المكالمة"
        >
          <X size={18} />
        </button>
      </div>

      {/* Live Dialect Switcher */}
      <div className="pill-strip" style={{ justifyContent: 'center', paddingInline: 0 }}>
        {DIALECTS.map((d) => (
          <button
            key={d.id}
            className={`chip ${dialect === d.id ? 'active' : ''}`}
            style={{
              background: dialect === d.id ? 'rgba(26,178,162,0.28)' : 'rgba(255,255,255,0.08)',
              color: dialect === d.id ? '#5CF0DF' : 'rgba(255,255,255,0.78)',
              borderColor: 'transparent',
            }}
            onClick={() => {
              onChangeDialect(d.id);
              const hi = DIALECT_MAP[d.id].sampleGreeting;
              setTranscript(hi);
              if (!muted) {
                setState('speaking');
                speakArabic(hi, {
                  dialect: d.id,
                  voice: persona.voice,
                  preferredVoiceURI: settings.preferredVoiceURI,
                  onEnd: () => aliveRef.current && setState('idle'),
                });
              }
            }}
          >
            {d.shortLabel}
          </button>
        ))}
      </div>

      {/* Center Orb */}
      <div className="voice-call-center">
        <div className={`voice-orb-wrap ${state}`}>
          <div className="voice-orb-ring outer" />
          <div className="voice-orb-ring" />
          <img src={persona.avatar} alt={persona.name} className="voice-orb-avatar" />
        </div>

        <div>
          <h2 style={{ fontSize: 24, fontWeight: 700 }}>{persona.name}</h2>
          <p style={{ fontSize: 13.5, color: 'rgba(242,240,235,0.7)', marginTop: 4 }}>
            {stateLabel[state]} · {DIALECT_MAP[dialect]?.label}
          </p>
        </div>

        <div className="voice-transcript-box">{transcript}</div>

        {/* Quick text fallback input for devices without mic */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!quickText.trim()) return;
            const txt = quickText.trim();
            setQuickText('');
            handleTurn(txt);
          }}
          style={{ display: 'flex', gap: 8, width: '100%', maxWidth: 340 }}
        >
          <input
            className="input"
            style={{
              background: 'rgba(255,255,255,0.08)',
              borderColor: 'rgba(255,255,255,0.14)',
              color: '#fff',
              borderRadius: 999,
            }}
            placeholder="أو اكتب هنا لسماع ردها صوتياً..."
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
          />
        </form>
      </div>

      {/* Controls */}
      <div className="voice-controls">
        <button
          className="call-btn"
          onClick={() => {
            const next = !muted;
            setMuted(next);
            if (next) stopSpeaking();
          }}
          aria-label="كتم الصوت"
        >
          {muted ? <VolumeX size={22} /> : <Volume2 size={22} />}
        </button>

        <button
          id="voice-call-mic-btn"
          className={`call-btn ${state === 'listening' ? 'active' : ''}`}
          onClick={toggleListen}
          aria-label="تحدث الآن"
          style={{ width: 68, height: 68 }}
        >
          {state === 'listening' ? <MicOff size={24} /> : <Mic size={24} />}
        </button>

        <button
          id="voice-call-end-btn"
          className="call-btn end"
          onClick={handleEnd}
          aria-label="إنهاء المكالمة"
        >
          <PhoneOff size={24} />
        </button>
      </div>
    </div>
  );
};
