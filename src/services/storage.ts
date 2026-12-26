import {
  DEFAULT_SETTINGS,
  INITIAL_CONVERSATIONS,
  INITIAL_GALLERY,
  INITIAL_PERSONAS,
} from '../data/seed';
import type { AppSettings, Conversation, MediaAttachment, Persona } from '../types';

const KEYS = {
  settings: 'sada_settings_v1',
  personas: 'sada_personas_v1',
  conversations: 'sada_conversations_v1',
  gallery: 'sada_gallery_v1',
  activeConvId: 'sada_active_conv_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Handle quota gracefully without crashing app
  }
}

export function loadSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS, ...safeRead<Partial<AppSettings>>(KEYS.settings, {}) };
}

export function saveSettings(settings: AppSettings): void {
  safeWrite(KEYS.settings, settings);
}

export function loadPersonas(): Persona[] {
  const saved = safeRead<Persona[]>(KEYS.personas, []);
  return saved.length > 0 ? saved : INITIAL_PERSONAS;
}

export function savePersonas(personas: Persona[]): void {
  safeWrite(KEYS.personas, personas);
}

export function loadConversations(): Conversation[] {
  const saved = safeRead<Conversation[]>(KEYS.conversations, []);
  return saved.length > 0 ? saved : INITIAL_CONVERSATIONS;
}

export function saveConversations(convs: Conversation[]): void {
  // Trim huge base64 blobs from older messages if storage gets tight
  safeWrite(KEYS.conversations, convs.slice(0, 40));
}

export function loadActiveConvId(): string | null {
  try {
    return localStorage.getItem(KEYS.activeConvId);
  } catch {
    return null;
  }
}

export function saveActiveConvId(id: string): void {
  try {
    localStorage.setItem(KEYS.activeConvId, id);
  } catch {
    // ignore
  }
}

export function loadGallery(): MediaAttachment[] {
  const saved = safeRead<MediaAttachment[]>(KEYS.gallery, []);
  return saved.length > 0 ? saved : INITIAL_GALLERY;
}

export function saveGallery(items: MediaAttachment[]): void {
  // Keep video blob URLs out of persistent storage (they expire on reload)
  const persistable = items.filter((item) => !item.url.startsWith('blob:')).slice(0, 40);
  safeWrite(KEYS.gallery, persistable);
}

export function estimateStorageKB(): number {
  let bytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('sada_')) {
        bytes += (localStorage.getItem(k)?.length ?? 0) * 2;
      }
    }
  } catch {
    return 0;
  }
  return Math.round(bytes / 1024);
}

export function clearAllAppData(): void {
  Object.values(KEYS).forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}
