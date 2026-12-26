import { ASPECT_RATIOS, IMAGE_STYLES } from '../data/seed';
import type { AspectRatioId, ImageStyleId, VideoMotionId } from '../types';

const ARABIC_TO_EN_KEYWORDS: [RegExp, string][] = [
  [/الدوح[ةه]|قطر/gi, 'Doha Qatar skyline waterfront modern architecture'],
  [/بغداد|دجل[ةه]|العراق/gi, 'Baghdad Tigris river twilight lanterns heritage and modern'],
  [/القاهر[ةه]|مصر|النيل/gi, 'Cairo Nile river sunset golden light'],
  [/دمشق|بيروت|الشام|لبنان/gi, 'Damascus Levantine courtyard jasmine stone arches'],
  [/المغرب|مراكش|الدار البيضاء/gi, 'Marrakech Moroccan riad zellige warm terracotta sunlight'],
  [/صحراء|رمال|كثبان/gi, 'golden Arabian desert sand dunes under twilight sky'],
  [/واح[ةه]|نخيل/gi, 'serene desert oasis palm trees reflective pool'],
  [/بحر|غروب|شاطئ|كورنيش/gi, 'calm coastal sea golden hour sunset reflection'],
  [/ليل|قمر|هلال|نجوم/gi, 'deep indigo night sky crescent moon stars lanterns'],
  [/قهو[ةه]|مقهى|كافيه/gi, 'luxury specialty coffee artisan cafe warm ambient light'],
  [/مدين[ةه]|مستقبل|مستقبلية/gi, 'futuristic sleek architectural cityscape twilight glow'],
  [/امرأ[ةه]|فتا[ةه]|بنت|بورتريه/gi, 'editorial portrait young Arab woman natural lighting'],
  [/رجل|شاب/gi, 'editorial portrait stylish Arab man cinematic light'],
  [/مطر|شتاء/gi, 'gentle rain reflections warm glowing street lights cozy atmosphere'],
  [/موض[ةه]|أزياء|فستان/gi, 'contemporary luxury Middle Eastern fashion editorial'],
  [/سيار[ةه]|رياضي[ةه]/gi, 'sleek luxury sports car desert highway dusk photography'],
  [/ورد|زهر|ياسمين/gi, 'delicate jasmine flowers warm diffused sunlight'],
  [/جبال|طبيع[ةه]|غاب[ةه]/gi, 'majestic atmospheric mountains morning mist landscape'],
  [/قط[ةه]|حيوان/gi, 'charming fluffy cat warm window light portrait'],
  [/استوديو|مكتب|غرف[ةه]/gi, 'minimalist luxury interior design studio warm alabaster and wood'],
  [/فوانيس|رمضان|تراث/gi, 'warm glowing brass Arabic lanterns geometric lattice shadows'],
];

export function buildEnhancedImagePrompt(
  prompt: string,
  styleId: ImageStyleId,
  enhance: boolean
): string {
  const style = IMAGE_STYLES.find((s) => s.id === styleId);
  let base = prompt.trim();

  if (enhance) {
    const matchedEn = ARABIC_TO_EN_KEYWORDS.filter(([re]) => re.test(base)).map(
      ([, en]) => en
    );
    if (matchedEn.length > 0) {
      base = `${matchedEn.join(', ')}, ${base}`;
    }
  }

  return style ? `${base}, ${style.suffix}` : base;
}

function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h % 999999);
}

/**
 * Generates a high-craft procedural Canvas artwork as instant fallback
 * when the free remote image endpoint is offline, blocked, or rate-limited.
 */
export function renderProceduralArtwork(
  prompt: string,
  aspect: AspectRatioId,
  styleId: ImageStyleId
): string {
  const dim = ASPECT_RATIOS.find((a) => a.id === aspect) ?? ASPECT_RATIOS[0];
  const canvas = document.createElement('canvas');
  canvas.width = dim.width;
  canvas.height = dim.height;
  const ctx = canvas.getContext('2d')!;
  const seed = hashSeed(prompt + styleId);
  const rand = (offset: number) => {
    const x = Math.sin(seed + offset * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };

  // Curated palettes matching our luxury Arabian visual language (no neon/purple cliché)
  const palettes: Record<ImageStyleId, [string, string, string, string]> = {
    cinematic: ['#0D1F24', '#164B4A', '#D8A660', '#F3E7D0'],
    realistic: ['#131B21', '#2C4952', '#C99A5B', '#EDE4D6'],
    anime: ['#12263A', '#1F6E78', '#E6A76C', '#FFF2DE'],
    '3d': ['#11161C', '#1C3B3D', '#C99E66', '#EAE5DB'],
    digital: ['#1B2120', '#2E5954', '#DF9F5E', '#F4EAD8'],
    islamic_future: ['#0B171B', '#114A47', '#E0B268', '#F6ECDA'],
  };
  const [bg1, bg2, accent1, accent2] = palettes[styleId] ?? palettes.cinematic;

  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, canvas.width * 0.3, canvas.height);
  grad.addColorStop(0, bg1);
  grad.addColorStop(0.58, bg2);
  grad.addColorStop(1, '#080C0F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Soft celestial sun / moon glow
  const cx = canvas.width * (0.28 + rand(1) * 0.44);
  const cy = canvas.height * (0.22 + rand(2) * 0.24);
  const glowR = Math.min(canvas.width, canvas.height) * 0.42;
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, glowR);
  glow.addColorStop(0, accent2);
  glow.addColorStop(0.24, accent1 + '99');
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Disc
  const discR = Math.min(canvas.width, canvas.height) * (0.07 + rand(3) * 0.04);
  ctx.beginPath();
  ctx.arc(cx, cy, discR, 0, Math.PI * 2);
  ctx.fillStyle = accent2;
  ctx.fill();

  // Layered sculptural dunes / horizon arches
  const layers = 4;
  for (let l = 0; l < layers; l++) {
    const baseY = canvas.height * (0.56 + l * 0.11);
    ctx.beginPath();
    ctx.moveTo(0, canvas.height);
    for (let x = 0; x <= canvas.width; x += 24) {
      const wave =
        Math.sin((x / canvas.width) * Math.PI * (1.8 + l * 0.6) + rand(l + 10) * 6) *
          (canvas.height * (0.045 - l * 0.006)) +
        Math.cos((x / canvas.width) * Math.PI * 3.1 + l) * 14;
      ctx.lineTo(x, baseY + wave);
    }
    ctx.lineTo(canvas.width, canvas.height);
    ctx.closePath();

    const alpha = 0.32 + l * 0.22;
    ctx.fillStyle = l % 2 === 0 ? `rgba(12, 20, 24, ${alpha})` : `rgba(22, 42, 42, ${alpha})`;
    ctx.fill();

    // Rim light on dune crest
    ctx.strokeStyle = l === 1 ? `${accent1}88` : `${accent2}33`;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Subtle architectural arches or geometric motif
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = accent2;
  ctx.lineWidth = 1.2;
  const ringCount = 3;
  for (let i = 0; i < ringCount; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy, discR * (1.9 + i * 0.9), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle stars
  for (let i = 0; i < 42; i++) {
    const sx = rand(i + 40) * canvas.width;
    const sy = rand(i + 90) * canvas.height * 0.55;
    const sr = 0.8 + rand(i + 130) * 1.6;
    ctx.fillStyle = `rgba(246, 236, 218, ${0.22 + rand(i + 170) * 0.5})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate Arabic prompt caption card at bottom
  const pad = 28;
  ctx.fillStyle = 'rgba(8, 12, 15, 0.58)';
  ctx.fillRect(0, canvas.height - 92, canvas.width, 92);
  ctx.fillStyle = accent1;
  ctx.fillRect(canvas.width - pad - 42, canvas.height - 76, 42, 2.5);

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#F6F2EA';
  ctx.font = `600 ${Math.round(canvas.width * 0.03)}px "IBM Plex Sans Arabic", sans-serif`;
  const clipped = prompt.length > 52 ? prompt.slice(0, 52) + '…' : prompt;
  ctx.fillText(clipped, canvas.width - pad, canvas.height - 42);

  ctx.fillStyle = 'rgba(246, 242, 234, 0.65)';
  ctx.font = `400 ${Math.round(canvas.width * 0.02)}px "IBM Plex Sans Arabic", sans-serif`;
  ctx.fillText('استوديو صدى · توليد فوري محلي', canvas.width - pad, canvas.height - 18);

  return canvas.toDataURL('image/png');
}

function loadImageWithTimeout(url: string, timeoutMs: number): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => {
      img.src = '';
      reject(new Error('timeout'));
    }, timeoutMs);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error('failed'));
    };
    img.src = url;
  });
}

export async function generateFreeImage(options: {
  prompt: string;
  aspect: AspectRatioId;
  style: ImageStyleId;
  model: 'flux' | 'flux-realism' | 'flux-anime' | 'turbo';
  enhance: boolean;
  seed?: number;
  negativePrompt?: string;
}): Promise<{ url: string; source: 'pollinations' | 'local-canvas'; usedPrompt: string }> {
  const dim = ASPECT_RATIOS.find((a) => a.id === options.aspect) ?? ASPECT_RATIOS[0];
  const fullPrompt = buildEnhancedImagePrompt(options.prompt, options.style, options.enhance);
  const seed = options.seed && options.seed > 0 ? options.seed : Math.floor(Math.random() * 999999);

  const params = new URLSearchParams({
    width: String(dim.width),
    height: String(dim.height),
    model: options.model,
    seed: String(seed),
    nologo: 'true',
  });
  if (options.negativePrompt?.trim()) {
    params.set('negative', options.negativePrompt.trim());
  }

  const remoteUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}?${params.toString()}`;

  try {
    await loadImageWithTimeout(remoteUrl, 9500);
    return { url: remoteUrl, source: 'pollinations', usedPrompt: fullPrompt };
  } catch {
    // Seamless instant local fallback so app never shows a broken image
    const localUrl = renderProceduralArtwork(options.prompt, options.aspect, options.style);
    return { url: localUrl, source: 'local-canvas', usedPrompt: fullPrompt };
  }
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:') && !(src.startsWith('/') || src.startsWith('./'))) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

/**
 * Generates an actual playable WebM/MP4 video file using Canvas + MediaRecorder
 * with smooth Ken Burns camera motion, crossfades, color tinting, and Arabic subtitles.
 */
export async function renderMotionVideo(options: {
  scenes: { imageUrl: string; caption?: string }[];
  motion: VideoMotionId;
  durationSec: number;
  aspect: AspectRatioId;
  onProgress?: (pct: number) => void;
}): Promise<{ blobUrl: string; mimeType: string; durationSec: number }> {
  const dim = ASPECT_RATIOS.find((a) => a.id === options.aspect) ?? ASPECT_RATIOS[1];
  const width = Math.min(720, dim.width);
  const height = Math.round((width / dim.width) * dim.height);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const loadedImages: HTMLImageElement[] = [];
  for (const scene of options.scenes) {
    try {
      const img = await loadImageElement(scene.imageUrl);
      loadedImages.push(img);
    } catch {
      const fallbackUrl = renderProceduralArtwork(
        scene.caption || 'مشهد من استوديو صدى',
        options.aspect,
        'cinematic'
      );
      loadedImages.push(await loadImageElement(fallbackUrl));
    }
  }

  const supportedMime =
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : 'video/mp4';

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType: MediaRecorder.isTypeSupported(supportedMime) ? supportedMime : undefined,
    videoBitsPerSecond: 2_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || 'video/webm' }));
  });

  const fps = 30;
  const totalFrames = Math.max(30, Math.round(options.durationSec * fps));
  const sceneCount = Math.max(1, loadedImages.length);
  const framesPerScene = totalFrames / sceneCount;

  const drawCoverMotion = (
    img: HTMLImageElement,
    localT: number,
    alpha: number,
    motion: VideoMotionId
  ) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    const imgRatio = img.width / img.height;
    const boxRatio = width / height;
    let drawW = width;
    let drawH = height;
    if (imgRatio > boxRatio) {
      drawH = height;
      drawW = height * imgRatio;
    } else {
      drawW = width;
      drawH = width / imgRatio;
    }

    let scale = 1.04;
    let tx = 0;
    let ty = 0;
    const easeT = localT < 0.5 ? 2 * localT * localT : 1 - Math.pow(-2 * localT + 2, 2) / 2;

    switch (motion) {
      case 'zoom-in':
        scale = 1.02 + easeT * 0.16;
        break;
      case 'zoom-out':
        scale = 1.2 - easeT * 0.16;
        break;
      case 'pan-right':
        scale = 1.14;
        tx = (easeT - 0.5) * width * 0.08;
        break;
      case 'pan-left':
        scale = 1.14;
        tx = (0.5 - easeT) * width * 0.08;
        break;
      case 'pulse':
        scale = 1.06 + Math.sin(localT * Math.PI * 2) * 0.05;
        ty = Math.cos(localT * Math.PI * 2) * 6;
        break;
    }

    ctx.translate(width / 2 + tx, height / 2 + ty);
    ctx.scale(scale, scale);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  };

  recorder.start();

  for (let frame = 0; frame < totalFrames; frame++) {
    const sceneIdx = Math.min(sceneCount - 1, Math.floor(frame / framesPerScene));
    const nextIdx = Math.min(sceneCount - 1, sceneIdx + 1);
    const localT = (frame - sceneIdx * framesPerScene) / framesPerScene;

    ctx.fillStyle = '#080B0E';
    ctx.fillRect(0, 0, width, height);

    drawCoverMotion(loadedImages[sceneIdx], localT, 1, options.motion);

    // Smooth crossfade to next scene on the last 18% of each scene
    if (sceneIdx !== nextIdx && localT > 0.82) {
      const fade = (localT - 0.82) / 0.18;
      drawCoverMotion(loadedImages[nextIdx], 0, fade, options.motion);
    }

    // Subtle cinematic vignette
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.28,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'transparent');
    vig.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Caption overlay
    const caption = options.scenes[sceneIdx]?.caption?.trim();
    if (caption) {
      ctx.save();
      const grad = ctx.createLinearGradient(0, height - 120, 0, height);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(1, 'rgba(5,8,10,0.78)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, height - 120, width, 120);

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F6F4EE';
      const fontSize = Math.max(18, Math.round(width * 0.042));
      ctx.font = `600 ${fontSize}px "IBM Plex Sans Arabic", sans-serif`;
      const shortCaption = caption.length > 56 ? caption.slice(0, 56) + '…' : caption;
      ctx.fillText(shortCaption, width / 2, height - 38);
      ctx.restore();
    }

    // Progress bar line
    ctx.fillStyle = 'rgba(26, 178, 162, 0.9)';
    ctx.fillRect(0, height - 4, width * ((frame + 1) / totalFrames), 4);

    if (frame % 3 === 0) {
      options.onProgress?.(Math.round(((frame + 1) / totalFrames) * 100));
    }
    await new Promise((r) => setTimeout(r, 1000 / fps));
  }

  recorder.stop();
  const blob = await done;
  options.onProgress?.(100);
  return {
    blobUrl: URL.createObjectURL(blob),
    mimeType: blob.type || 'video/webm',
    durationSec: options.durationSec,
  };
}

export function downloadMedia(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.target = '_blank';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
