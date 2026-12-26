import React, { useEffect, useRef, useState } from 'react';
import { Download, Film, Loader2, Sparkles, Upload, Volume2 } from 'lucide-react';
import { ASPECT_RATIOS } from '../data/seed';
import {
  downloadMedia,
  generateFreeImage,
  renderMotionVideo,
} from '../services/mediaService';
import { speakArabic } from '../services/voiceService';
import type {
  AppSettings,
  AspectRatioId,
  DialectId,
  MediaAttachment,
  VideoMotionId,
} from '../types';

interface VideoStudioTabProps {
  initialImageUrl: string | null;
  initialCaption?: string;
  activeDialect: DialectId;
  settings: AppSettings;
  onSaveToGallery: (item: MediaAttachment) => void;
  onToast: (text: string) => void;
}

const MOTIONS: { id: VideoMotionId; label: string }[] = [
  { id: 'zoom-in', label: 'تقريب سينمائي' },
  { id: 'zoom-out', label: 'إبعاد تدريجي' },
  { id: 'pan-right', label: 'حركة يمين' },
  { id: 'pan-left', label: 'حركة يسار' },
  { id: 'pulse', label: 'نبض ناعم' },
];

export const VideoStudioTab: React.FC<VideoStudioTabProps> = ({
  initialImageUrl,
  initialCaption,
  activeDialect,
  settings,
  onSaveToGallery,
  onToast,
}) => {
  const [videoMode, setVideoMode] = useState<'text' | 'image'>(initialImageUrl ? 'image' : 'text');
  const [prompt, setPrompt] = useState(
    initialCaption || 'رحلة سينمائية بين كثبان الصحراء الذهبية وواحة هادئة تحت القمر'
  );
  const [caption, setCaption] = useState(initialCaption || 'صُنع في استوديو صدى');
  const [sourceImage, setSourceImage] = useState<string>(
    initialImageUrl || './assets/gallery-doha.jpg'
  );
  const [aspect, setAspect] = useState<AspectRatioId>('9:16');
  const [motion, setMotion] = useState<VideoMotionId>('zoom-in');
  const [duration, setDuration] = useState(4);
  const [sceneCount, setSceneCount] = useState(2);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialImageUrl) {
      setVideoMode('image');
      setSourceImage(initialImageUrl);
    }
    if (initialCaption) {
      setCaption(initialCaption);
    }
  }, [initialImageUrl, initialCaption]);

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setSourceImage(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleGenerate = async () => {
    if (generating) return;
    if (videoMode === 'text' && !prompt.trim()) {
      onToast('اكتب وصف الفيديو أولاً');
      return;
    }

    setGenerating(true);
    setProgress(5);
    setResultUrl(null);

    try {
      let scenes: { imageUrl: string; caption?: string }[] = [];

      if (videoMode === 'image') {
        scenes = [{ imageUrl: sourceImage, caption }];
      } else {
        const fragments = prompt
          .split(/[،,.]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        const count = Math.min(3, Math.max(1, sceneCount));
        for (let i = 0; i < count; i++) {
          const partPrompt =
            fragments[i] || `${prompt} scene ${i + 1}`;
          setProgress(Math.round(((i + 0.5) / count) * 35));
          const generated = await generateFreeImage({
            prompt: partPrompt,
            aspect,
            style: 'cinematic',
            model: settings.selectedImageModel,
            enhance: settings.enhanceImagePrompts,
          });
          scenes.push({
            imageUrl: generated.url,
            caption: caption.trim() || partPrompt,
          });
        }
      }

      const rendered = await renderMotionVideo({
        scenes,
        motion,
        durationSec: duration,
        aspect,
        onProgress: (p) => setProgress(35 + Math.round(p * 0.65)),
      });

      setResultUrl(rendered.blobUrl);
      onSaveToGallery({
        id: `vid-${Date.now()}`,
        type: 'video',
        url: rendered.blobUrl,
        label: (caption || prompt).slice(0, 42),
        prompt,
        aspect,
        createdAt: Date.now(),
      });
      onToast('تم إنشاء الفيديو بنجاح! يمكنك تشغيله وتنزيله الآن.');
    } catch {
      onToast('تعذر تصدير الفيديو في هذا المتصفح، جرّب مدة أقصر أو Safari/Chrome حديث.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="studio-body">
      <div className="segmented">
        <button
          className={`seg-btn ${videoMode === 'text' ? 'active' : ''}`}
          onClick={() => setVideoMode('text')}
        >
          <Sparkles size={14} />
          فيديو من نص
        </button>
        <button
          className={`seg-btn ${videoMode === 'image' ? 'active' : ''}`}
          onClick={() => setVideoMode('image')}
        >
          <Film size={14} />
          تحريك صورة
        </button>
      </div>

      {videoMode === 'text' ? (
        <div className="field">
          <label className="field-label" htmlFor="video-prompt-input">
            وصف مشاهد الفيديو
          </label>
          <textarea
            id="video-prompt-input"
            className="textarea"
            rows={3}
            placeholder="مثال: مشهد جوي للدوحة ليلاً، ثم واحة صحراوية مضاءة بالفوانيس..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
            <span className="muted-note">عدد المشاهد المتتالية</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  className={`chip ${sceneCount === n ? 'active' : ''}`}
                  onClick={() => setSceneCount(n)}
                >
                  {n} {n === 1 ? 'مشهد' : 'مشاهد'}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="surface" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img
            src={sourceImage}
            alt="صورة الفيديو"
            style={{ width: 68, height: 68, borderRadius: 12, objectFit: 'cover' }}
          />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 13.5 }}>صورة البداية</div>
            <div className="muted-note">يمكنك رفع أي صورة لتحريكها</div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>
            <Upload size={14} />
            تغيير
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleUploadImage} />
        </div>
      )}

      {/* Subtitle Overlay */}
      <div className="field">
        <div className="field-label">
          <span>نص يظهر على الفيديو (اختياري)</span>
          <button
            className="msg-action-btn"
            onClick={() => speakArabic(caption || prompt, { dialect: activeDialect })}
          >
            <Volume2 size={13} />
            معاينة صوتية
          </button>
        </div>
        <input
          className="input"
          placeholder="عنوان أو جملة تظهر أسفل الفيديو..."
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />
      </div>

      {/* Motion Style */}
      <div className="field">
        <div className="field-label">حركة الكاميرا</div>
        <div className="scroll-area-x" style={{ display: 'flex', gap: 7 }}>
          {MOTIONS.map((m) => (
            <button
              key={m.id}
              className={`chip sand ${motion === m.id ? 'active' : ''}`}
              onClick={() => setMotion(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Aspect Ratio */}
      <div className="field">
        <div className="field-label">أبعاد الفيديو</div>
        <div className="ratio-grid">
          {ASPECT_RATIOS.map((a) => (
            <button
              key={a.id}
              className={`ratio-btn ${aspect === a.id ? 'active' : ''}`}
              onClick={() => setAspect(a.id)}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      {/* Duration */}
      <div className="slider-row">
        <span>المدة</span>
        <input
          type="range"
          min="2"
          max="10"
          step="1"
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className="range-slider"
        />
        <span className="slider-val">{duration}ث</span>
      </div>

      <button
        id="generate-video-btn"
        className="btn btn-primary btn-block"
        onClick={handleGenerate}
        disabled={generating}
      >
        {generating ? (
          <>
            <Loader2 size={16} className="spin" />
            جاري صناعة الفيديو... {progress}%
          </>
        ) : (
          <>
            <Film size={16} />
            إنشاء الفيديو الآن (مجاني)
          </>
        )}
      </button>

      {resultUrl && (
        <div className="generated-preview">
          <video src={resultUrl} controls autoPlay loop playsInline />
          <div className="generated-preview-bar">
            <span className="badge sand">جاهز للتشغيل والتنزيل</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => speakArabic(caption || prompt, { dialect: activeDialect })}
              >
                <Volume2 size={13} />
                تعليق صوتي
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => downloadMedia(resultUrl, `sada-video-${Date.now()}.webm`)}
              >
                <Download size={13} />
                تنزيل الفيديو
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
