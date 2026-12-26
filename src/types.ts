export type AppTab = 'chat' | 'personas' | 'studio' | 'settings';
export type StudioSubTab = 'generate' | 'edit' | 'video' | 'gallery';

export type DialectId =
  | 'msa'
  | 'gulf'
  | 'egyptian'
  | 'levantine'
  | 'moroccan'
  | 'iraqi';

export interface DialectInfo {
  id: DialectId;
  label: string;
  shortLabel: string;
  speechLang: string;
  regionHint: string;
  sampleGreeting: string;
  systemDirective: string;
}

export type VoiceToneId = 'soft' | 'warm' | 'energetic' | 'deep' | 'playful';

export interface VoiceProfile {
  tone: VoiceToneId;
  pitch: number; // 0.7 - 1.5
  rate: number;  // 0.7 - 1.35
  preferredVoiceURI?: string;
}

export interface PersonaCapabilities {
  writing: boolean;
  imageGen: boolean;
  imageEdit: boolean;
  videoGen: boolean;
  voiceChat: boolean;
}

export interface Persona {
  id: string;
  name: string;
  role: string;
  bio: string;
  avatar: string;
  dialect: DialectId;
  voice: VoiceProfile;
  capabilities: PersonaCapabilities;
  systemPrompt: string;
  temperature: number;
  starterPrompts: string[];
  isCustom?: boolean;
}

export interface MediaAttachment {
  id: string;
  type: 'image' | 'video';
  url: string;
  prompt?: string;
  label?: string;
  aspect?: string;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  dialect?: DialectId;
  provider?: string;
  media?: MediaAttachment[];
  attachedImage?: string;
  isError?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  personaId: string;
  dialect: DialectId;
  messages: ChatMessage[];
  updatedAt: number;
}

export type AIProviderId =
  | 'pollinations'
  | 'openrouter'
  | 'groq'
  | 'gemini'
  | 'custom'
  | 'local';

export interface AppSettings {
  theme: 'dark' | 'light';
  provider: AIProviderId;
  autoFallback: boolean;
  autoSpeak: boolean;
  enhanceImagePrompts: boolean;
  selectedImageModel: 'flux' | 'flux-realism' | 'flux-anime' | 'turbo';
  openrouterKey: string;
  openrouterModel: string;
  groqKey: string;
  groqModel: string;
  geminiKey: string;
  geminiModel: string;
  customBaseUrl: string;
  customApiKey: string;
  customModel: string;
  preferredVoiceURI: string;
  speechRate: number;
  speechPitch: number;
}

export type AspectRatioId = '1:1' | '9:16' | '16:9' | '4:3';
export type ImageStyleId =
  | 'cinematic'
  | 'realistic'
  | 'anime'
  | '3d'
  | 'digital'
  | 'islamic_future';

export type VideoMotionId = 'zoom-in' | 'zoom-out' | 'pan-right' | 'pan-left' | 'pulse';

export interface ToastMessage {
  id: number;
  text: string;
}
