const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const $$ = <T extends Element = HTMLElement>(sel: string): T[] => Array.from(document.querySelectorAll<T>(sel));

const store = new Store();
const cv = $<HTMLCanvasElement>('cv');
const ctx = cv.getContext('2d')!;
const app = {
  img: null as HTMLImageElement | null,
  box: null as Box | null,
  pan: { x: 0, y: 0 },
  tool: 'style' as ToolId | null,
  field: 'cap' as TextKey,
  snapshot: null as Settings | null,
};

function toast(message: string): void {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  window.clearTimeout(Number(el.dataset.timer));
  el.dataset.timer = String(window.setTimeout(() => el.classList.remove('show'), 2200));
}

function renderOptions(over: Partial<Settings> = {}): RenderOptions {
  const s = { ...store.data, ...over };
  const [W, H] = s.size.split(',').map(Number);
  for (const { key } of FIELDS) s[key] = s[key].trim();
  return { ...s, W, H };
}

async function loadFonts(o: RenderOptions): Promise<void> {
  const sample = FIELDS.map((f) => o[f.key]).join('') + 'আ০১২“';
  const families = [o.font, 'Galada', 'Tiro Bangla'];
  await Promise.all(
    families.flatMap((f) => [400, 700, 800].map((w) => document.fonts.load(`${w} 40px "${f}"`, sample))),
  ).catch(() => {});
}

let renderToken = 0;
async function render(): Promise<void> {
  const mine = ++renderToken;
  await loadFonts(renderOptions());
  if (mine !== renderToken) return;
  const o = renderOptions();
  if (cv.width !== o.W || cv.height !== o.H) { cv.width = o.W; cv.height = o.H; }
  const result = paintPost(ctx, o, app.img);
  app.box = result.box;
  app.pan = result.pan;
}

let frame = 0;
function schedule(): void {
  if (!frame) frame = requestAnimationFrame(() => { frame = 0; void render(); });
}

let thumbTimer = 0;
/** স্টাইল ও ফিল্টারের ছোট প্রিভিউ */
function refreshThumbs(): void {
  window.clearTimeout(thumbTimer);
  thumbTimer = window.setTimeout(async () => {
    const big = document.createElement('canvas');
    big.width = big.height = 540;
    const c = big.getContext('2d')!;
    c.scale(0.5, 0.5);
    const base: Partial<Settings> = { size: '1080,1080', dx: 0, dy: 0, ts: 100, fs: 52, sm: 100, zm: 100, ox: 0, oy: 0 };
    const draw = async (target: HTMLCanvasElement, over: Partial<Settings>): Promise<void> => {
      const o = renderOptions({ ...base, ...over });
      await loadFonts(o);
      // কাচের ঝাপসা অংশ পুরো মাপে আঁকতে হয়, তাই আলাদা ক্যানভাস থেকে ছোট করা হয়
      const full = document.createElement('canvas');
      full.width = o.W; full.height = o.H;
      paintPost(full.getContext('2d')!, o, app.img);
      target.getContext('2d')!.drawImage(full, 0, 0, target.width, target.height);
    };
    for (const t of TEMPLATES) await draw($(`tpl-${t.id}`).querySelector('canvas')!, { ...t.preset, tpl: t.id });
    for (const f of FILTERS) await draw($(`flt-${f.id}`).querySelector('canvas')!, { filter: f.id });
  }, 300);
}

function syncUI(): void {
  const s = store.data;
  document.documentElement.dataset.ui = s.ui;
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = s.ui === 'dark' ? '#0e0e11' : '#ffffff';
  const press = (el: Element, on: boolean): void => {
    el.classList.toggle('on', on);
    el.setAttribute('aria-pressed', String(on));
  };
  for (const el of $$<HTMLInputElement>('input[type=range][data-k]')) el.value = String(s[el.dataset.k as keyof Settings]);
  for (const group of $$('[data-k]:not(input)')) {
    const value = String(s[group.dataset.k as keyof Settings]);
    group.querySelectorAll<HTMLButtonElement>('button').forEach((b) => press(b, b.dataset.val === value));
    const picker = group.querySelector<HTMLInputElement>('input[type=color]');
    if (picker) picker.value = value;
  }
  for (const el of $$('[data-v]')) {
    const key = el.dataset.v as keyof Settings;
    el.textContent = toBn(s[key] as number) + (key === 'fs' || key === 'blur' ? '' : '%');
  }
  $$('[data-tpl]').forEach((b) => press(b, b.dataset.tpl === s.tpl));
  $$('[data-filter]').forEach((b) => press(b, b.dataset.filter === s.filter));
  $$('[data-font]').forEach((b) => press(b, b.dataset.font === s.font));
  $$('[data-f]').forEach((b) => press(b, b.dataset.f === app.field));

  const edit = $<HTMLTextAreaElement>('edit');
  const field = FIELDS.find((f) => f.key === app.field)!;
  if (document.activeElement !== edit || edit.dataset.f !== app.field) edit.value = s[app.field];
  edit.dataset.f = app.field;
  edit.placeholder = field.hint;
  edit.setAttribute('aria-label', field.name);

  $<HTMLButtonElement>('undo').disabled = !store.canUndo;
  $<HTMLButtonElement>('redo').disabled = !store.canRedo;
  $('pick').hidden = app.img !== null;
  $('panelOnly').hidden = s.tpl !== 'glass';
}

/** পরিবর্তন করে সাথে সাথে পর্দা হালনাগাদ */
function change(patch: Partial<Settings>, commit = true): void {
  store.set(patch);
  if (commit) store.commit();
  syncUI();
  schedule();
}

function openTool(tool: ToolId | null): void {
  app.tool = tool;
  app.snapshot = tool ? { ...store.data } : null;
  for (const pane of $$('.pane')) pane.classList.toggle('on', pane.id === `p-${tool}`);
  for (const b of $$('[data-tool]')) {
    const on = b.dataset.tool === tool;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  $('title').textContent = tool ? TOOL_TITLES[tool] : 'প্রিভিউ';
  $('done').hidden = tool === null;
  $('drawer').scrollTop = 0;
}

function chooser(parent: HTMLElement, cls: string, html: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.innerHTML = html;
  b.addEventListener('click', onClick);
  parent.appendChild(b);
  return b;
}

function buildChoosers(): void {
  const thumb = (name: string): string => `<canvas width="200" height="200" aria-hidden="true"></canvas><span>${name}</span>`;
  for (const t of TEMPLATES) {
    const b = chooser($('tpls'), 'tpl', thumb(t.name), () => change({ tpl: t.id, ...t.preset, dx: 0, dy: 0 }));
    b.id = `tpl-${t.id}`; b.dataset.tpl = t.id;
  }
  for (const f of FILTERS) {
    const b = chooser($('filters'), 'tpl', thumb(f.name), () => change({ filter: f.id }));
    b.id = `flt-${f.id}`; b.dataset.filter = f.id;
  }
  for (const f of FONTS) {
    const b = chooser($('fonts'), 'fb', 'বাংলা', () => change({ font: f }));
    b.dataset.font = f; b.style.fontFamily = fontStack(f); b.setAttribute('aria-label', f);
  }
  for (const f of FIELDS) {
    const b = chooser($('fields'), 'chip', f.name, () => { app.field = f.key; syncUI(); $('edit').focus(); });
    b.dataset.f = f.key;
  }
}
