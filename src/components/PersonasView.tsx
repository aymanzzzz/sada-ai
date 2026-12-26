import React, { useState } from 'react';
import { Edit3, MessageCircle, Phone, Plus, Trash2 } from 'lucide-react';
import { DIALECTS, DIALECT_MAP, VOICE_TONES } from '../data/seed';
import type { DialectId, Persona } from '../types';

interface PersonasViewProps {
  personas: Persona[];
  activePersonaId: string;
  onStartChat: (persona: Persona) => void;
  onStartVoice: (persona: Persona) => void;
  onCreatePersona: () => void;
  onEditPersona: (persona: Persona) => void;
  onDeletePersona: (id: string) => void;
}

export const PersonasView: React.FC<PersonasViewProps> = ({
  personas,
  activePersonaId,
  onStartChat,
  onStartVoice,
  onCreatePersona,
  onEditPersona,
  onDeletePersona,
}) => {
  const [filterDialect, setFilterDialect] = useState<'all' | DialectId>('all');

  const filtered =
    filterDialect === 'all'
      ? personas
      : personas.filter((p) => p.dialect === filterDialect);

  return (
    <div className="view-panel">
      <header className="app-header">
        <div className="header-title-group">
          <div>
            <h1 className="header-title">الشخصيات</h1>
            <div className="header-subtitle">أنشئ شخصيتك الخاصة بلهجتها وصوتها الأنثوي</div>
          </div>
        </div>
        <div className="header-actions">
          <button
            id="create-persona-btn"
            className="btn btn-primary btn-sm"
            onClick={onCreatePersona}
          >
            <Plus size={15} />
            شخصية جديدة
          </button>
        </div>
      </header>

      <div className="pill-strip">
        <button
          className={`chip ${filterDialect === 'all' ? 'active' : ''}`}
          onClick={() => setFilterDialect('all')}
        >
          الكل ({personas.length})
        </button>
        {DIALECTS.map((d) => (
          <button
            key={d.id}
            className={`chip ${filterDialect === d.id ? 'active' : ''}`}
            onClick={() => setFilterDialect(d.id)}
          >
            {d.shortLabel}
          </button>
        ))}
      </div>

      <div className="scroll-area" style={{ flex: 1 }}>
        <div className="personas-grid">
          {filtered.map((p) => {
            const isActive = p.id === activePersonaId;
            return (
              <article
                key={p.id}
                className="persona-card"
                style={isActive ? { borderColor: 'var(--accent)' } : undefined}
              >
                <div className="persona-card-media">
                  <img src={p.avatar} alt={p.name} loading="lazy" />
                  <div className="persona-card-scrim">
                    <div className="persona-name-row">
                      <div className="persona-name">{p.name}</div>
                      <button
                        className="icon-btn"
                        style={{
                          width: 28,
                          height: 28,
                          background: 'rgba(10,14,18,0.6)',
                          borderColor: 'rgba(255,255,255,0.2)',
                          color: '#fff',
                        }}
                        onClick={() => onEditPersona(p)}
                        aria-label={`تعديل ${p.name}`}
                      >
                        <Edit3 size={13} />
                      </button>
                    </div>
                    <div className="persona-dialect-tag">
                      {DIALECT_MAP[p.dialect]?.shortLabel} · {VOICE_TONES[p.voice.tone]?.label.replace('أنثوي ', '')}
                    </div>
                  </div>
                </div>

                <div className="persona-card-body">
                  <p className="persona-bio">{p.bio}</p>

                  <div className="persona-actions">
                    <button
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => onStartChat(p)}
                    >
                      <MessageCircle size={13} />
                      محادثة
                    </button>
                    <button
                      className="btn btn-sand btn-sm"
                      onClick={() => onStartVoice(p)}
                      aria-label={`مكالمة ${p.name}`}
                      title="مكالمة صوتية"
                    >
                      <Phone size={13} />
                    </button>
                    {p.isCustom && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => onDeletePersona(p.id)}
                        aria-label={`حذف ${p.name}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
