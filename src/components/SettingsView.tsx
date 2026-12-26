import React, { useEffect, useState } from 'react';
import {
  Download,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { estimateStorageKB } from '../services/storage';
import { getArabicVoices, speakArabic } from '../services/voiceService';
import type { AIProviderId, AppSettings, DialectId } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  activeDialect: DialectId;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onExportData: () => void;
  onImportData: (jsonText: string) => void;
  onResetAll: () => void;
  onToast: (text: string) => void;
}

const PROVIDERS: { id: AIProviderId; name: string; desc: string }[] = [
  { id: 'pollinations', name: 'Pollinations المجاني', desc: 'مجاني 100% بدون مفتاح API (موصى به)' },
  { id: 'groq', name: 'Groq الأسرع', desc: 'سرعة فائقة — يتطلب مفتاح مجاني من Groq' },
  { id: 'openrouter', name: 'OpenRouter نماذج حرة', desc: 'عشرات النماذج المجانية المفتوحة' },
  { id: 'gemini', name: 'Google Gemini', desc: 'باقة مجانية قوية باللغة العربية' },
  { id: 'custom', name: 'خادم مخصص / Ollama', desc: 'OpenAI-Compatible أو محلي بلا حدود' },
  { id: 'local', name: 'المحرك المحلي الفوري', desc: 'يعمل 0ms بدون إنترنت' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  activeDialect,
  onUpdate,
  onExportData,
  onImportData,
  onResetAll,
  onToast,
}) => {
  const [arabicVoices, setArabicVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [storageKB, setStorageKB] = useState(0);

  useEffect(() => {
    setStorageKB(estimateStorageKB());
    const loadVoices = () => setArabicVoices(getArabicVoices());
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onImportData(reader.result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="view-panel">
      <header className="app-header">
        <div className="header-title-group">
          <div>
            <h1 className="header-title">الإعدادات</h1>
            <div className="header-subtitle">المحركات المجانية، الصوت، وتثبيت الآيفون</div>
          </div>
        </div>
        <button
          className="icon-btn"
          onClick={() => onUpdate({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
          aria-label="تبديل المظهر"
        >
          {settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>

      <div className="scroll-area" style={{ flex: 1 }}>
        <div className="settings-list">
          {/* AI Engine Selection */}
          <section>
            <div className="settings-group-title">محرك الذكاء الاصطناعي (الأسرع والمجاني)</div>
            <div className="settings-card">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  className="settings-row"
                  style={{
                    width: '100%',
                    textAlign: 'right',
                    background: settings.provider === p.id ? 'var(--accent-soft)' : 'transparent',
                  }}
                  onClick={() => onUpdate({ provider: p.id })}
                >
                  <div className="settings-row-info">
                    <span className="settings-row-title">{p.name}</span>
                    <span className="settings-row-desc">{p.desc}</span>
                  </div>
                  {settings.provider === p.id && <span className="badge">نشط</span>}
                </button>
              ))}
            </div>
          </section>

          {/* Dynamic Provider Config */}
          {settings.provider === 'openrouter' && (
            <div className="surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="field">
                <label className="field-label">مفتاح OpenRouter (محفوظ على جهازك فقط)</label>
                <input
                  type="password"
                  className="input"
                  placeholder="sk-or-..."
                  value={settings.openrouterKey}
                  onChange={(e) => onUpdate({ openrouterKey: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="field-label">النموذج</label>
                <input
                  className="input"
                  value={settings.openrouterModel}
                  onChange={(e) => onUpdate({ openrouterModel: e.target.value })}
                />
              </div>
            </div>
          )}

          {settings.provider === 'groq' && (
            <div className="surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="field">
                <label className="field-label">مفتاح Groq المجاني</label>
                <input
                  type="password"
                  className="input"
                  placeholder="gsk_..."
                  value={settings.groqKey}
                  onChange={(e) => onUpdate({ groqKey: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="field-label">النموذج</label>
                <input
                  className="input"
                  value={settings.groqModel}
                  onChange={(e) => onUpdate({ groqModel: e.target.value })}
                />
              </div>
            </div>
          )}

          {settings.provider === 'gemini' && (
            <div className="surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="field">
                <label className="field-label">مفتاح Google Gemini المجاني</label>
                <input
                  type="password"
                  className="input"
                  placeholder="AIza..."
                  value={settings.geminiKey}
                  onChange={(e) => onUpdate({ geminiKey: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="field-label">النموذج</label>
                <input
                  className="input"
                  value={settings.geminiModel}
                  onChange={(e) => onUpdate({ geminiModel: e.target.value })}
                />
              </div>
            </div>
          )}

          {settings.provider === 'custom' && (
            <div className="surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="field">
                <label className="field-label">رابط الخادم (OpenAI-Compatible)</label>
                <input
                  className="input"
                  placeholder="http://localhost:11434/v1"
                  value={settings.customBaseUrl}
                  onChange={(e) => onUpdate({ customBaseUrl: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="field-label">اسم النموذج</label>
                <input
                  className="input"
                  value={settings.customModel}
                  onChange={(e) => onUpdate({ customModel: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="field-label">مفتاح اختياري</label>
                <input
                  type="password"
                  className="input"
                  value={settings.customApiKey}
                  onChange={(e) => onUpdate({ customApiKey: e.target.value })}
                />
              </div>
            </div>
          )}

          {/* Preferences */}
          <section>
            <div className="settings-group-title">التخصيص والأداء</div>
            <div className="settings-card">
              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-title">المظهر الداكن (Obsidian)</span>
                  <span className="settings-row-desc">بدّل بين الداكن والفاتح</span>
                </div>
                <button
                  role="switch"
                  aria-checked={settings.theme === 'dark'}
                  className={`ios-switch ${settings.theme === 'dark' ? 'on' : ''}`}
                  onClick={() =>
                    onUpdate({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
                  }
                  aria-label="تبديل المظهر الداكن"
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-title">التبديل التلقائي عند الانقطاع</span>
                  <span className="settings-row-desc">يضمن استجابة فورية دائماً</span>
                </div>
                <button
                  role="switch"
                  aria-checked={settings.autoFallback}
                  className={`ios-switch ${settings.autoFallback ? 'on' : ''}`}
                  onClick={() => onUpdate({ autoFallback: !settings.autoFallback })}
                  aria-label="تبديل التحويل التلقائي"
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-title">قراءة الردود تلقائياً بالصوت</span>
                  <span className="settings-row-desc">تشغيل الصوت الأنثوي فور وصول الرد</span>
                </div>
                <button
                  role="switch"
                  aria-checked={settings.autoSpeak}
                  className={`ios-switch ${settings.autoSpeak ? 'on' : ''}`}
                  onClick={() => onUpdate({ autoSpeak: !settings.autoSpeak })}
                  aria-label="تشغيل القراءة التلقائية"
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-title">تحسين أوصاف الصور تلقائياً</span>
                  <span className="settings-row-desc">ترجمة وتعزيز الوصف العربي لنتائج أدق</span>
                </div>
                <button
                  role="switch"
                  aria-checked={settings.enhanceImagePrompts}
                  className={`ios-switch ${settings.enhanceImagePrompts ? 'on' : ''}`}
                  onClick={() =>
                    onUpdate({ enhanceImagePrompts: !settings.enhanceImagePrompts })
                  }
                  aria-label="تحسين أوصاف الصور"
                />
              </div>
            </div>
          </section>

          {/* Arabic Female Voice Selection */}
          <section>
            <div className="settings-group-title">الصوت الأنثوي واللهجات</div>
            <div className="surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="field">
                <label className="field-label">صوت الجهاز العربي</label>
                <select
                  className="select"
                  value={settings.preferredVoiceURI}
                  onChange={(e) => onUpdate({ preferredVoiceURI: e.target.value })}
                >
                  <option value="">تلقائي (أفضل صوت أنثوي عربي متوفر)</option>
                  {arabicVoices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
                {arabicVoices.length === 0 && (
                  <span className="muted-note">
                    ملاحظة: أصوات iPhone العربية عالية الجودة تظهر تلقائياً عند فتح التطبيق على Safari في الآيفون.
                  </span>
                )}
              </div>

              <button
                className="btn btn-sand btn-sm"
                onClick={() => {
                  const ok = speakArabic(
                    'أهلاً بك في تطبيق صدى، صوتي جاهز للمحادثة معك باللهجة التي تحبها!',
                    {
                      dialect: activeDialect,
                      preferredVoiceURI: settings.preferredVoiceURI,
                      pitchOverride: settings.speechPitch,
                      rateOverride: settings.speechRate,
                    }
                  );
                  if (!ok) onToast('تعذر تشغيل الصوت في هذه البيئة');
                }}
              >
                <Volume2 size={14} />
                اختبار الصوت
              </button>
            </div>
          </section>

          {/* Install on iPhone Guide */}
          <section>
            <div className="settings-group-title">تثبيت التطبيق على هاتف آيفون</div>
            <div className="surface" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Smartphone size={20} />
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>يعمل كتطبيق iOS كامل الشاشة مجاناً:</strong>
                <div>1. افتح الرابط في متصفح <strong>Safari</strong> على الآيفون.</div>
                <div>2. اضغط أيقونة <strong>المشاركة (Share)</strong> أسفل الشاشة.</div>
                <div>3. اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.</div>
              </div>
            </div>
          </section>

          {/* Storage & Backup */}
          <section>
            <div className="settings-group-title">البيانات والنسخ الاحتياطي ({storageKB} KB)</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-secondary btn-sm" onClick={onExportData}>
                <Download size={14} />
                تصدير نسخة JSON
              </button>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} />
                استيراد نسخة
                <input type="file" accept=".json" hidden onChange={handleImportFile} />
              </label>
              <button className="btn btn-danger btn-sm" onClick={onResetAll}>
                <Trash2 size={14} />
                إعادة ضبط التطبيق
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
