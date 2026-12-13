const FONTS = [
  'Noto Sans Bengali', 'Hind Siliguri', 'Anek Bangla', 'Baloo Da 2', 'Mukta',
  'Atma', 'Noto Serif Bengali', 'Tiro Bangla', 'Mina', 'Galada',
] as const;

/* প্রতিটি স্টাইল বেছে নিলে তার মানানসই ফন্ট ও রং বসে */
const TEMPLATES: readonly Template[] = [
  { id: 'glass', name: 'কাচ', anchor: 1, preset: { font: 'Noto Sans Bengali', chip: '#ffd23f', tc: '#ffffff', dim: 0 } },
  { id: 'magazine', name: 'ম্যাগাজিন', anchor: 0.5, preset: { font: 'Anek Bangla', chip: '#ffffff', tc: '#ffffff', dim: 20 } },
  { id: 'ribbon', name: 'রিবন', anchor: 0.5, preset: { font: 'Anek Bangla', chip: '#ffd23f', tc: '#ffffff', dim: 25 } },
  { id: 'stack', name: 'স্ট্যাক', anchor: 0.5, preset: { font: 'Anek Bangla', chip: '#ffd23f', tc: '#ffffff', dim: 30 } },
  { id: 'banner', name: 'ব্যানার', anchor: 0.72, preset: { font: 'Hind Siliguri', chip: '#e5383b', tc: '#ffffff', dim: 10 } },
  { id: 'seal', name: 'সিল', anchor: 0.5, preset: { font: 'Baloo Da 2', chip: '#ffd23f', tc: '#ffffff', dim: 15 } },
  { id: 'hex', name: 'ষড়ভুজ', anchor: 0.5, preset: { font: 'Anek Bangla', chip: '#4fd1ff', tc: '#ffffff', dim: 15 } },
  { id: 'frame', name: 'ফ্রেম', anchor: 0.5, preset: { font: 'Noto Serif Bengali', chip: '#ffffff', tc: '#ffffff', dim: 35 } },
  { id: 'quote', name: 'উক্তি', anchor: 0.5, preset: { font: 'Tiro Bangla', chip: '#ffd23f', tc: '#ffffff', dim: 45 } },
  { id: 'lower', name: 'নিচের খবর', anchor: 1, preset: { font: 'Hind Siliguri', chip: '#ffd23f', tc: '#ffffff', dim: 0 } },
];

const FILTERS: readonly { id: FilterId; name: string }[] = [
  { id: 'none', name: 'আসল' }, { id: 'warm', name: 'উষ্ণ' }, { id: 'cool', name: 'শীতল' },
  { id: 'mono', name: 'সাদাকালো' }, { id: 'sepia', name: 'পুরোনো' }, { id: 'bright', name: 'উজ্জ্বল' },
];

const FIELDS: readonly { key: TextKey; name: string; hint: string }[] = [
  { key: 'cap', name: 'শিরোনাম', hint: 'খবরের শিরোনাম লিখুন' },
  { key: 'tag', name: 'ট্যাগ', hint: 'যেমন: সর্বশেষ' },
  { key: 'body', name: 'বিস্তারিত', hint: 'দুই-তিন লাইনে বিস্তারিত' },
  { key: 'pts', name: 'পয়েন্ট', hint: 'প্রতি লাইনে একটি পয়েন্ট' },
  { key: 'date', name: 'তারিখ', hint: 'ফাঁকা রাখলে দেখাবে না' },
  { key: 'src', name: 'সূত্র', hint: 'যেমন: সূত্র: NASA' },
  { key: 'foot', name: 'পেজের নাম', hint: 'আপনার পেজের নাম' },
];

const TOOL_TITLES: Record<ToolId, string> = {
  style: 'স্টাইল', text: 'লেখা', font: 'ফন্ট', color: 'রং',
  glass: 'প্রভাব', filter: 'ফিল্টার', image: 'ছবি ও মাপ',
};

const PANEL_PRESETS: Record<string, Partial<Settings>> = {
  s: { fs: 46, sm: 90, ph: 26 },
  m: { fs: 52, sm: 100, ph: 32 },
  l: { fs: 58, sm: 115, ph: 42 },
};

const DEFAULTS: Readonly<Settings> = {
  tag: 'বিজ্ঞান', date: '', cap: 'জেমিনিড উল্কাবৃষ্টি: বছরের সেরা উল্কা-প্রদর্শনী',
  body: 'পৃথিবী ফেথন গ্রহাণুর ফেলে যাওয়া ধুলিকণার মধ্য দিয়ে যাওয়ার সময় আকাশে উজ্জ্বল উল্কার দাগ দেখা যায়।',
  pts: 'সর্বোচ্চ সক্রিয়তা: ১৩–১৪ ডিসেম্বর\nচলবে ২০ ডিসেম্বর পর্যন্ত',
  src: 'সূত্র: NASA, EarthSky', foot: '',
  tpl: 'glass', filter: 'none', font: 'Noto Sans Bengali', bold: '700', align: 'left',
  tc: '#ffffff', chip: '#ffd23f', theme: 'light', size: '1080,1080', fmt: 'png', ui: 'light',
  fs: 52, sm: 100, ts: 100, ph: 32, blur: 24, op: 20, dim: 0,
  zm: 100, ox: 0, oy: 0, dx: 0, dy: 0,
};
