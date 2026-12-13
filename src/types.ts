type TemplateId =
  | 'glass' | 'magazine' | 'ribbon' | 'stack' | 'banner'
  | 'seal' | 'hex' | 'frame' | 'quote' | 'lower';
type FilterId = 'none' | 'warm' | 'cool' | 'mono' | 'sepia' | 'bright';
type ToolId = 'style' | 'text' | 'font' | 'color' | 'glass' | 'filter' | 'image';
type TextKey = 'cap' | 'tag' | 'body' | 'pts' | 'date' | 'src' | 'foot';
type Align = 'left' | 'center' | 'right';

interface Settings extends Record<TextKey, string> {
  tpl: TemplateId;
  filter: FilterId;
  font: string;
  bold: '400' | '700';
  align: Align;
  tc: string;
  chip: string;
  theme: 'light' | 'dark';
  size: string;
  fmt: 'png' | 'jpg';
  ui: 'light' | 'dark';
  fs: number; sm: number; ts: number; ph: number;
  blur: number; op: number; dim: number;
  zm: number; ox: number; oy: number;
  dx: number; dy: number;
}

interface RenderOptions extends Settings { W: number; H: number; }
interface Box { x: number; y: number; w: number; h: number; }
interface Layout { w: number; h: number; draw(): void; }

interface Template {
  id: TemplateId;
  name: string;
  /** লেখাটি ক্যানভাসের কোন উচ্চতায় বসবে (০–১) */
  anchor: number;
  preset: Partial<Settings>;
}

type Ctx = CanvasRenderingContext2D;
