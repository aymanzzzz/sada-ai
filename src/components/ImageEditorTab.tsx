import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Film,
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Type,
  Undo2,
  Upload,
  Wand2,
} from 'lucide-react';
import { EDITOR_FILTERS } from '../data/seed';
import {
  downloadMedia,
  generateFreeImage,
  loadImageElement,
} from '../services/mediaService';
import type { AppSettings, MediaAttachment } from '../types';

interface ImageEditorTabProps {
  initialImageUrl: string | null;
  initialPrompt?: string;
  settings: AppSettings;
  onSaveToGallery: (item: MediaAttachment) => void;
  onSendToVideo: (url: string, caption?: string) => void;
  onToast: (text: string) => void;
}

const DEFAULT_ADJUST = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  warmth: 0,
  sepia: 0,
  blur: 0,
  hue: 0,
  vignette: 0,
};

const BRUSH_COLORS = ['#1AB2A2', '#DAB06E', '#FFFFFF', '#E06666', '#101418'];

export const ImageEditorTab: React.FC<ImageEditorTabProps> = ({
  initialImageUrl,
  initialPrompt,
  settings,
  onSaveToGallery,
  onSendToVideo,
  onToast,
}) => {
  const [sourceUrl, setSourceUrl] = useState<string>(
    initialImageUrl || './assets/gallery-desert.jpg'
  );
  const [adj, setAdj] = useState({ ...DEFAULT_ADJUST });
  const [activeFilter, setActiveFilter] = useState('none');
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [cropMode, setCropMode] = useState<'free' | '1:1' | '9:16' | '16:9'>('free');
  const [overlayText, setOverlayText] = useState('');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [textSize, setTextSize] = useState(34);
  const [drawMode, setDrawMode] = useState(false);
  const [brushColor, setBrushColor] = useState(BRUSH_COLORS[0]);
  const [brushSize, setBrushSize] = useState(5);
  const [strokes, setStrokes] = useState<
    { color: string; size: number; points: { x: number; y: number }[] }[]
  >([]);
  const [aiEditPrompt, setAiEditPrompt] = useState(initialPrompt || '');
  const [aiLoading, setAiLoading] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (initialImageUrl) {
      setSourceUrl(initialImageUrl);
      setStrokes([]);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
    }
  }, [initialImageUrl]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;
    if (!naturalW || !naturalH) return;

    // Determine crop source rect
    let sx = 0;
    let sy = 0;
    let sw = naturalW;
    let sh = naturalH;
    if (cropMode !== 'free') {
      const targetRatio =
        cropMode === '1:1' ? 1 : cropMode === '9:16' ? 9 / 16 : 16 / 9;
      const curRatio = naturalW / naturalH;
      if (curRatio > targetRatio) {
        sw = naturalH * targetRatio;
        sx = (naturalW - sw) / 2;
      } else {
        sh = naturalW / targetRatio;
        sy = (naturalH - sh) / 2;
      }
    }

    const rotated = rotation % 180 !== 0;
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const drawW = Math.round(sw * scale);
    const drawH = Math.round(sh * scale);

    canvas.width = rotated ? drawH : drawW;
    canvas.height = rotated ? drawW : drawH;

    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

    ctx.filter = [
      `brightness(${adj.brightness}%)`,
      `contrast(${adj.contrast}%)`,
      `saturate(${adj.saturate}%)`,
      `sepia(${adj.sepia}%)`,
      `blur(${adj.blur}px)`,
      `hue-rotate(${adj.hue}deg)`,
    ].join(' ');

    ctx.drawImage(img, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    // Warmth / Temperature overlay
    if (adj.warmth !== 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle =
        adj.warmth > 0
          ? `rgba(255, 165, 70, ${adj.warmth / 100})`
          : `rgba(70, 165, 255, ${Math.abs(adj.warmth) / 100})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }

    // Vignette
    if (adj.vignette > 0) {
      ctx.save();
      const grad = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        Math.min(canvas.width, canvas.height) * 0.25,
        canvas.width / 2,
        canvas.height / 2,
        Math.max(canvas.width, canvas.height) * 0.72
      );
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(1, `rgba(0, 0, 0, ${adj.vignette / 100})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }

    // Freehand Brush Strokes
    strokes.forEach((stroke) => {
      if (stroke.points.length < 2) return;
      ctx.save();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      stroke.points.forEach((pt, idx) => {
        const px = pt.x * canvas.width;
        const py = pt.y * canvas.height;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    });

    // Arabic Text Overlay
    if (overlayText.trim()) {
      ctx.save();
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const scaledFont = Math.round((textSize / 600) * Math.max(canvas.width, canvas.height));
      ctx.font = `700 ${Math.max(18, scaledFont)}px "IBM Plex Sans Arabic", sans-serif`;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = textColor;
      ctx.fillText(overlayText.trim(), canvas.width / 2, canvas.height - Math.max(46, scaledFont * 1.4));
      ctx.restore();
    }
  }, [adj, cropMode, flipH, flipV, overlayText, rotation, strokes, textColor, textSize]);

  useEffect(() => {
    let active = true;
    loadImageElement(sourceUrl)
      .then((img) => {
        if (!active) return;
        imgRef.current = img;
        drawCanvas();
      })
      .catch(() => {
        onToast('تعذر تحميل الصورة داخل المحرر');
      });
    return () => {
      active = false;
    };
  }, [sourceUrl, drawCanvas, onToast]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const getRelativePoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawMode) return;
    drawingRef.current = true;
    const pt = getRelativePoint(e);
    setStrokes((prev) => [...prev, { color: brushColor, size: brushSize, points: [pt] }]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawMode || !drawingRef.current) return;
    const pt = getRelativePoint(e);
    setStrokes((prev) => {
      const copy = [...prev];
      const last = copy[copy.length - 1];
      if (last) last.points = [...last.points, pt];
      return copy;
    });
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleApplyFilter = (id: string) => {
    const preset = EDITOR_FILTERS.find((f) => f.id === id);
    if (!preset) return;
    setActiveFilter(id);
    setAdj({
      brightness: preset.brightness,
      contrast: preset.contrast,
      saturate: preset.saturate,
      warmth: preset.warmth,
      sepia: preset.sepia,
      blur: preset.blur,
      hue: preset.hue,
      vignette: preset.vignette,
    });
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourceUrl(reader.result);
        setStrokes([]);
        setRotation(0);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const exportDataUrl = (): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    try {
      return canvas.toDataURL('image/png');
    } catch {
      onToast('هذه الصورة خارجية ومحمية؛ ارفعها أو استخدم التعديل بالذكاء.');
      return null;
    }
  };

  const handleSave = () => {
    const url = exportDataUrl();
    if (!url) return;
    onSaveToGallery({
      id: `edit-${Date.now()}`,
      type: 'image',
      url,
      label: overlayText.trim() || 'صورة معدّلة',
      prompt: aiEditPrompt || 'تعديل احترافي في محرر صدى',
      aspect: cropMode,
      createdAt: Date.now(),
    });
    onToast('تم حفظ الصورة المعدّلة في المعرض');
  };

  const handleDownload = () => {
    const url = exportDataUrl();
    if (!url) return;
    downloadMedia(url, `sada-edit-${Date.now()}.png`);
    onToast('تم تنزيل الصورة');
  };

  const handleAIEdit = async () => {
    if (!aiEditPrompt.trim()) {
      onToast('اكتب وصف التعديل المطلوب بالذكاء الاصطناعي');
      return;
    }
    setAiLoading(true);
    try {
      const res = await generateFreeImage({
        prompt: `${aiEditPrompt}, high quality photo editing restyle`,
        aspect: cropMode === 'free' ? '1:1' : cropMode,
        style: 'cinematic',
        model: settings.selectedImageModel,
        enhance: settings.enhanceImagePrompts,
      });
      setSourceUrl(res.url);
      setStrokes([]);
      onToast(
        res.source === 'pollinations'
          ? 'تم إعادة توليد الصورة المعدّلة بالذكاء!'
          : 'تم تطبيق نسخة فنية محلية سريعة'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleReset = () => {
    setAdj({ ...DEFAULT_ADJUST });
    setActiveFilter('none');
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setCropMode('free');
    setOverlayText('');
    setStrokes([]);
  };

  return (
    <div className="studio-body">
      {/* Top Upload / Action Strip */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>
          <Upload size={14} />
          رفع صورة
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleUpload} />
        <button className="btn btn-secondary btn-sm" onClick={handleReset}>
          <RotateCcw size={14} />
          إعادة ضبط
        </button>
        <button
          className={`btn btn-sm ${drawMode ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setDrawMode((d) => !d)}
        >
          <Wand2 size={14} />
          فرشاة الرسم
        </button>
        {strokes.length > 0 && (
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setStrokes((s) => s.slice(0, -1))}
          >
            <Undo2 size={14} />
            تراجع
          </button>
        )}
      </div>

      {/* Live Canvas Stage */}
      <div className="editor-stage">
        <canvas
          ref={canvasRef}
          id="editor-canvas"
          className="editor-canvas"
          style={{ cursor: drawMode ? 'crosshair' : 'default' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />
      </div>

      {/* Brush options */}
      {drawMode && (
        <div className="surface" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div className="color-swatches">
            {BRUSH_COLORS.map((c) => (
              <button
                key={c}
                className={`color-swatch ${brushColor === c ? 'active' : ''}`}
                style={{ background: c }}
                onClick={() => setBrushColor(c)}
              />
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 140 }}>
            <span style={{ fontSize: 12 }}>الحجم</span>
            <input
              type="range"
              min="2"
              max="24"
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="range-slider"
            />
          </div>
        </div>
      )}

      {/* Filter Presets */}
      <div className="field">
        <div className="field-label">فلاتر جاهزة</div>
        <div className="scroll-area-x" style={{ display: 'flex', gap: 7 }}>
          {EDITOR_FILTERS.map((f) => (
            <button
              key={f.id}
              className={`chip ${activeFilter === f.id ? 'active' : ''}`}
              onClick={() => handleApplyFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transform & Crop */}
      <div className="surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setRotation((r) => (r + 90) % 360)}>
            <RotateCw size={13} />
            تدوير 90°
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => setFlipH((v) => !v)}>
            <FlipHorizontal size={13} />
            قلب أفقي
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => setFlipV((v) => !v)}>
            <FlipVertical size={13} />
            قلب عمودي
          </button>
        </div>
        <div className="ratio-grid">
          {(['free', '1:1', '9:16', '16:9'] as const).map((r) => (
            <button
              key={r}
              className={`ratio-btn ${cropMode === r ? 'active' : ''}`}
              onClick={() => setCropMode(r)}
            >
              {r === 'free' ? 'حر' : r}
            </button>
          ))}
        </div>
      </div>

      {/* Manual Adjustments */}
      <div className="surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontWeight: 700, fontSize: 13.5 }}>تعديل الإضاءة والألوان</div>
        {[
          { key: 'brightness', label: 'السطوع', min: 40, max: 160, unit: '%' },
          { key: 'contrast', label: 'التباين', min: 40, max: 180, unit: '%' },
          { key: 'saturate', label: 'التشبع', min: 0, max: 200, unit: '%' },
          { key: 'warmth', label: 'الدفء', min: -60, max: 60, unit: '' },
          { key: 'vignette', label: 'الظلال', min: 0, max: 75, unit: '%' },
          { key: 'blur', label: 'التمويه', min: 0, max: 8, unit: 'px' },
        ].map((item) => {
          const k = item.key as keyof typeof adj;
          return (
            <div className="slider-row" key={item.key}>
              <span>{item.label}</span>
              <input
                type="range"
                min={item.min}
                max={item.max}
                value={adj[k]}
                onChange={(e) => setAdj((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
                className="range-slider"
              />
              <span className="slider-val">
                {adj[k]}
                {item.unit}
              </span>
            </div>
          );
        })}
      </div>

      {/* Arabic Text Overlay */}
      <div className="surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontWeight: 700, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Type size={15} />
          إضافة نص عربي على الصورة
        </div>
        <input
          className="input"
          placeholder="اكتب عنواناً أو اقتباساً على الصورة..."
          value={overlayText}
          onChange={(e) => setOverlayText(e.target.value)}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div className="color-swatches">
            {BRUSH_COLORS.map((c) => (
              <button
                key={c}
                className={`color-swatch ${textColor === c ? 'active' : ''}`}
                style={{ background: c }}
                onClick={() => setTextColor(c)}
              />
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 130 }}>
            <span style={{ fontSize: 12 }}>الحجم</span>
            <input
              type="range"
              min="20"
              max="64"
              value={textSize}
              onChange={(e) => setTextSize(Number(e.target.value))}
              className="range-slider"
            />
          </div>
        </div>
      </div>

      {/* AI Restyle Edit */}
      <div className="surface" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        <div style={{ fontWeight: 700, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={15} />
          تعديل إبداعي بالذكاء الاصطناعي
        </div>
        <textarea
          className="textarea"
          rows={2}
          placeholder="مثال: اجعل الخلفية غروباً صحراوياً بإضاءة ذهبية سينمائية..."
          value={aiEditPrompt}
          onChange={(e) => setAiEditPrompt(e.target.value)}
        />
        <button className="btn btn-sand btn-sm" onClick={handleAIEdit} disabled={aiLoading}>
          <Sparkles size={14} />
          {aiLoading ? 'جاري المعالجة...' : 'إعادة تشكيل بالذكاء'}
        </button>
      </div>

      {/* Export Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <button className="btn btn-primary" onClick={handleSave}>
          <Save size={15} />
          حفظ بالمعرض
        </button>
        <button className="btn btn-secondary" onClick={handleDownload}>
          <Download size={15} />
          تنزيل PNG
        </button>
      </div>
      <button
        className="btn btn-sand btn-block"
        onClick={() => {
          const url = exportDataUrl() ?? sourceUrl;
          onSendToVideo(url, overlayText || aiEditPrompt || 'فيديو من صورتك المعدّلة');
        }}
      >
        <Film size={15} />
        تحويل الصورة المعدّلة إلى فيديو
      </button>
    </div>
  );
};
