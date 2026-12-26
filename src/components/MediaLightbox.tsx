import React from 'react';
import { Download, Film, Sliders, Trash2, X } from 'lucide-react';
import { downloadMedia } from '../services/mediaService';
import type { MediaAttachment } from '../types';

interface MediaLightboxProps {
  item: MediaAttachment;
  onClose: () => void;
  onEdit: (url: string, prompt?: string) => void;
  onAnimate: (url: string, caption?: string) => void;
  onDelete: (id: string) => void;
}

export const MediaLightbox: React.FC<MediaLightboxProps> = ({
  item,
  onClose,
  onEdit,
  onAnimate,
  onDelete,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose} id="media-lightbox">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div className="sheet-title">{item.label || (item.type === 'image' ? 'معاينة الصورة' : 'معاينة الفيديو')}</div>
          <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="sheet-body scroll-area" style={{ alignItems: 'center' }}>
          {item.type === 'image' ? (
            <img
              src={item.url}
              alt={item.label || 'صورة'}
              style={{ width: '100%', maxHeight: '55dvh', objectFit: 'contain', borderRadius: 14, background: '#080B0E' }}
            />
          ) : (
            <video
              src={item.url}
              controls
              autoPlay
              loop
              playsInline
              style={{ width: '100%', maxHeight: '55dvh', borderRadius: 14, background: '#080B0E' }}
            />
          )}
          {item.prompt && (
            <p className="muted-note" style={{ width: '100%', textAlign: 'right' }}>
              {item.prompt}
            </p>
          )}
        </div>

        <div className="sheet-footer" style={{ flexWrap: 'wrap' }}>
          {item.type === 'image' && (
            <>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  onEdit(item.url, item.prompt);
                  onClose();
                }}
              >
                <Sliders size={14} />
                تعديل
              </button>
              <button
                className="btn btn-sand btn-sm"
                onClick={() => {
                  onAnimate(item.url, item.label || item.prompt);
                  onClose();
                }}
              >
                <Film size={14} />
                فيديو
              </button>
            </>
          )}
          <button
            className="btn btn-primary btn-sm"
            style={{ flex: 1 }}
            onClick={() =>
              downloadMedia(
                item.url,
                `sada-${item.type}-${Date.now()}.${item.type === 'image' ? 'png' : 'webm'}`
              )
            }
          >
            <Download size={14} />
            تنزيل
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => {
              onDelete(item.id);
              onClose();
            }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
