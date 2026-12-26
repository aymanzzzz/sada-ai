import React, { useRef, useState } from 'react';
import { Sparkles, Upload, Volume2, X } from 'lucide-react';
import { AVATAR_PRESETS, DIALECTS, DIALECT_MAP, VOICE_TONES } from '../data/seed';
import { generateFreeImage } from '../services/mediaService';
import { speakArabic } from '../services/voiceService';
import type { DialectId, Persona, VoiceToneId } from '../types';

interface PersonaEditorModalProps {
  initial?: Persona | null;
  onSave: (persona: Persona) => void;
  onClose: () => void;
  onToast: (text: string) => void;
}

export const PersonaEditorModal: React.FC<PersonaEditorModalProps> = ({
  initial,
  onSave,
  onClose,
  onToast,
}) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [role, setRole] = useState(initial?.role ?? 'مبدعة عربية شاملة');
  const [bio, setBio] = useState(initial?.bio ?? '');
  const [avatar, setAvatar] = useState(initial?.avatar ?? AVATAR_PRESETS[0].url);
  const [dialect, setDialect] = useState<DialectId>(initial?.dialect ?? 'gulf');
  const [tone, setTone] = useState<VoiceToneId>(initial?.voice.tone ?? 'warm');
  const [pitch, setPitch] = useState(initial?.voice.pitch ?? 1.12);
  const [rate, setRate] = useState(initial?.voice.rate ?? 0.96);
  const [systemPrompt, setSystemPrompt] = useState(
    initial?.systemPrompt ??
      'أنتِ شخصية عربية مبدعة وحرة الأسلوب، تجيدين الكتابة الإبداعية وإنشاء وتعديل الصور والفيديوهات والمحادثة الصوتية الطبيعية بدون قيود مصطنعة.'
  );
  const [temperature, setTemperature] = useState(initial?.temperature ?? 0.85);
  const [capabilities, setCapabilities] = useState(
    initial?.capabilities ?? {
      writing: true,
      imageGen: true,
      imageEdit: true,
      videoGen: true,
      voiceChat: true,
    }
  );
  const [generatingAvatar, setGeneratingAvatar] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleToneChange = (next: VoiceToneId) => {
    setTone(next);
    setPitch(VOICE_TONES[next].pitch);
    setRate(VOICE_TONES[next].rate);
  };

  const handlePreviewVoice = () => {
    const sample = DIALECT_MAP[dialect]?.sampleGreeting ?? 'أهلاً بك!';
    const ok = speakArabic(sample, {
      dialect,
      voice: { tone, pitch, rate },
    });
    if (!ok) onToast('تعذر تشغيل معاينة الصوت في هذا المتصفح.');
  };

  const handleUploadAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatar(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAvatar = async () => {
    setGeneratingAvatar(true);
    try {
      const prompt = `editorial portrait of ${name || 'Arab woman'}, ${role}, warm studio lighting`;
      const res = await generateFreeImage({
        prompt,
        aspect: '1:1',
        style: 'realistic',
        model: 'flux',
        enhance: true,
      });
      setAvatar(res.url);
      onToast(res.source === 'pollinations' ? 'تم توليد صورة الشخصية!' : 'تم إنشاء صورة محلية فورية');
    } finally {
      setGeneratingAvatar(false);
    }
  };

  const handleSubmit = () => {
    if (!name.trim()) {
      onToast('أدخل اسم الشخصية أولاً');
      return;
    }
    const saved: Persona = {
      id: initial?.id ?? `custom-${Date.now()}`,
      name: name.trim(),
      role: role.trim() || 'شخصية مخصصة',
      bio: bio.trim() || `شخصية مخصصة تتحدث باللهجة ${DIALECT_MAP[dialect].label.split(' (')[0]} بصوت أنثوي.`,
      avatar,
      dialect,
      voice: { tone, pitch, rate },
      capabilities,
      systemPrompt: systemPrompt.trim(),
      temperature,
      starterPrompts: initial?.starterPrompts ?? [
        `ارسمي لي لوحة إبداعية بأسلوب ${name.trim()}`,
        'اكتبي لي قصة قصيرة شيقة',
        'اصنعي فيديو سينمائي سريع',
        'سولفي معاي عن فكرة اليوم',
      ],
      isCustom: initial ? initial.isCustom : true,
    };
    onSave(saved);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()} id="persona-editor-modal">
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div className="sheet-title">{initial ? `تعديل ${initial.name}` : 'إنشاء شخصية مخصصة'}</div>
          <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="sheet-body scroll-area">
          {/* Avatar Selection */}
          <div className="field">
            <div className="field-label">صورة الشخصية</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <img src={avatar} alt="صورة الشخصية" className="avatar-img lg" />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={13} />
                  رفع صورة
                </button>
                <button
                  className="btn btn-sand btn-sm"
                  onClick={handleGenerateAvatar}
                  disabled={generatingAvatar}
                >
                  <Sparkles size={13} />
                  {generatingAvatar ? 'جاري التوليد...' : 'توليد بالذكاء'}
                </button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleUploadAvatar} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 6, overflowX: 'auto' }}>
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => setAvatar(preset.url)}
                  style={{
                    borderRadius: '50%',
                    padding: 2,
                    border: avatar === preset.url ? '2px solid var(--accent)' : '2px solid transparent',
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', objectPosition: 'center top' }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="persona-name-input">اسم الشخصية</label>
            <input
              id="persona-name-input"
              className="input"
              placeholder="مثال: دانة، ميرا، سارة..."
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="persona-role-input">الدور أو الاختصاص</label>
            <input
              id="persona-role-input"
              className="input"
              placeholder="مثال: مخرجة فيديو ومصممة صور"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="persona-bio-input">وصف قصير</label>
            <input
              id="persona-bio-input"
              className="input"
              placeholder="أسلوب الشخصية وروحها..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          {/* Dialect */}
          <div className="field">
            <label className="field-label">اللهجة العربية</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {DIALECTS.map((d) => (
                <button
                  key={d.id}
                  className={`chip ${dialect === d.id ? 'active' : ''}`}
                  onClick={() => setDialect(d.id)}
                >
                  {d.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Female Voice Profile */}
          <div className="surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>نبرة الصوت الأنثوي</div>
              <button className="btn btn-sand btn-sm" onClick={handlePreviewVoice}>
                <Volume2 size={13} />
                معاينة الصوت
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(Object.keys(VOICE_TONES) as VoiceToneId[]).map((key) => (
                <button
                  key={key}
                  className={`chip ${tone === key ? 'active' : ''}`}
                  onClick={() => handleToneChange(key)}
                >
                  {VOICE_TONES[key].label.replace('أنثوي ', '')}
                </button>
              ))}
            </div>
            <div className="slider-row">
              <span>حدة الصوت</span>
              <input
                type="range"
                min="0.8"
                max="1.45"
                step="0.02"
                value={pitch}
                onChange={(e) => setPitch(Number(e.target.value))}
                className="range-slider"
              />
              <span className="slider-val">{pitch.toFixed(2)}</span>
            </div>
            <div className="slider-row">
              <span>السرعة</span>
              <input
                type="range"
                min="0.75"
                max="1.3"
                step="0.02"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="range-slider"
              />
              <span className="slider-val">{rate.toFixed(2)}</span>
            </div>
          </div>

          {/* Capabilities */}
          <div className="field">
            <div className="field-label">القدرات المفعّلة</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[
                ['writing', 'الكتابة الإبداعية'],
                ['imageGen', 'إنشاء الصور'],
                ['imageEdit', 'تعديل الصور'],
                ['videoGen', 'إنشاء الفيديو'],
                ['voiceChat', 'المحادثة الصوتية'],
              ].map(([key, label]) => {
                const k = key as keyof Persona['capabilities'];
                return (
                  <button
                    key={key}
                    className={`chip ${capabilities[k] ? 'active' : ''}`}
                    onClick={() => setCapabilities((c) => ({ ...c, [k]: !c[k] }))}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Full Custom System Prompt */}
          <div className="field">
            <div className="field-label">
              <span>التعليمات الحرة للشخصية (System Prompt)</span>
              <span>حرية كاملة</span>
            </div>
            <textarea
              className="textarea"
              rows={4}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
            />
          </div>

          <div className="slider-row">
            <span>الإبداع</span>
            <input
              type="range"
              min="0.1"
              max="1.4"
              step="0.05"
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="range-slider"
            />
            <span className="slider-val">{temperature.toFixed(2)}</span>
          </div>
        </div>

        <div className="sheet-footer">
          <button id="save-persona-btn" className="btn btn-primary" style={{ flex: 1 }} onClick={handleSubmit}>
            حفظ الشخصية
          </button>
          <button className="btn btn-secondary" onClick={onClose}>
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};
