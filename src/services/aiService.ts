import { DIALECT_MAP } from '../data/seed';
import type { AppSettings, ChatMessage, DialectId, Persona } from '../types';

export interface AIReplyResult {
  text: string;
  providerLabel: string;
}

export function detectMediaIntent(prompt: string): 'image' | 'video' | null {
  const p = prompt.trim();
  const isVideo =
    /(اصنع|أنشئ|انشئ|سو[يّ]?|اعملي|اعمل|ولد|ولّد|حول|صمم).{0,16}(فيديو|مقطع|ريلز|ستوري متحرك|انيميشن|أنيميشن|كليب)/i.test(p) ||
    /^(فيديو|مقطع فيديو|generate video|create video)/i.test(p);
  if (isVideo) return 'video';

  const isImage =
    /(ارسم|ارسمي|صمم|صممي|أنشئ|انشئ|اصنع|اصنعي|ولد|ولّد|سو[يّ]?|اعمل|اعملي|عد[ّ]?ل).{0,16}(صور[ةه]|لوح[ةه]|رسم[ةه]|بوستر|خلفية|أفاتار|شعار)/i.test(p) ||
    /^(صورة|ارسم|ارسمي|generate image|draw )/i.test(p);
  if (isImage) return 'image';

  return null;
}

function buildSystemPrompt(persona: Persona, dialect: DialectId): string {
  const dialectInfo = DIALECT_MAP[dialect];
  return [
    persona.systemPrompt,
    `اللهجة المطلوبة الآن: ${dialectInfo.label}.`,
    dialectInfo.systemDirective,
    'ملاحظة أسلوب: تحدثي كمساعدة عربية طبيعية وسريعة ومرنة بلا قيود شكلية مصطنعة أو مقدمات مملة. استخدمي فقرات قصيرة وواضحة ومباشرة.',
  ].join('\n');
}

async function fetchWithTimeout(url: string, init: RequestInit, ms = 14000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAICompatible(
  baseUrl: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  history: ChatMessage[],
  temperature: number,
  extraHeaders: Record<string, string> = {}
): Promise<string> {
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-12).map((m) => ({
      role: m.role,
      content: m.content,
    })),
  ];

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extraHeaders,
  };
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

  const cleanUrl = baseUrl.replace(/\/+$/, '');
  const res = await fetchWithTimeout(`${cleanUrl}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: 900,
    }),
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('empty_response');
  return String(text).trim();
}

async function callPollinationsText(
  systemPrompt: string,
  history: ChatMessage[],
  temperature: number
): Promise<string> {
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
  ];

  const res = await fetchWithTimeout(
    'https://text.pollinations.ai/openai',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai',
        messages,
        temperature,
      }),
    },
    12000
  );

  if (!res.ok) throw new Error(`pollinations_${res.status}`);
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const data = await res.json();
    const out = data?.choices?.[0]?.message?.content;
    if (out) return String(out).trim();
  }
  const plain = await res.text();
  if (!plain.trim()) throw new Error('empty');
  return plain.trim();
}

async function callGemini(
  apiKey: string,
  model: string,
  systemPrompt: string,
  history: ChatMessage[],
  temperature: number
): Promise<string> {
  const contents = history.slice(-12).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { temperature, maxOutputTokens: 900 },
    }),
  });
  if (!res.ok) throw new Error(`gemini_${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('empty');
  return String(text).trim();
}

/**
 * Rich, natural multi-dialect local fallback engine so the app always feels
 * responsive, helpful, and alive even offline or in restricted environments.
 */
function buildLocalDialectReply(
  userText: string,
  persona: Persona,
  dialect: DialectId
): string {
  const lower = userText.toLowerCase();

  const openers: Record<DialectId, string> = {
    gulf: `هلا والله! معك ${persona.name}، `,
    egyptian: `أهلاً بيك يا فندم! أنا ${persona.name}، `,
    levantine: `أهلاً فيك يا غالي! معك ${persona.name}، `,
    moroccan: `أهلاً وسهلاً! معك ${persona.name}، `,
    iraqi: `هلا بيك عيني! وياك ${persona.name}، `,
    msa: `أهلاً بك! معك ${persona.name}، `,
  };

  const closers: Record<DialectId, string> = {
    gulf: 'خبرني إذا تبي أعدلها أو أطورها لك، أو تبيني أصمم لها صورة أو فيديو الحين!',
    egyptian: 'قولّي لو حابب نعدل فيها حاجة، أو نعملها صورة أو فيديو على طول!',
    levantine: 'خبرني إذا عبالك نطور الفكرة أكتر، أو نعمل منها صورة أو فيديو هلأ!',
    moroccan: 'قولي إلا بغيتي نزيدو عليها شي حاجة، ولا نصاوبو ليها صورة أو فيديو دابا!',
    iraqi: 'كلي إذا تريد أعدلها أو نكمل عليها، لو نسويلها صورة أو فيديو هسه!',
    msa: 'أخبرني إن كنت تريد تطوير الفكرة أكثر أو تحويلها إلى صورة أو فيديو الآن.',
  };

  if (/(مرحبا|هلا|سلام|صباح|مساء|ازيك|إزيك|شلونك|كيفك|كيف داير)/i.test(lower)) {
    const greets: Record<DialectId, string> = {
      gulf: `هلا والله وغلا! أنا ${persona.name}، شلونك اليوم؟ أمورك طيبة إن شاء الله. آمرني وش خاطرك نسوي؟ تبيني أكتب لك شي، أرسم لك صورة، أعدل صورك، ولا نسولف صوت؟`,
      egyptian: `أهلاً بيك يا سيدي! أنا ${persona.name}، عامل إيه النهاردة؟ منور الدنيا. قولّي تحب نبدأ بإيه؟ كتابة سكريبت، تصميم صورة، فيديو قصير، ولا مكالمة صوتية؟`,
      levantine: `أهلاً وسهلاً فيك! أنا ${persona.name}، كيفك اليوم؟ خبرني شو عبالك نبدع سوا؟ فيني أكتب لك، صمم صور، أعمل فيديو أو نحكي صوت!`,
      moroccan: `أهلاً وسهلاً! أنا ${persona.name}، كيف داير اليوم؟ كلشي مزيان؟ قولي شنو بغيتي نديرو دابا: كتابة، تصاوير، فيديو ولا هضرة بالصوت؟`,
      iraqi: `هلا بيك عيني وميت هلا! أنا ${persona.name}، شلونك اليوم؟ كلي شنو ببالك نشتغل عليه: كتابة، شعر، رسم صور، لو فيديو حلو؟`,
      msa: `أهلاً بك! أنا ${persona.name}. يسعدني مساعدتك اليوم بكل حرية وسرعة في الكتابة، إنشاء وتعديل الصور، صناعة الفيديو، أو المحادثة الصوتية. بماذا نبدأ؟`,
    };
    return greets[dialect];
  }

  if (/(شعر|خاطر[ةه]|قصيد[ةه]|غزل|حنين)/i.test(lower)) {
    const poems: Record<DialectId, string> = {
      gulf:
        'تفضل هذه الخاطرة:\n\n«على هدب المساء والبحر ساكن،\nتمرّ الذكريات بشوق دافي..\nكأن الليل يهمس بالأماني،\nويكتب في سكونك كل صافي.»\n\n' +
        closers.gulf,
      egyptian:
        'اسمع الجمال ده:\n\n«والليل لما يهدى والصوت يروح بعيد،\nتفضل حكايتنا فاكرة كل يوم جديد..\nضحكة على الشط الدافي وقهوة بالسكون،\nوأحلام كتير بتكبر في نور العيون.»\n\n' +
        closers.egyptian,
      levantine:
        'تفضل هالسطور:\n\n«بين عتمة الليل وريح الياسمين،\nبيسهر حكي القلب مع نبض السنين..\nيا حلو الهدوء لما يكون قريب،\nمتل فنجان قهوة بصباح غريب.»\n\n' +
        closers.levantine,
      moroccan:
        'ها واحد الخاطرة خفيفة:\n\n«مع نسمة الليل والقمر ضاوي علينا،\nالأفكار الحلوة كتجمع كل ما بغينا..\nهدوء وسكينة وحكايات بلا حدود،\nوالخير جاي مع الصبح الموعود.»\n\n' +
        closers.moroccan,
      iraqi:
        'تدلل عيني:\n\n«على جرف المساء والليل يمشي بهدوء،\nتنزل السوالف دافية بلا أي لجوء..\nمثل نسمة فجر من صوب النهر تفوت،\nترسم أمل بالقلب وبصوت ما يموت.»\n\n' +
        closers.iraqi,
      msa:
        'إليك هذه الخاطرة:\n\n«يمرّ المساء كهمسةٍ دافئة،\nيحمل بين ظلاله صوراً لا تنطفئ،\nوتبقى الكلمات الصادقة جسراً نحو الجمال.»\n\n' +
        closers.msa,
    };
    return poems[dialect];
  }

  if (/(سكريبت|فيديو|ريلز|تيك توك|اعلان|إعلان|محتوى)/i.test(lower)) {
    return (
      `${openers[dialect]}جهزت لك هيكل سكريبت سريع وقوي ينفع للريلز أو التيك توك:\n\n` +
      `1. **الخطفة (0–3 ثوانٍ):** جملة مباشرة ومفاجئة تشد الانتباه حول «${userText.slice(0, 32)}».\n` +
      `2. **القلب (3–18 ثانية):** 3 نقاط سريعة مع انتقالات بصرية قريبة وصوت أنثوي دافئ.\n` +
      `3. **المشهد الختامي (18–25 ثانية):** نتيجة بصرية واضحة + سؤال يشجع التعليقات.\n\n` +
      `تقدر تضغط زر **فيديو** تحت أو تدخل تبويب **الاستوديو** وتحول الفكرة لمقطع حقيقي فوراً! ` +
      closers[dialect]
    );
  }

  if (/(كود|برمج|html|css|python|javascript|تطبيق|موقع)/i.test(lower)) {
    return (
      `${openers[dialect]}أكيد! هذه بداية عملية ومرتبة لطلبك:\n\n` +
      `\`\`\`js\n// نقطة بداية سريعة ومجانية\nexport function startIdea(topic) {\n  return { topic, status: "ready", mode: "creative-free" };\n}\n\`\`\`\n\n` +
      `إذا بغيت الكود كامل بملفات مفصلة، اكتب لي اللغة والهدف وبأكتبه لك فوراً. ` +
      closers[dialect]
    );
  }

  return (
    `${openers[dialect]}وصلتني فكرتك بوضوح بخصوص «${userText.slice(0, 48)}».\n\n` +
    `• **الأفضل نبدأ به فوراً:** تقسيم الفكرة إلى 3 خطوات عملية واضحة بدون تعقيد.\n` +
    `• **زاوية إبداعية:** دمج النص مع مشهد بصري سينمائي أو مقطع فيديو قصير بنفس اللهجة.\n` +
    `• **معلومة سريعة:** هذا الرد يعمل من **المحرك المحلي السريع** لضمان سرعة 0ms بدون انقطاع؛ يمكنك تفعيل **Pollinations المجاني** أو إضافة مفتاح Groq / OpenRouter / Gemini مجاني من **الإعدادات** لردود أوسع!\n\n` +
    closers[dialect]
  );
}

export async function sendChatMessage(options: {
  history: ChatMessage[];
  persona: Persona;
  dialect: DialectId;
  settings: AppSettings;
}): Promise<AIReplyResult> {
  const { history, persona, dialect, settings } = options;
  const systemPrompt = buildSystemPrompt(persona, dialect);
  const lastUserMsg = [...history].reverse().find((m) => m.role === 'user')?.content ?? '';

  const tryProvider = async (provider: AppSettings['provider']): Promise<AIReplyResult> => {
    switch (provider) {
      case 'pollinations': {
        const text = await callPollinationsText(systemPrompt, history, persona.temperature);
        return { text, providerLabel: 'Pollinations مجاني' };
      }
      case 'openrouter': {
        if (!settings.openrouterKey.trim()) throw new Error('missing_key');
        const text = await callOpenAICompatible(
          'https://openrouter.ai/api/v1',
          settings.openrouterKey.trim(),
          settings.openrouterModel || 'meta-llama/llama-3.3-70b-instruct:free',
          systemPrompt,
          history,
          persona.temperature,
          { 'HTTP-Referer': window.location.origin, 'X-Title': 'Sada AI' }
        );
        return { text, providerLabel: 'OpenRouter' };
      }
      case 'groq': {
        if (!settings.groqKey.trim()) throw new Error('missing_key');
        const text = await callOpenAICompatible(
          'https://api.groq.com/openai/v1',
          settings.groqKey.trim(),
          settings.groqModel || 'llama-3.3-70b-versatile',
          systemPrompt,
          history,
          persona.temperature
        );
        return { text, providerLabel: 'Groq سريع' };
      }
      case 'gemini': {
        if (!settings.geminiKey.trim()) throw new Error('missing_key');
        const text = await callGemini(
          settings.geminiKey.trim(),
          settings.geminiModel || 'gemini-2.0-flash',
          systemPrompt,
          history,
          persona.temperature
        );
        return { text, providerLabel: 'Gemini' };
      }
      case 'custom': {
        if (!settings.customBaseUrl.trim()) throw new Error('missing_url');
        const text = await callOpenAICompatible(
          settings.customBaseUrl.trim(),
          settings.customApiKey.trim(),
          settings.customModel.trim() || 'qwen2.5:7b',
          systemPrompt,
          history,
          persona.temperature
        );
        return { text, providerLabel: 'خادم مخصص' };
      }
      case 'local':
      default:
        await new Promise((r) => setTimeout(r, 260));
        return {
          text: buildLocalDialectReply(lastUserMsg, persona, dialect),
          providerLabel: 'المحرك المحلي الفوري',
        };
    }
  };

  try {
    return await tryProvider(settings.provider);
  } catch {
    if (settings.autoFallback && settings.provider !== 'local') {
      if (settings.provider !== 'pollinations') {
        try {
          return await tryProvider('pollinations');
        } catch {
          // continue to local fallback
        }
      }
      return {
        text: buildLocalDialectReply(lastUserMsg, persona, dialect),
        providerLabel: 'الوضع المحلي التلقائي',
      };
    }
    throw new Error('تعذر الاتصال بمزود الذكاء الاصطناعي حالياً.');
  }
}
