const fontStack = (f: string): string => `"${f}","Noto Sans Bengali",sans-serif`;

/** রঙের উপর কোন লেখার রং স্পষ্ট হবে */
function onColor(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lum = ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;
  return lum > 150 ? '#14142a' : '#ffffff';
}

function roundRect(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function wrapText(c: Ctx, value: string, maxW: number): string[] {
  const out: string[] = [];
  const segmenter = new Intl.Segmenter('bn', { granularity: 'grapheme' });
  for (const para of value.split('\n')) {
    if (!para.trim()) continue;
    let line = '';
    for (const word of para.trim().split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (c.measureText(next).width <= maxW) { line = next; continue; }
      if (line) out.push(line);
      // খুব লম্বা শব্দ ভাঙতে হলে যুক্তাক্ষর অক্ষত রাখা হয়
      let chunk = '';
      for (const { segment } of segmenter.segment(word)) {
        if (chunk && c.measureText(chunk + segment).width > maxW) { out.push(chunk); chunk = segment; }
        else chunk += segment;
      }
      line = chunk;
    }
    if (line) out.push(line);
  }
  return out;
}

function fitSize(c: Ctx, value: string, maxW: number, size: number, weight: number, font: string): number {
  c.font = `${weight} ${size}px ${fontStack(font)}`;
  const width = c.measureText(value).width;
  return width > maxW ? (size * maxW) / width : size;
}

function drawText(
  c: Ctx, value: string, x: number, y: number, size: number,
  weight: number, font: string, color: string, shadow = true,
): void {
  c.save();
  c.font = `${weight} ${size}px ${fontStack(font)}`;
  c.fillStyle = color;
  c.textBaseline = 'middle';
  if (shadow) { c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 12; c.shadowOffsetY = 3; }
  c.fillText(value, x, y);
  c.restore();
}

/** ছবি না থাকলে রাতের আকাশ (প্রতিবার একই রকম আঁকা হয়) */
function drawSky(c: Ctx, W: number, H: number): void {
  const g = c.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, '#070b24'); g.addColorStop(0.55, '#252a6b'); g.addColorStop(1, '#8a4f7d');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  let seed = 7;
  const rand = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#fff';
  for (let i = 0; i < 220; i++) {
    c.globalAlpha = 0.2 + rand() * 0.8;
    c.beginPath(); c.arc(rand() * W, rand() * H, rand() * 2.2 + 0.4, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 7; i++) {
    const x = rand() * W, y = rand() * H * 0.55, len = 90 + rand() * 190;
    const tail = c.createLinearGradient(x, y, x + len, y - len * 0.6);
    tail.addColorStop(0, 'rgba(255,255,255,.95)'); tail.addColorStop(1, 'rgba(255,255,255,0)');
    c.strokeStyle = tail; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y - len * 0.6); c.stroke();
  }
}

/** ব্লেন্ড মোড দিয়ে ফিল্টার — সব ব্রাউজারে একই ফল দেয় */
function applyFilter(c: Ctx, id: FilterId, W: number, H: number): void {
  const layer = (mode: GlobalCompositeOperation, color: string): void => {
    c.globalCompositeOperation = mode; c.fillStyle = color; c.fillRect(0, 0, W, H);
  };
  c.save();
  if (id === 'warm') layer('soft-light', 'rgba(255,150,40,.65)');
  if (id === 'cool') layer('soft-light', 'rgba(40,130,255,.65)');
  if (id === 'mono') layer('saturation', '#808080');
  if (id === 'sepia') { layer('saturation', '#808080'); layer('color', 'rgba(150,105,55,.55)'); }
  if (id === 'bright') layer('screen', 'rgba(255,255,255,.18)');
  c.restore();
}
