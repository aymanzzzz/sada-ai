import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Mic,
  MicOff,
  Paperclip,
  Phone,
  Plus,
  Send,
  Sliders,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DIALECTS, DIALECT_MAP } from '../data/seed';
import {
  isSpeechRecognitionSupported,
  speakArabic,
  startArabicListening,
  stopSpeaking,
} from '../services/voiceService';
import type {
  AppSettings,
  ChatMessage,
  Conversation,
  DialectId,
  MediaAttachment,
  Persona,
} from '../types';

interface ChatViewProps {
  conversation: Conversation;
  conversations: Conversation[];
  persona: Persona;
  personas: Persona[];
  settings: AppSettings;
  isBusy: boolean;
  onSend: (text: string, mode?: 'chat' | 'image' | 'video', attachedImage?: string) => void;
  onChangeDialect: (dialect: DialectId) => void;
  onSelectConversation: (id: string) => void;
  onNewConversation: (personaId?: string) => void;
  onDeleteConversation: (id: string) => void;
  onClearMessages: () => void;
  onOpenVoiceCall: () => void;
  onOpenPersonas: () => void;
  onOpenMediaInLightbox: (media: MediaAttachment) => void;
  onSendToEditor: (url: string, prompt?: string) => void;
  onSendToVideo: (url: string, caption?: string) => void;
  onToast: (text: string) => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  conversation,
  conversations,
  persona,
  personas,
  settings,
  isBusy,
  onSend,
  onChangeDialect,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onClearMessages,
  onOpenVoiceCall,
  onOpenPersonas,
  onOpenMediaInLightbox,
  onSendToEditor,
  onSendToVideo,
  onToast,
}) => {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'chat' | 'image' | 'video'>('chat');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const stopListenRef = useRef<(() => void) | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation.messages.length, isBusy]);

  useEffect(() => {
    return () => {
      stopListenRef.current?.();
      stopSpeaking();
    };
  }, []);

  const handleSubmit = (overrideText?: string, overrideMode?: 'chat' | 'image' | 'video') => {
    const finalText = (overrideText ?? input).trim();
    if ((!finalText && !attachedImage) || isBusy) return;
    onSend(finalText || 'تعديل هذه الصورة بشكل احترافي', overrideMode ?? mode, attachedImage ?? undefined);
    if (!overrideText) setInput('');
    setAttachedImage(null);
    setMode('chat');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(112, e.target.scrollHeight)}px`;
  };

  const handleToggleMic = () => {
    if (isRecording) {
      stopListenRef.current?.();
      setIsRecording(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      onToast('المتصفح لا يدعم الإملاء الصوتي المباشر حالياً — جرّب Safari على الآيفون.');
      return;
    }
    setIsRecording(true);
    stopListenRef.current = startArabicListening({
      dialect: conversation.dialect,
      onInterim: (txt) => setInput(txt),
      onFinal: (txt) => {
        setInput(txt);
        setIsRecording(false);
      },
      onError: (msg) => {
        onToast(msg);
        setIsRecording(false);
      },
      onEnd: () => setIsRecording(false),
    });
  };

  const handleSpeakMessage = (msg: ChatMessage) => {
    if (speakingMsgId === msg.id) {
      stopSpeaking();
      setSpeakingMsgId(null);
      return;
    }
    const ok = speakArabic(msg.content, {
      dialect: msg.dialect ?? conversation.dialect,
      voice: persona.voice,
      preferredVoiceURI: settings.preferredVoiceURI,
      rateOverride: persona.voice.rate,
      pitchOverride: persona.voice.pitch,
      onStart: () => setSpeakingMsgId(msg.id),
      onEnd: () => setSpeakingMsgId(null),
    });
    if (!ok) {
      onToast('تعذر تشغيل النطق الصوتي في هذا المتصفح.');
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast('تم نسخ الرسالة');
    } catch {
      onToast('تعذر النسخ');
    }
  };

  const handleAttachFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAttachedImage(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' });

  const renderMessageText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="view-panel">
      {/* Top Header */}
      <header className="app-header">
        <button
          id="chat-persona-btn"
          className="chat-persona-trigger"
          onClick={onOpenPersonas}
          title="تغيير الشخصية"
        >
          <div className="avatar-ring">
            <img src={persona.avatar} alt={persona.name} className="avatar-img" />
            <span className="status-dot" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="header-title" style={{ fontSize: 16 }}>
              {persona.name}
            </div>
            <div className="header-subtitle">
              {DIALECT_MAP[conversation.dialect]?.shortLabel} · {persona.role}
            </div>
          </div>
        </button>

        <div className="header-actions">
          <button
            id="chat-voice-call-btn"
            className="icon-btn accent"
            onClick={onOpenVoiceCall}
            aria-label="مكالمة صوتية"
            title="مكالمة صوتية بصوت أنثوي"
          >
            <Phone size={18} />
          </button>
          <button
            id="chat-history-btn"
            className="icon-btn"
            onClick={() => setShowDrawer(true)}
            aria-label="المحادثات"
            title="قائمة المحادثات"
          >
            <Layers size={18} />
          </button>
          <button
            id="chat-new-btn"
            className="icon-btn"
            onClick={() => onNewConversation(persona.id)}
            aria-label="محادثة جديدة"
            title="محادثة جديدة"
          >
            <Plus size={19} />
          </button>
        </div>
      </header>

      {/* Instant Dialect Selector Bar */}
      <div className="chat-dialect-bar scroll-area-x" role="tablist" aria-label="اختيار اللهجة">
        {DIALECTS.map((d) => (
          <button
            key={d.id}
            id={`dialect-chip-${d.id}`}
            className={`chip ${conversation.dialect === d.id ? 'active' : ''}`}
            onClick={() => onChangeDialect(d.id)}
          >
            {d.shortLabel}
          </button>
        ))}
      </div>

      {/* Messages Area */}
      <div className="chat-messages scroll-area" id="chat-messages-list">
        {conversation.messages.length === 0 ? (
          <div className="chat-empty">
            <img src={persona.avatar} alt={persona.name} className="chat-empty-avatar" />
            <div>
              <div className="chat-empty-title">مرحباً، أنا {persona.name}</div>
              <p className="chat-empty-desc">
                {DIALECT_MAP[conversation.dialect]?.sampleGreeting}
              </p>
            </div>
            <div className="quick-prompts">
              {persona.starterPrompts.map((prompt, idx) => (
                <button
                  key={idx}
                  className="quick-prompt-btn"
                  onClick={() => handleSubmit(prompt)}
                >
                  <span>{idx === 0 ? 'صورة' : idx === 2 ? 'فيديو' : 'إبداع'}</span>
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          conversation.messages.map((msg) => (
            <div key={msg.id} className={`msg-row ${msg.role}`}>
              {msg.role === 'assistant' && (
                <img src={persona.avatar} alt={persona.name} className="avatar-img sm" />
              )}
              <div className="msg-bubble-wrap">
                <div className="msg-bubble">
                  {msg.attachedImage && (
                    <div className="msg-media" style={{ marginTop: 0, marginBottom: 8 }}>
                      <img src={msg.attachedImage} alt="صورة مرفقة" />
                    </div>
                  )}
                  <div>{renderMessageText(msg.content)}</div>

                  {msg.media && msg.media.length > 0 && (
                    <>
                      {msg.media.map((m) => (
                        <div className="msg-media" key={m.id}>
                          {m.type === 'image' ? (
                            <img
                              src={m.url}
                              alt={m.label || 'صورة مولّدة'}
                              onClick={() => onOpenMediaInLightbox(m)}
                            />
                          ) : (
                            <video
                              src={m.url}
                              controls
                              playsInline
                              onClick={() => onOpenMediaInLightbox(m)}
                            />
                          )}
                          <div className="msg-media-actions">
                            {m.type === 'image' && (
                              <>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => onSendToEditor(m.url, m.prompt)}
                                >
                                  <Sliders size={13} />
                                  تعديل
                                </button>
                                <button
                                  className="btn btn-sand btn-sm"
                                  onClick={() => onSendToVideo(m.url, m.label || m.prompt)}
                                >
                                  <Film size={13} />
                                  تحويل لفيديو
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>

                <div className="msg-meta">
                  <span>{formatTime(msg.timestamp)}</span>
                  {msg.provider && <span>· {msg.provider}</span>}
                  {msg.role === 'assistant' && (
                    <>
                      <button
                        className={`msg-action-btn ${speakingMsgId === msg.id ? 'active' : ''}`}
                        onClick={() => handleSpeakMessage(msg)}
                        title="استماع بالصوت الأنثوي"
                      >
                        {speakingMsgId === msg.id ? (
                          <VolumeX size={13} />
                        ) : (
                          <Volume2 size={13} />
                        )}
                      </button>
                      <button
                        className="msg-action-btn"
                        onClick={() => handleCopy(msg.content)}
                        title="نسخ"
                      >
                        <Copy size={12} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))
        )}

        {isBusy && (
          <div className="msg-row assistant">
            <img src={persona.avatar} alt={persona.name} className="avatar-img sm" />
            <div className="msg-bubble-wrap">
              <div className="msg-bubble">
                <div className="typing-dots">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="composer-wrap">
        <div className="composer-tools-row">
          <button
            id="mode-chat-btn"
            className={`chip ${mode === 'chat' ? 'active' : ''}`}
            onClick={() => setMode('chat')}
          >
            <Sparkles size={13} />
            محادثة
          </button>
          <button
            id="mode-image-btn"
            className={`chip ${mode === 'image' ? 'active' : ''}`}
            onClick={() => setMode('image')}
          >
            <ImageIcon size={13} />
            إنشاء صورة
          </button>
          <button
            id="mode-video-btn"
            className={`chip sand ${mode === 'video' ? 'active' : ''}`}
            onClick={() => setMode('video')}
          >
            <Film size={13} />
            إنشاء فيديو
          </button>
          <button
            id="attach-image-btn"
            className="chip"
            onClick={() => fileRef.current?.click()}
          >
            <Paperclip size={13} />
            إرفاق صورة
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleAttachFile}
          />
        </div>

        {attachedImage && (
          <div className="composer-attachment-preview">
            <img src={attachedImage} alt="مرفق" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>صورة مرفقة</div>
              <div className="muted-note">اطلب تعديلها أو فتحها في المحرر</div>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => onSendToEditor(attachedImage)}
            >
              المحرر
            </button>
            <button
              className="icon-btn"
              style={{ width: 28, height: 28 }}
              onClick={() => setAttachedImage(null)}
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="composer-bar">
          <button
            id="composer-mic-btn"
            className={`composer-mic-btn ${isRecording ? 'recording' : ''}`}
            onClick={handleToggleMic}
            aria-label="تسجيل صوتي"
            title="تحدث باللهجة المختارة"
          >
            {isRecording ? <MicOff size={17} /> : <Mic size={17} />}
          </button>

          <textarea
            id="chat-input"
            ref={textareaRef}
            className="composer-textarea"
            rows={1}
            placeholder={
              mode === 'image'
                ? 'اوصف الصورة التي تريد إنشاءها...'
                : mode === 'video'
                  ? 'اوصف فكرة الفيديو القصير...'
                  : `تحدث مع ${persona.name} باللهجة ${DIALECT_MAP[conversation.dialect]?.label.split(' (')[0]}...`
            }
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
          />

          <button
            id="chat-send-btn"
            className="composer-send-btn"
            onClick={() => handleSubmit()}
            disabled={isBusy || (!input.trim() && !attachedImage)}
            aria-label="إرسال"
          >
            {isBusy ? <Loader2 size={17} className="spin" /> : <Send size={16} />}
          </button>
        </div>
      </div>

      {/* Conversations Drawer Sheet */}
      {showDrawer && (
        <div className="modal-backdrop" onClick={() => setShowDrawer(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-header">
              <div className="sheet-title">سجل المحادثات ({conversations.length})</div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    onNewConversation(persona.id);
                    setShowDrawer(false);
                  }}
                >
                  <Plus size={14} />
                  جديدة
                </button>
                <button
                  className="icon-btn"
                  style={{ width: 32, height: 32 }}
                  onClick={() => setShowDrawer(false)}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="sheet-body scroll-area">
              {conversations.map((c) => {
                const p = personas.find((x) => x.id === c.personaId) ?? persona;
                const active = c.id === conversation.id;
                return (
                  <div
                    key={c.id}
                    className="surface-tight"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      cursor: 'pointer',
                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                    }}
                    onClick={() => {
                      onSelectConversation(c.id);
                      setShowDrawer(false);
                    }}
                  >
                    <img src={p.avatar} alt={p.name} className="avatar-img" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{c.title}</div>
                      <div className="muted-note">
                        {p.name} · {DIALECT_MAP[c.dialect]?.shortLabel} · {c.messages.length} رسالة
                      </div>
                    </div>
                    {conversations.length > 1 && (
                      <button
                        className="icon-btn danger"
                        style={{ width: 32, height: 32 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteConversation(c.id);
                        }}
                        aria-label="حذف"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                );
              })}

              <button
                className="btn btn-secondary btn-sm btn-block"
                onClick={() => {
                  onClearMessages();
                  setShowDrawer(false);
                }}
              >
                مسح رسائل المحادثة الحالية
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
