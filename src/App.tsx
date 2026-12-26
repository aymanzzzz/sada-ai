import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Maximize2,
  MessageCircle,
  Minimize2,
  Palette,
  Settings,
  Users,
} from 'lucide-react';
import { ChatView } from './components/ChatView';
import { MediaLightbox } from './components/MediaLightbox';
import { PersonaEditorModal } from './components/PersonaEditorModal';
import { PersonasView } from './components/PersonasView';
import { SettingsView } from './components/SettingsView';
import { StudioView } from './components/StudioView';
import { VoiceCallModal } from './components/VoiceCallModal';
import {
  DEFAULT_SETTINGS,
  INITIAL_CONVERSATIONS,
  INITIAL_GALLERY,
  INITIAL_PERSONAS,
} from './data/seed';
import { detectMediaIntent, sendChatMessage } from './services/aiService';
import {
  downloadMedia,
  generateFreeImage,
  renderMotionVideo,
} from './services/mediaService';
import {
  clearAllAppData,
  loadActiveConvId,
  loadConversations,
  loadGallery,
  loadPersonas,
  loadSettings,
  saveActiveConvId,
  saveConversations,
  saveGallery,
  savePersonas,
  saveSettings,
} from './services/storage';
import { speakArabic } from './services/voiceService';
import type {
  AppSettings,
  AppTab,
  ChatMessage,
  Conversation,
  DialectId,
  MediaAttachment,
  Persona,
  StudioSubTab,
  ToastMessage,
} from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('chat');
  const [studioSubTab, setStudioSubTab] = useState<StudioSubTab>('generate');
  const [wideMode, setWideMode] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [personas, setPersonas] = useState<Persona[]>(() => loadPersonas());
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadConversations()
  );
  const [activeConvId, setActiveConvId] = useState<string>(() => {
    const saved = loadActiveConvId();
    const loaded = loadConversations();
    return saved && loaded.some((c) => c.id === saved) ? saved : loaded[0].id;
  });
  const [gallery, setGallery] = useState<MediaAttachment[]>(() => loadGallery());

  const [isBusy, setIsBusy] = useState(false);
  const [voiceCallOpen, setVoiceCallOpen] = useState(false);
  const [editingPersona, setEditingPersona] = useState<Persona | null | 'new'>(null);
  const [lightboxItem, setLightboxItem] = useState<MediaAttachment | null>(null);
  const [editorSeed, setEditorSeed] = useState<{ url: string | null; prompt?: string }>({
    url: null,
  });
  const [videoSeed, setVideoSeed] = useState<{ url: string | null; caption?: string }>({
    url: null,
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Sync theme to document root + meta theme-color
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        settings.theme === 'dark' ? '#0C1014' : '#F6F4EF'
      );
    }
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    savePersonas(personas);
  }, [personas]);

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveActiveConvId(activeConvId);
  }, [activeConvId]);

  useEffect(() => {
    saveGallery(gallery);
  }, [gallery]);

  const showToast = useCallback((text: string) => {
    const id = Date.now();
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3000);
  }, []);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeConvId) ?? conversations[0],
    [conversations, activeConvId]
  );

  const activePersona = useMemo(
    () =>
      personas.find((p) => p.id === activeConv?.personaId) ??
      personas[0] ??
      INITIAL_PERSONAS[0],
    [personas, activeConv]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const pushGalleryItem = useCallback((item: MediaAttachment) => {
    setGallery((prev) => [item, ...prev]);
  }, []);

  const deleteGalleryItem = useCallback(
    (id: string) => {
      setGallery((prev) => prev.filter((item) => item.id !== id));
      showToast('تم حذف العنصر من المعرض');
    },
    [showToast]
  );

  const appendMessages = useCallback((convId: string, newMsgs: ChatMessage[], titleHint?: string) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== convId) return c;
        const shouldRename =
          titleHint && (c.messages.length === 0 || c.title.startsWith('محادثة مع') || c.title.startsWith('جلسة إبداعية'));
        return {
          ...c,
          title: shouldRename ? titleHint.slice(0, 34) : c.title,
          messages: [...c.messages, ...newMsgs],
          updatedAt: Date.now(),
        };
      })
    );
  }, []);

  const handleSendChat = useCallback(
    async (
      text: string,
      explicitMode: 'chat' | 'image' | 'video' = 'chat',
      attachedImage?: string
    ) => {
      if (!activeConv) return;
      const convId = activeConv.id;
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: Date.now(),
        dialect: activeConv.dialect,
        attachedImage,
      };
      appendMessages(convId, [userMsg], text);
      setIsBusy(true);

      try {
        const autoIntent = explicitMode === 'chat' ? detectMediaIntent(text) : explicitMode;

        if (autoIntent === 'image') {
          const gen = await generateFreeImage({
            prompt: text,
            aspect: '1:1',
            style: 'cinematic',
            model: settings.selectedImageModel,
            enhance: settings.enhanceImagePrompts,
          });
          const mediaItem: MediaAttachment = {
            id: `img-${Date.now()}`,
            type: 'image',
            url: gen.url,
            prompt: text,
            label: text.slice(0, 40),
            aspect: '1:1',
            createdAt: Date.now(),
          };
          pushGalleryItem(mediaItem);
          const aiMsg: ChatMessage = {
            id: `a-${Date.now() + 1}`,
            role: 'assistant',
            content:
              gen.source === 'pollinations'
                ? 'جهزت لك الصورة! تقدر تفتحها بالحجم الكامل، تعدّلها في المحرر، أو تحوّلها مباشرة لفيديو.'
                : 'أنشأت لك عملاً فنياً فورياً محلياً! يمكنك تعديله في المحرر أو تحويله لفيديو متحرك مباشرة.',
            timestamp: Date.now(),
            dialect: activeConv.dialect,
            provider: gen.source === 'pollinations' ? 'Pollinations مجاني' : 'توليد محلي فوري',
            media: [mediaItem],
          };
          appendMessages(convId, [aiMsg]);
          if (settings.autoSpeak) {
            speakArabic(aiMsg.content, {
              dialect: activeConv.dialect,
              voice: activePersona.voice,
              preferredVoiceURI: settings.preferredVoiceURI,
            });
          }
          return;
        }

        if (autoIntent === 'video') {
          const seedImg = attachedImage
            ? { url: attachedImage, source: 'attached' as const }
            : await generateFreeImage({
                prompt: text,
                aspect: '9:16',
                style: 'cinematic',
                model: settings.selectedImageModel,
                enhance: settings.enhanceImagePrompts,
              });

          const rendered = await renderMotionVideo({
            scenes: [{ imageUrl: seedImg.url, caption: text.slice(0, 48) }],
            motion: 'zoom-in',
            durationSec: 4,
            aspect: '9:16',
          });
          const mediaItem: MediaAttachment = {
            id: `vid-${Date.now()}`,
            type: 'video',
            url: rendered.blobUrl,
            prompt: text,
            label: text.slice(0, 40),
            aspect: '9:16',
            createdAt: Date.now(),
          };
          pushGalleryItem(mediaItem);
          const aiMsg: ChatMessage = {
            id: `a-${Date.now() + 1}`,
            role: 'assistant',
            content: 'تم تجهيز الفيديو القصير بنجاح! شغّله أو نزّله، ولو حابب تضيف مشاهد أكثر افتح استوديو الفيديو.',
            timestamp: Date.now(),
            dialect: activeConv.dialect,
            provider: 'استوديو فيديو صدى',
            media: [mediaItem],
          };
          appendMessages(convId, [aiMsg]);
          return;
        }

        // Standard multi-dialect chat
        const reply = await sendChatMessage({
          history: [...activeConv.messages, userMsg],
          persona: activePersona,
          dialect: activeConv.dialect,
          settings,
        });

        const aiMsg: ChatMessage = {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          content: reply.text,
          timestamp: Date.now(),
          dialect: activeConv.dialect,
          provider: reply.providerLabel,
        };
        appendMessages(convId, [aiMsg]);

        if (settings.autoSpeak) {
          speakArabic(reply.text, {
            dialect: activeConv.dialect,
            voice: activePersona.voice,
            preferredVoiceURI: settings.preferredVoiceURI,
          });
        }
      } catch {
        appendMessages(convId, [
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: 'تعذر الوصول للمحرك المختار حالياً. فعّل التبديل التلقائي من الإعدادات أو أعد المحاولة.',
            timestamp: Date.now(),
            dialect: activeConv.dialect,
            isError: true,
          },
        ]);
      } finally {
        setIsBusy(false);
      }
    },
    [activeConv, activePersona, appendMessages, pushGalleryItem, settings]
  );

  const handleVoiceAskAI = useCallback(
    async (spokenText: string): Promise<string> => {
      if (!activeConv) return '';
      const userMsg: ChatMessage = {
        id: `uv-${Date.now()}`,
        role: 'user',
        content: spokenText,
        timestamp: Date.now(),
        dialect: activeConv.dialect,
      };
      appendMessages(activeConv.id, [userMsg], spokenText);
      const reply = await sendChatMessage({
        history: [...activeConv.messages, userMsg],
        persona: activePersona,
        dialect: activeConv.dialect,
        settings,
      });
      appendMessages(activeConv.id, [
        {
          id: `av-${Date.now() + 1}`,
          role: 'assistant',
          content: reply.text,
          timestamp: Date.now(),
          dialect: activeConv.dialect,
          provider: `${reply.providerLabel} · صوت`,
        },
      ]);
      return reply.text;
    },
    [activeConv, activePersona, appendMessages, settings]
  );

  const handleChangeDialect = useCallback(
    (dialect: DialectId) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConvId ? { ...c, dialect } : c))
      );
    },
    [activeConvId]
  );

  const handleNewConversation = useCallback(
    (personaId?: string) => {
      const targetPersona =
        personas.find((p) => p.id === (personaId ?? activePersona.id)) ?? activePersona;
      const newConv: Conversation = {
        id: `conv-${Date.now()}`,
        title: `محادثة مع ${targetPersona.name}`,
        personaId: targetPersona.id,
        dialect: targetPersona.dialect,
        messages: [],
        updatedAt: Date.now(),
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveConvId(newConv.id);
      setActiveTab('chat');
    },
    [activePersona, personas]
  );

  const handleDeleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (next.length === 0) return INITIAL_CONVERSATIONS;
        if (activeConvId === id) setActiveConvId(next[0].id);
        return next;
      });
      showToast('تم حذف المحادثة');
    },
    [activeConvId, showToast]
  );

  const handleClearMessages = useCallback(() => {
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConvId ? { ...c, messages: [] } : c))
    );
    showToast('تم مسح الرسائل');
  }, [activeConvId, showToast]);

  const handleSavePersona = useCallback(
    (saved: Persona) => {
      setPersonas((prev) => {
        const exists = prev.some((p) => p.id === saved.id);
        return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
      });
      setEditingPersona(null);
      showToast(`تم حفظ الشخصية ${saved.name}`);
    },
    [showToast]
  );

  const handleDeletePersona = useCallback(
    (id: string) => {
      setPersonas((prev) => prev.filter((p) => p.id !== id));
      showToast('تم حذف الشخصية');
    },
    [showToast]
  );

  const handleSendToEditor = useCallback((url: string, prompt?: string) => {
    setEditorSeed({ url, prompt });
    setStudioSubTab('edit');
    setActiveTab('studio');
  }, []);

  const handleSendToVideo = useCallback((url: string, caption?: string) => {
    setVideoSeed({ url, caption });
    setStudioSubTab('video');
    setActiveTab('studio');
  }, []);

  const handleExportData = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      personas,
      conversations,
      gallery: gallery.filter((g) => !g.url.startsWith('blob:')),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    downloadMedia(url, `sada-backup-${Date.now()}.json`);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast('تم تصدير النسخة الاحتياطية');
  }, [conversations, gallery, personas, settings, showToast]);

  const handleImportData = useCallback(
    (jsonText: string) => {
      try {
        const data = JSON.parse(jsonText);
        if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
        if (Array.isArray(data.personas) && data.personas.length) setPersonas(data.personas);
        if (Array.isArray(data.conversations) && data.conversations.length) {
          setConversations(data.conversations);
          setActiveConvId(data.conversations[0].id);
        }
        if (Array.isArray(data.gallery)) setGallery(data.gallery);
        showToast('تم استيراد النسخة الاحتياطية بنجاح');
      } catch {
        showToast('ملف النسخة الاحتياطية غير صالح');
      }
    },
    [showToast]
  );

  const handleResetAll = useCallback(() => {
    clearAllAppData();
    setSettings(DEFAULT_SETTINGS);
    setPersonas(INITIAL_PERSONAS);
    setConversations(INITIAL_CONVERSATIONS);
    setActiveConvId(INITIAL_CONVERSATIONS[0].id);
    setGallery(INITIAL_GALLERY);
    showToast('تمت إعادة ضبط التطبيق');
  }, [showToast]);

  return (
    <div className="outer-stage">
      {/* Desktop expand / iPhone preview toggle */}
      <button
        className="desktop-expand-btn"
        onClick={() => setWideMode((w) => !w)}
        title={wideMode ? 'عرض بحجم آيفون' : 'توسيع العرض'}
      >
        {wideMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        <span>{wideMode ? 'عرض آيفون' : 'عرض واسع'}</span>
      </button>

      <main className={`app-shell ${wideMode ? 'wide-mode' : ''}`}>
        <div className="app-content">
          {activeTab === 'chat' && activeConv && (
            <ChatView
              conversation={activeConv}
              conversations={conversations}
              persona={activePersona}
              personas={personas}
              settings={settings}
              isBusy={isBusy}
              onSend={handleSendChat}
              onChangeDialect={handleChangeDialect}
              onSelectConversation={setActiveConvId}
              onNewConversation={handleNewConversation}
              onDeleteConversation={handleDeleteConversation}
              onClearMessages={handleClearMessages}
              onOpenVoiceCall={() => setVoiceCallOpen(true)}
              onOpenPersonas={() => setActiveTab('personas')}
              onOpenMediaInLightbox={setLightboxItem}
              onSendToEditor={handleSendToEditor}
              onSendToVideo={handleSendToVideo}
              onToast={showToast}
            />
          )}

          {activeTab === 'personas' && (
            <PersonasView
              personas={personas}
              activePersonaId={activePersona.id}
              onStartChat={(p) => handleNewConversation(p.id)}
              onStartVoice={(p) => {
                handleNewConversation(p.id);
                setVoiceCallOpen(true);
              }}
              onCreatePersona={() => setEditingPersona('new')}
              onEditPersona={(p) => setEditingPersona(p)}
              onDeletePersona={handleDeletePersona}
            />
          )}

          {activeTab === 'studio' && (
            <StudioView
              subTab={studioSubTab}
              onChangeSubTab={setStudioSubTab}
              gallery={gallery}
              settings={settings}
              activeDialect={activeConv?.dialect ?? 'gulf'}
              editorSeedUrl={editorSeed.url}
              editorSeedPrompt={editorSeed.prompt}
              videoSeedUrl={videoSeed.url}
              videoSeedCaption={videoSeed.caption}
              onSaveMedia={pushGalleryItem}
              onOpenLightbox={setLightboxItem}
              onSendToEditor={handleSendToEditor}
              onSendToVideo={handleSendToVideo}
              onToast={showToast}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              activeDialect={activeConv?.dialect ?? 'gulf'}
              onUpdate={updateSettings}
              onExportData={handleExportData}
              onImportData={handleImportData}
              onResetAll={handleResetAll}
              onToast={showToast}
            />
          )}
        </div>

        {/* Native iOS Frosted Glass Bottom Tab Bar */}
        <nav className="tabbar" aria-label="التنقل الرئيسي">
          {[
            { id: 'chat', label: 'المحادثة', icon: MessageCircle },
            { id: 'personas', label: 'الشخصيات', icon: Users },
            { id: 'studio', label: 'الاستوديو', icon: Palette },
            { id: 'settings', label: 'الإعدادات', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                className={`tab-item ${active ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id as AppTab)}
                aria-current={active ? 'page' : undefined}
              >
                <span className="tab-icon-wrap">
                  <Icon size={20} strokeWidth={active ? 2.2 : 1.8} />
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
        {toast && (
          <div className="toast" role="status" aria-live="polite">
            {toast.text}
          </div>
        )}
      </main>

      {/* Modals */}
      {voiceCallOpen && activeConv && (
        <VoiceCallModal
          persona={activePersona}
          dialect={activeConv.dialect}
          settings={settings}
          onChangeDialect={handleChangeDialect}
          onAskAI={handleVoiceAskAI}
          onClose={() => setVoiceCallOpen(false)}
        />
      )}

      {editingPersona !== null && (
        <PersonaEditorModal
          initial={editingPersona === 'new' ? null : editingPersona}
          onSave={handleSavePersona}
          onClose={() => setEditingPersona(null)}
          onToast={showToast}
        />
      )}

      {lightboxItem && (
        <MediaLightbox
          item={lightboxItem}
          onClose={() => setLightboxItem(null)}
          onEdit={handleSendToEditor}
          onAnimate={handleSendToVideo}
          onDelete={deleteGalleryItem}
        />
      )}
    </div>
  );
}

export default App;
