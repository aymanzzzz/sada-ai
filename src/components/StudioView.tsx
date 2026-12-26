import React, { useState } from 'react';
import {
  Download,
  Film,
  Grid,
  Image as ImageIcon,
  Loader2,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { ASPECT_RATIOS, IMAGE_STYLES } from '../data/seed';
import { downloadMedia, generateFreeImage } from '../services/mediaService';
import type {
  AppSettings,
  AspectRatioId,
  DialectId,
  ImageStyleId,
  MediaAttachment,
  StudioSubTab,
} from '../types';
import { ImageEditorTab } from './ImageEditorTab';
import { VideoStudioTab } from './VideoStudioTab';

interface StudioViewProps {
  subTab: StudioSubTab;
  onChangeSubTab: (tab: StudioSubTab) => void;
  gallery: MediaAttachment[];
  settings: AppSettings;
  activeDialect: DialectId;
  editorSeedUrl: string | null;
  editorSeedPrompt?: string;
  videoSeedUrl: string | null;
  videoSeedCaption?: string;
  onSaveMedia: (item: MediaAttachment) => void;
  onOpenLightbox: (item: MediaAttachment) => void;
  onSendToEditor: (url: string, prompt?: string) => void;
  onSendToVideo: (url: string, caption?: string) => void;
  onToast: (text: string) => void;
}

export const StudioView: React.FC<StudioViewProps> = ({
  subTab,
  onChangeSubTab,
  gallery,
  settings,
  activeDialect,
  editorSeedUrl,
  editorSeedPrompt,
  videoSeedUrl,
  videoSeedCaption,
  onSaveMedia,
  onOpenLightbox,
  onSendToEditor,
  onSendToVideo,
  onToast,
}) => {
  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [style, setStyle] = useState<ImageStyleId>('cinematic');
  const [aspect, setAspect] = useState<AspectRatioId>('1:1');
  const [model, setModel] = useState(settings.selectedImageModel);
  const [generating, setGenerating] = useState(false);
  const [lastResult, setLastResult] = useState<MediaAttachment | null>(null);

  const handleGenerateImage = async () => {
    if (!prompt.trim() || generating) {
      if (!prompt.trim()) onToast('اكتب وصف الصورة أولاً');
      return;
    }
    setGenerating(true);
    try {
      const res = await generateFreeImage({
        prompt: prompt.trim(),
        aspect,
        style,
        model,
        enhance: settings.enhanceImagePrompts,
        negativePrompt,
      });
      const item: MediaAttachment = {
        id: `img-${Date.now()}`,
        type: 'image',
        url: res.url,
        prompt: prompt.trim(),
        label: prompt.trim().slice(0, 42),
        aspect,
        createdAt: Date.now(),
      };
      setLastResult(item);
      onSaveMedia(item);
      onToast(
        res.source === 'pollinations'
          ? 'تم إنشاء الصورة مجاناً وحفظها بالمعرض!'
          : 'تم توليد عمل فني فوري محلياً وحفظه بالمعرض'
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="view-panel">
      <header className="app-header">
        <div className="header-title-group">
          <div>
            <h1 className="header-title">الاستوديو الإبداعي</h1>
            <div className="header-subtitle">إنشاء وتعديل الصور والفيديو مجاناً بدون قيود</div>
          </div>
        </div>
        <span className="badge">مجاني</span>
      </header>

      <div style={{ padding: '10px 16px 6px', flexShrink: 0 }}>
        <div className="segmented">
          <button
            id="studio-tab-generate"
            className={`seg-btn ${subTab === 'generate' ? 'active' : ''}`}
            onClick={() => onChangeSubTab('generate')}
          >
            <ImageIcon size={13} />
            توليد
          </button>
          <button
            id="studio-tab-edit"
            className={`seg-btn ${subTab === 'edit' ? 'active' : ''}`}
            onClick={() => onChangeSubTab('edit')}
          >
            <Sliders size={13} />
            تعديل
          </button>
          <button
            id="studio-tab-video"
            className={`seg-btn ${subTab === 'video' ? 'active' : ''}`}
            onClick={() => onChangeSubTab('video')}
          >
            <Film size={13} />
            فيديو
          </button>
          <button
            id="studio-tab-gallery"
            className={`seg-btn ${subTab === 'gallery' ? 'active' : ''}`}
            onClick={() => onChangeSubTab('gallery')}
          >
            <Grid size={13} />
            المعرض ({gallery.length})
          </button>
        </div>
      </div>

      <div className="scroll-area" style={{ flex: 1 }}>
        {subTab === 'generate' && (
          <div className="studio-body">
            <div className="field">
              <label className="field-label" htmlFor="studio-image-prompt">
                وصف الصورة (بالعربية أو الإنجليزية)
              </label>
              <textarea
                id="studio-image-prompt"
                className="textarea"
                rows={3}
                placeholder="مثال: مقهى عربي عصري على ساحل الدوحة وقت الغروب بإضاءة ذهبية دافئة..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </div>

            <div className="field">
              <div className="field-label">الأسلوب الفني</div>
              <div className="scroll-area-x" style={{ display: 'flex', gap: 7 }}>
                {IMAGE_STYLES.map((s) => (
                  <button
                    key={s.id}
                    className={`chip ${style === s.id ? 'active' : ''}`}
                    onClick={() => setStyle(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <div className="field-label">نسبة الأبعاد</div>
              <div className="ratio-grid">
                {ASPECT_RATIOS.map((r) => (
                  <button
                    key={r.id}
                    className={`ratio-btn ${aspect === r.id ? 'active' : ''}`}
                    onClick={() => setAspect(r.id)}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <div className="field-label">نموذج التوليد السريع (مجاني)</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[
                  { id: 'flux', label: 'Flux متوازن' },
                  { id: 'flux-realism', label: 'Flux واقعي' },
                  { id: 'flux-anime', label: 'Flux أنمي' },
                  { id: 'turbo', label: 'Turbo الأسرع' },
                ].map((m) => (
                  <button
                    key={m.id}
                    className={`chip sand ${model === m.id ? 'active' : ''}`}
                    onClick={() => setModel(m.id as typeof model)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="negative-prompt">
                عناصر مستبعدة (اختياري)
              </label>
              <input
                id="negative-prompt"
                className="input"
                placeholder="مثال: blur, watermark, text, low quality"
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
              />
            </div>

            <button
              id="studio-generate-btn"
              className="btn btn-primary btn-block"
              onClick={handleGenerateImage}
              disabled={generating}
            >
              {generating ? (
                <>
                  <Loader2 size={16} className="spin" />
                  جاري الإنشاء...
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  إنشاء الصورة الآن
                </>
              )}
            </button>

            {lastResult && (
              <div className="generated-preview">
                <img
                  src={lastResult.url}
                  alt={lastResult.label || 'صورة مولّدة'}
                  onClick={() => onOpenLightbox(lastResult)}
                  style={{ cursor: 'pointer' }}
                />
                <div className="generated-preview-bar">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => onSendToEditor(lastResult.url, lastResult.prompt)}
                    >
                      <Sliders size={13} />
                      تعديل
                    </button>
                    <button
                      className="btn btn-sand btn-sm"
                      onClick={() => onSendToVideo(lastResult.url, lastResult.label)}
                    >
                      <Film size={13} />
                      فيديو
                    </button>
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => downloadMedia(lastResult.url, `sada-${Date.now()}.png`)}
                  >
                    <Download size={13} />
                    تنزيل
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {subTab === 'edit' && (
          <ImageEditorTab
            initialImageUrl={editorSeedUrl}
            initialPrompt={editorSeedPrompt}
            settings={settings}
            onSaveToGallery={onSaveMedia}
            onSendToVideo={onSendToVideo}
            onToast={onToast}
          />
        )}

        {subTab === 'video' && (
          <VideoStudioTab
            initialImageUrl={videoSeedUrl}
            initialCaption={videoSeedCaption}
            activeDialect={activeDialect}
            settings={settings}
            onSaveToGallery={onSaveMedia}
            onToast={onToast}
          />
        )}

        {subTab === 'gallery' && (
          <div className="studio-body">
            {gallery.length === 0 ? (
              <div className="surface" style={{ textAlign: 'center', padding: 28 }}>
                <p className="muted-note">المعرض فارغ حالياً. ابدأ بإنشاء صورة أو فيديو!</p>
              </div>
            ) : (
              <div className="gallery-grid">
                {gallery.map((item) => (
                  <div
                    key={item.id}
                    className="gallery-item"
                    onClick={() => onOpenLightbox(item)}
                  >
                    {item.type === 'image' ? (
                      <img src={item.url} alt={item.label || 'عمل فني'} loading="lazy" />
                    ) : (
                      <video src={item.url} muted playsInline />
                    )}
                    <span className="gallery-item-badge">
                      {item.type === 'image' ? 'صورة' : 'فيديو'}
                    </span>
                    <div className="gallery-item-overlay">
                      {item.label || item.prompt || 'عمل إبداعي'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
