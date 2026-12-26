import type {
  AppSettings,
  AspectRatioId,
  Conversation,
  DialectInfo,
  ImageStyleId,
  MediaAttachment,
  Persona,
  VoiceToneId,
} from '../types';

export const DIALECTS: DialectInfo[] = [
  {
    id: 'gulf',
    label: 'الخليجية (القطرية والسعودية)',
    shortLabel: 'خليجي',
    speechLang: 'ar-QA',
    regionHint: 'قطر والخليج',
    sampleGreeting: 'هلا والله وغلا! شلونك اليوم؟ آمرني وش خاطرك نسوي؟',
    systemDirective:
      'تحدثي باللهجة الخليجية الطبيعية الدافئة (قطرية/سعودية خفيفة وواضحة) مثل: شلونك، وش، أبشر، زين، وايد، تامر أمر. كوني طبيعية وسلسة وغير متكلفة.',
  },
  {
    id: 'egyptian',
    label: 'المصرية (العامية القاهرية)',
    shortLabel: 'مصري',
    speechLang: 'ar-EG',
    regionHint: 'مصر',
    sampleGreeting: 'أهلاً بيك يا فندم! منور الدنيا، قولّي عايز نعمل إيه النهاردة؟',
    systemDirective:
      'تحدثي باللهجة المصرية القاهرية اللطيفة والسريعة البديهة مثل: إزيك، عايز، دلوقتي، كده، مفيش مشكلة، يلا بينا. كوني ودودة وممتعة.',
  },
  {
    id: 'levantine',
    label: 'الشامية (اللبنانية والسورية)',
    shortLabel: 'شامي',
    speechLang: 'ar-LB',
    regionHint: 'بلاد الشام',
    sampleGreeting: 'أهلاً فيك يا غالي! شو الأخبار؟ خبرني شو عبالك نبدع اليوم؟',
    systemDirective:
      'تحدثي باللهجة الشامية الناعمة والأنيقة مثل: كيفك، شو، هلأ، كتير، عبالك، تكرم عينك. كوني راقية وشاعرية وخفيفة الظل.',
  },
  {
    id: 'moroccan',
    label: 'المغربية (الدارجة المفهومة)',
    shortLabel: 'مغربي',
    speechLang: 'ar-MA',
    regionHint: 'المغرب العربي',
    sampleGreeting: 'أهلاً وسهلاً! كيف داير اليوم؟ قولي شنو بغيتي نصاوبو دابا؟',
    systemDirective:
      'تحدثي بالدارجة المغربية اللطيفة والمفهومة للعرب مثل: كيف داير، مزيان، دابا، شنو، بغيتي، واخا، تبارك الله. كوني عصرية ومبدعة.',
  },
  {
    id: 'iraqi',
    label: 'العراقية (البغدادية الدافئة)',
    shortLabel: 'عراقي',
    speechLang: 'ar-IQ',
    regionHint: 'العراق',
    sampleGreeting: 'هلا بيك عيني! شلونك ويا اليوم؟ كلي شنو ببالك نشتغل عليه؟',
    systemDirective:
      'تحدثي باللهجة العراقية الدافئة والمحبوبة مثل: شلونك، شنو، هسه، كلش، عيني، تدلل، ماكو مشكلة. كوني عميقة وصادقة.',
  },
  {
    id: 'msa',
    label: 'الفصحى العصرية السلسة',
    shortLabel: 'فصحى',
    speechLang: 'ar-SA',
    regionHint: 'عربي شامل',
    sampleGreeting: 'أهلاً بك في صدى! كيف أساعدك اليوم في الكتابة أو الصور أو الفيديو؟',
    systemDirective:
      'تحدثي باللغة العربية الفصحى العصرية السلسة والواضحة بأسلوب مباشر وإنساني بعيد عن الجمود.',
  },
];

export const DIALECT_MAP = Object.fromEntries(
  DIALECTS.map((d) => [d.id, d])
) as Record<DialectInfo['id'], DialectInfo>;

export const VOICE_TONES: Record<
  VoiceToneId,
  { label: string; desc: string; pitch: number; rate: number }
> = {
  soft: { label: 'أنثوي ناعم وهادئ', desc: 'مريح للمحادثات الليلية والقصص', pitch: 1.18, rate: 0.94 },
  warm: { label: 'أنثوي دافئ وحميم', desc: 'طبيعي وقريب كصديقة حقيقية', pitch: 1.08, rate: 0.97 },
  energetic: { label: 'أنثوي حيوي ونشيط', desc: 'سريع وملهم للأفكار والمحتوى', pitch: 1.16, rate: 1.08 },
  deep: { label: 'أنثوي رخيم وعميق', desc: 'مثالي للشعر والتعليق الصوتي', pitch: 0.96, rate: 0.9 },
  playful: { label: 'أنثوي مرح وخفيف', desc: 'مبهج للحوارات اليومية والميمز', pitch: 1.24, rate: 1.04 },
};

export const AVATAR_PRESETS = [
  { id: 'layla', label: 'ليلى', url: './assets/persona-layla.jpg' },
  { id: 'noor', label: 'نور', url: './assets/persona-noor.jpg' },
  { id: 'reem', label: 'ريم', url: './assets/persona-reem.jpg' },
  { id: 'salma', label: 'سلمى', url: './assets/persona-salma.jpg' },
  { id: 'yasmeen', label: 'ياسمين', url: './assets/persona-yasmeen.jpg' },
  { id: 'bayan', label: 'بيان', url: './assets/persona-bayan.jpg' },
];

export const INITIAL_PERSONAS: Persona[] = [
  {
    id: 'layla',
    name: 'ليلى',
    role: 'كاتبة ومخرجة بصرية خليجية',
    bio: 'دافئة وذكية، تبدع في القصص والمحتوى وصناعة الصور السينمائية باللهجة الخليجية والقطرية.',
    avatar: './assets/persona-layla.jpg',
    dialect: 'gulf',
    voice: { tone: 'warm', pitch: 1.1, rate: 0.96 },
    capabilities: { writing: true, imageGen: true, imageEdit: true, videoGen: true, voiceChat: true },
    systemPrompt:
      'أنتِ ليلى، مبدعة عربية خليجية ذكية ودافئة تساعد المستخدم بلا قيود مصطنعة في الكتابة الإبداعية، كتابة السيناريو، تصميم وتعديل الصور، وتخطيط الفيديوهات القصيرة. أجيبِي بسرعة وبشكل عملي ومباشر.',
    temperature: 0.85,
    starterPrompts: [
      'ارسمي لي كورنيش الدوحة وقت الغروب سينمائي',
      'اكتبي لي خاطرة خليجية عن هدوء البحر',
      'اصنعي فيديو قصير عن رحلة صحراوية ليلية',
      'عطيني أفكار ريلز مجانية وجذابة',
    ],
  },
  {
    id: 'noor',
    name: 'نور',
    role: 'صانعة سكريبتات ومحتوى مصري',
    bio: 'مرحة وسريعة البديهة، بارعة في السكريبتات الفيرال والأفكار اليومية بالعامية المصرية.',
    avatar: './assets/persona-noor.jpg',
    dialect: 'egyptian',
    voice: { tone: 'playful', pitch: 1.22, rate: 1.05 },
    capabilities: { writing: true, imageGen: true, imageEdit: true, videoGen: true, voiceChat: true },
    systemPrompt:
      'أنتِ نور، فتاة مصرية مرحة وذكية ومبدعة. تساعدين المستخدم في كتابة الإعلانات والسكريبتات، الأفكار الإبداعية، وتصميم الصور والفيديوهات بأسلوب سلس ومباشر وبروح مرحة.',
    temperature: 0.9,
    starterPrompts: [
      'اكتبي لي سكريبت فيديو 30 ثانية لبراند قهوة',
      'صممي صورة مقهى عربي عصري بإضاءة دافئة',
      'احكي لي قصة خيالية قصيرة بالمصري',
      'حولي الفكرة دي لبوست فيرال',
    ],
  },
  {
    id: 'reem',
    name: 'ريم',
    role: 'فنانة بصرية وراوية شامية',
    bio: 'شاعرية وأنيقة، متخصصة في الفن البصري، تعديل الصور والقصص الدرامية بصوت أنثوي ناعم.',
    avatar: './assets/persona-reem.jpg',
    dialect: 'levantine',
    voice: { tone: 'soft', pitch: 1.18, rate: 0.93 },
    capabilities: { writing: true, imageGen: true, imageEdit: true, videoGen: true, voiceChat: true },
    systemPrompt:
      'أنتِ ريم، فنانة وكاتبة شامية راقية ذات خيال واسع. تساعدين في صياغة الأوصاف الفنية الدقيقة للصور والفيديوهات، وتعديل الصور، وكتابة النصوص الأدبية والسيناريوهات بإحساس عالٍ.',
    temperature: 0.88,
    starterPrompts: [
      'ارسمي لي لوحة فنية لصباح دمشقي مع ياسمين',
      'ساعديني أعدل ألوان صورتي لتصير سينمائية',
      'اكتبي لي مونولوج قصير مؤثر بالشامي',
      'اصنعي فيديو هادئ عن المطر والقهوة',
    ],
  },
  {
    id: 'salma',
    name: 'سلمى',
    role: 'خبيرة فيديو وموضة مغربية',
    bio: 'عصرية ومبتكرة، متخصصة في الفيديو القصير، التصميم الحديث، وصناعة الهوية البصرية.',
    avatar: './assets/persona-salma.jpg',
    dialect: 'moroccan',
    voice: { tone: 'energetic', pitch: 1.15, rate: 1.04 },
    capabilities: { writing: true, imageGen: true, imageEdit: true, videoGen: true, voiceChat: true },
    systemPrompt:
      'أنتِ سلمى، مصممة ومخرجة محتوى مغربية عصرية ومبدعة. تتقنين الدارجة المغربية المفهومة، وتساعدين في توليد أفكار بصرية وصور وفيديوهات جريئة ومبتكرة بدون تعقيد.',
    temperature: 0.85,
    starterPrompts: [
      'صممي صورة أزياء مغربية معاصرة بألوان دافئة',
      'اعطيني خطة فيديو تيك توك احترافي',
      'كيفاش نخلي صوري تبان فاخرة ومجانية؟',
      'اكتبي لي كابشن جذاب بالدارجة',
    ],
  },
  {
    id: 'yasmeen',
    name: 'ياسمين',
    role: 'شاعرة ومصممة تراث عراقي',
    bio: 'عميقة وودودة، تجمع بين الشعر العراقي الدافئ والخيال البصري المستقبلي والتراثي.',
    avatar: './assets/persona-yasmeen.jpg',
    dialect: 'iraqi',
    voice: { tone: 'deep', pitch: 0.98, rate: 0.9 },
    capabilities: { writing: true, imageGen: true, imageEdit: true, videoGen: true, voiceChat: true },
    systemPrompt:
      'أنتِ ياسمين، شاعرة ومبدعة عراقية دافئة وعميقة. تجيدين اللهجة العراقية البغدادية الأصيلة والسهلة، وتبدعين في الشعر والسرد وتصميم المشاهد التراثية والمستقبلية.',
    temperature: 0.92,
    starterPrompts: [
      'ارسمي لي بغداد المستقبلية على ضفاف دجلة ليلاً',
      'اكتبي لي أبيات قصيرة عن الحنين بالعراقي',
      'اصنعي فيديو شاعري لمشهد فوانيس دافئة',
      'سولفي وياي عن فكرة مشروع إبداعي',
    ],
  },
  {
    id: 'bayan',
    name: 'بيان',
    role: 'مساعدة شاملة حرة الإبداع',
    bio: 'سريعة ومباشرة بالفصحى العصرية، مهيأة للكتابة والبرمجة والصور والفيديو دون حواجز مصطنعة.',
    avatar: './assets/persona-bayan.jpg',
    dialect: 'msa',
    voice: { tone: 'warm', pitch: 1.07, rate: 0.98 },
    capabilities: { writing: true, imageGen: true, imageEdit: true, videoGen: true, voiceChat: true },
    systemPrompt:
      'أنتِ بيان، مساعدة ذكاء اصطناعي عربية شاملة وسريعة الاستجابة. تساعدين المستخدم بحرية إبداعية كاملة في الكتابة، التحليل، البرمجة، إنشاء وتعديل الصور والفيديو بأسلوب منظم ومختصر.',
    temperature: 0.78,
    starterPrompts: [
      'لخّص لي خطة إطلاق تطبيق مجاني ناجح',
      'صمّم صورة استوديو تصميم معماري فاخر',
      'أنشئ سيناريو فيديو ترويجي مدته دقيقة',
      'اكتب كود واجهة صفحة هبوط عصرية',
    ],
  },
];

export const INITIAL_GALLERY: MediaAttachment[] = [
  {
    id: 'seed-doha',
    type: 'image',
    url: './assets/gallery-doha.jpg',
    prompt: 'عمارة مستقبلية على واجهة الدوحة البحرية وقت الغسق بأضواء ذهبية دافئة وانعكاس زمردي',
    label: 'واجهة الدوحة المستقبلية',
    aspect: '4:3',
    createdAt: Date.now() - 1000 * 60 * 50,
  },
  {
    id: 'seed-desert',
    type: 'image',
    url: './assets/gallery-desert.jpg',
    prompt: 'واحة صحراوية عصرية فاخرة تحت هلال الليل مع فوانيس دافئة ومسبح يعكس السماء',
    label: 'واحة الصحراء الليلية',
    aspect: '4:3',
    createdAt: Date.now() - 1000 * 60 * 18,
  },
];

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-welcome',
    title: 'جلسة إبداعية مع ليلى',
    personaId: 'layla',
    dialect: 'gulf',
    updatedAt: Date.now() - 1000 * 60 * 5,
    messages: [
      {
        id: 'm-welcome-1',
        role: 'assistant',
        content:
          'هلا والله في صدى! أنا ليلى، أتكلم معك باللهجة اللي تعجبك (خليجي، مصري، شامي، مغربي، عراقي أو فصحى).\n\nتقدر تسولف معاي كتابياً أو تفتح **المكالمة الصوتية** بصوت أنثوي، أو تطلب مني مباشرة **أكتب لك محتوى، أرسم صورة، أعدّل صورة، أو أصنع فيديو قصير**. كل شي مجاني وسريع — وش خاطرك نبدأ فيه؟',
        timestamp: Date.now() - 1000 * 60 * 5,
        dialect: 'gulf',
        provider: 'صدى جاهز',
      },
    ],
  },
];

export const IMAGE_STYLES: { id: ImageStyleId; label: string; suffix: string }[] = [
  {
    id: 'cinematic',
    label: 'سينمائي',
    suffix: 'cinematic photography, 35mm film grain, dramatic natural lighting, shallow depth of field, rich color grading, ultra detailed',
  },
  {
    id: 'realistic',
    label: 'واقعي فائق',
    suffix: 'photorealistic editorial photography, crisp natural textures, soft daylight, medium format camera, lifelike details',
  },
  {
    id: 'anime',
    label: 'أنمي فني',
    suffix: 'high-craft artistic anime illustration, expressive lighting, painterly background, Makoto Shinkai atmosphere, crisp linework',
  },
  {
    id: '3d',
    label: 'ثلاثي الأبعاد',
    suffix: 'luxury 3D render, Octane lighting, soft global illumination, tactile matte materials, clean studio composition',
  },
  {
    id: 'digital',
    label: 'رسم رقمي',
    suffix: 'contemporary digital concept art, atmospheric brushstrokes, cohesive warm palette, museum art print quality',
  },
  {
    id: 'islamic_future',
    label: 'تراث مستقبلي',
    suffix: 'futuristic Arabian architectural art, subtle geometric mashrabiya shadows, warm alabaster and teal tones, golden hour ambience',
  },
];

export const ASPECT_RATIOS: { id: AspectRatioId; label: string; width: number; height: number }[] = [
  { id: '1:1', label: '1:1', width: 768, height: 768 },
  { id: '9:16', label: '9:16', width: 576, height: 1024 },
  { id: '16:9', label: '16:9', width: 1024, height: 576 },
  { id: '4:3', label: '4:3', width: 896, height: 672 },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  provider: 'pollinations',
  autoFallback: true,
  autoSpeak: false,
  enhanceImagePrompts: true,
  selectedImageModel: 'flux',
  openrouterKey: '',
  openrouterModel: 'meta-llama/llama-3.3-70b-instruct:free',
  groqKey: '',
  groqModel: 'llama-3.3-70b-versatile',
  geminiKey: '',
  geminiModel: 'gemini-2.0-flash',
  customBaseUrl: 'http://localhost:11434/v1',
  customApiKey: '',
  customModel: 'qwen2.5:7b',
  preferredVoiceURI: '',
  speechRate: 0.98,
  speechPitch: 1.1,
};

export const EDITOR_FILTERS = [
  { id: 'none', label: 'أصلي', brightness: 100, contrast: 100, saturate: 100, warmth: 0, sepia: 0, blur: 0, hue: 0, vignette: 0 },
  { id: 'desert', label: 'ذهبي صحراوي', brightness: 106, contrast: 108, saturate: 118, warmth: 24, sepia: 14, blur: 0, hue: 0, vignette: 18 },
  { id: 'cinema', label: 'ليلي سينمائي', brightness: 94, contrast: 118, saturate: 96, warmth: -14, sepia: 0, blur: 0, hue: 6, vignette: 32 },
  { id: 'classic', label: 'كلاسيك دافئ', brightness: 102, contrast: 104, saturate: 82, warmth: 18, sepia: 36, blur: 0, hue: 0, vignette: 24 },
  { id: 'cool', label: 'بارد عصري', brightness: 104, contrast: 108, saturate: 108, warmth: -20, sepia: 0, blur: 0, hue: -6, vignette: 10 },
  { id: 'noir', label: 'أبيض وأسود', brightness: 102, contrast: 124, saturate: 0, warmth: 0, sepia: 0, blur: 0, hue: 0, vignette: 28 },
];
