const metaLine = (o: RenderOptions): string => [o.date, o.src, o.foot].filter(Boolean).join('  |  ');

/** শিরোনামকে ছোট প্রথম অংশ আর বড় বাকি অংশে ভাগ করে */
function splitTitle(title: string): [string, string] {
  const m = title.match(/^(.+?)\s*[:—|\n]\s*([\s\S]+)$/);
  if (m) return [m[1], m[2]];
  const words = title.split(/\s+/);
  if (words.length < 2) return ['', title];
  const n = Math.max(1, Math.round(words.length * 0.35));
  return [words.slice(0, n).join(' '), words.slice(n).join(' ')];
}

/** মুক্ত স্টাইল: x=0 মাঝখান, y উপর থেকে; সব মাপ ১০৮০ প্রস্থ ধরে */
function freeLayout(c: Ctx, o: RenderOptions): Layout {
  const k = o.fs / 52, q = o.sm / 100, f = o.font;
  const wt = o.bold === '700' ? 800 : 400;
  const ops: (() => void)[] = [];
  let y = 0, W = 960;
  c.textAlign = 'center';

  const line = (t: string, size: number, weight: number, font: string, color: string, lh: number, shadow = true): void => {
    const at = y + (size * lh) / 2;
    ops.push(() => { c.textAlign = 'center'; drawText(c, t, 0, at, size, weight, font, color, shadow); });
    y += size * lh;
  };
  const para = (t: string, size: number, weight: number, font: string, color: string, maxW: number, lh: number): void => {
    c.font = `${weight} ${size}px ${fontStack(font)}`;
    for (const l of wrapText(c, t, maxW)) line(l, size, weight, font, color, lh);
  };
  const pill = (t: string): void => {
    if (!t) return;
    const s = fitSize(c, t, 600, 32 * q, 700, f);
    c.font = `700 ${s}px ${fontStack(f)}`;
    const w = c.measureText(t).width + s * 1.6, h = s * 1.9, top = y;
    ops.push(() => {
      roundRect(c, -w / 2, top, w, h, h / 2); c.fillStyle = o.chip; c.fill();
      c.textAlign = 'center'; drawText(c, t, 0, top + h / 2, s, 700, f, onColor(o.chip), false);
    });
    y += h + 20;
  };
  const foot = (): void => {
    const t = metaLine(o);
    if (!t) return;
    y += 18;
    line(t, fitSize(c, t, 900, 28 * q, 400, f), 400, f, o.tc, 1.5);
  };
  const ribbon = (t: string, font: string, half: number): void => {
    if (!t) return;
    const s = fitSize(c, t, half * 2 - 120, 54 * q, 400, font), h = s * 1.75, top = y + 6, n = 34;
    ops.push(() => {
      c.beginPath();
      c.moveTo(-half, top); c.lineTo(half, top); c.lineTo(half - n, top + h / 2);
      c.lineTo(half, top + h); c.lineTo(-half, top + h); c.lineTo(-half + n, top + h / 2);
      c.closePath(); c.fillStyle = o.chip; c.fill();
      c.textAlign = 'center'; drawText(c, t, 0, top + h / 2, s, 400, font, onColor(o.chip), false);
    });
    y += h + 18;
  };

  switch (o.tpl) {
    case 'magazine': {
      const [head, rest] = splitTitle(o.cap);
      const first = head.split(/\s+/)[0] ?? '';
      const middle = head.slice(first.length).trim() || o.tag;
      if (first) line(first, fitSize(c, first, 900, 190 * k, 400, 'Galada'), 400, 'Galada', o.tc, 1.15);
      ribbon(middle, 'Tiro Bangla', 390);
      // সরু লম্বা অক্ষরের জন্য প্রস্থ চেপে আঁকা হয়
      c.font = `800 ${150 * k}px ${fontStack(f)}`;
      for (const l of wrapText(c, rest, 980)) {
        const s = Math.min(150 * k, fitSize(c, l, 1120, 150 * k, 800, f)), at = y + s * 0.56;
        ops.push(() => {
          c.save(); c.scale(0.82, 1); c.textAlign = 'center';
          drawText(c, l, 0, at, s, 800, f, o.tc); c.restore();
        });
        y += s * 1.12;
      }
      foot();
      break;
    }
    case 'ribbon': {
      const [head, rest] = splitTitle(o.cap);
      if (head) line(head, fitSize(c, head, W, 130 * k, 400, 'Galada'), 400, 'Galada', o.tc, 1.25);
      ribbon(o.tag, 'Galada', 390);
      para(rest, 120 * k, wt, f, o.tc, W, 1.12);
      foot();
      break;
    }
    case 'stack': {
      pill(o.tag);
      const rows: string[] = [];
      let cur = '';
      for (const w of o.cap.split(/\s+/).filter(Boolean)) {
        const next = cur ? `${cur} ${w}` : w;
        if (cur && next.length > 13) { rows.push(cur); cur = w; } else cur = next;
      }
      if (cur) rows.push(cur);
      rows.forEach((l, i) => {
        c.font = `${wt} 100px ${fontStack(f)}`;
        const s = Math.min(230, (900 * 100) / Math.max(1, c.measureText(l).width)) * k;
        line(l, fitSize(c, l, 1000, s, wt, f), wt, f, i % 2 ? o.chip : o.tc, 1.12);
      });
      foot();
      break;
    }
    case 'banner': {
      const s = 78 * k;
      c.font = `${wt} ${s}px ${fontStack(f)}`;
      const lines = wrapText(c, o.cap, 860);
      let max = Math.max(0, ...lines.map((l) => c.measureText(l).width + 56));
      const at = (w: number): number =>
        o.align === 'left' ? -max / 2 : o.align === 'right' ? max / 2 - w : -w / 2;
      const strip = (t: string, size: number, weight: number, bg: string, fg: string): void => {
        c.font = `${weight} ${size}px ${fontStack(f)}`;
        const w = c.measureText(t).width + 56, h = size * 1.5, top = y;
        max = Math.max(max, w);
        ops.push(() => {
          c.fillStyle = bg; c.fillRect(at(w), top, w, h);
          c.textAlign = 'left'; drawText(c, t, at(w) + 28, top + h / 2, size, weight, f, fg, false);
        });
        y += h + 10;
      };
      if (o.tag) strip(o.tag, 36 * q, 700, '#ffffff', '#14142a');
      for (const l of lines) strip(l, s, wt, o.chip, onColor(o.chip));
      const meta = metaLine(o);
      if (meta) strip(meta, fitSize(c, meta, 900, 30 * q, 400, f), 400, 'rgba(0,0,0,.65)', '#ffffff');
      W = max;
      break;
    }
    case 'seal':
    case 'hex': {
      const R = 390;
      let size = 76 * k, lines: string[] = [];
      do {
        c.font = `${wt} ${size}px ${fontStack(f)}`;
        lines = wrapText(c, o.cap, 560);
        size -= 3;
      } while (lines.length * size * 1.25 > 390 && size > 30);
      ops.push(() => {
        c.save();
        c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 30; c.fillStyle = 'rgba(14,16,30,.86)';
        c.beginPath();
        if (o.tpl === 'seal') c.arc(0, R, R, 0, Math.PI * 2);
        else {
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 3) * i;
            c.lineTo(Math.cos(a) * (R + 40), R + Math.sin(a) * (R + 40));
          }
          c.closePath();
        }
        c.fill();
        c.shadowColor = 'transparent'; c.strokeStyle = o.chip; c.lineWidth = 8; c.stroke();
        if (o.tpl === 'seal') {
          c.setLineDash([4, 18]); c.lineCap = 'round';
          c.beginPath(); c.arc(0, R, R - 26, 0, Math.PI * 2); c.stroke();
        }
        c.restore();
      });
      y = R - (lines.length * size * 1.25) / 2 - 55;
      if (o.tag) { const top = y; pill(o.tag); y = top + 80; } else y += 55;
      for (const l of lines) line(l, size, wt, f, o.tc, 1.25, false);
      if (o.date) { y += 12; line(o.date, fitSize(c, o.date, 440, 28 * q, 400, f), 400, f, o.chip, 1.5, false); }
      y = R * 2;
      W = R * 2 + 80;
      break;
    }
    case 'quote': {
      ops.push(() => { c.textAlign = 'center'; drawText(c, '“', 0, 110, 320, 700, 'Tiro Bangla', o.chip); });
      y = 190;
      para(o.cap, 80 * k, wt, f, o.tc, 880, 1.35);
      y += 30;
      const top = y;
      ops.push(() => { c.fillStyle = o.chip; c.fillRect(-60, top, 120, 6); });
      y += 24;
      const who = o.foot || o.src;
      if (who) line(`— ${who}`, fitSize(c, who, 800, 38 * q, 400, f), 400, f, o.tc, 1.6);
      break;
    }
    default: { /* frame */
      y = 70;
      pill(o.tag);
      para(o.cap, 84 * k, wt, f, o.tc, 820, 1.3);
      const rule = y + 24;
      ops.push(() => { c.fillStyle = o.chip; c.fillRect(-80, rule, 160, 6); });
      y += 52;
      if (o.body) para(o.body, 36 * q, 400, f, o.tc, 800, 1.5);
      foot();
      y += 60;
      const h = y;
      ops.push(() => {
        c.strokeStyle = o.chip;
        c.lineWidth = 4; c.strokeRect(-480, 0, 960, h);
        c.lineWidth = 2; c.strokeRect(-464, 16, 928, h - 32);
      });
    }
  }
  return { w: W, h: y, draw: () => ops.forEach((run) => run()) };
}

function paintFree(c: Ctx, o: RenderOptions): Box | null {
  const layout = freeLayout(c, o);
  if (layout.h <= 0) return null;
  const { W, H } = o;
  const anchor = TEMPLATES.find((t) => t.id === o.tpl)?.anchor ?? 0.5;
  const s = Math.min(((W / 1080) * o.ts) / 100, (H * 0.92) / layout.h, (W * 0.96) / layout.w);
  const w = layout.w * s, h = layout.h * s;
  const x = clamp(W / 2 + o.dx * W, w / 2, W - w / 2);
  const y = clamp(H * anchor - h / 2 + o.dy * H, H * 0.02, H * 0.98 - h);
  c.save(); c.translate(x, y); c.scale(s, s); layout.draw(); c.restore();
  return { x: x - w / 2, y, w, h };
}

/** কাচ ও নিচের খবর — সব তথ্যসহ নিচের প্যানেল */
function paintPanel(c: Ctx, o: RenderOptions): Box {
  const { W, H } = o;
  const k = W / 1080, m = Math.round(W * 0.03), padX = Math.round(W * 0.04), padY = Math.round(W * 0.026);
  const cardW = W - 2 * m, maxW = cardW - 2 * padX, g = 10 * k, F = fontStack(o.font), q = o.sm / 100;
  const footText = [o.src, o.foot].filter(Boolean).join('  |  ');

  const build = (fs: number) => {
    const chipF = Math.max(22 * k, fs * 0.52) * q, chipH = chipF * 1.7, gap = chipF * 0.5;
    c.font = `700 ${chipF}px ${F}`;
    const items = [{ t: o.tag, fill: true }, { t: o.date, fill: false }]
      .filter((it) => it.t)
      .map((it) => ({ ...it, w: c.measureText(it.t).width + chipF * 1.2 }));
    const chipsW = items.reduce((sum, it) => sum + it.w, 0) + gap * Math.max(0, items.length - 1);
    const ff = Math.max(20 * k, fs * 0.5) * q;
    c.font = `${o.bold} ${fs}px ${F}`;
    const head = wrapText(c, o.cap, maxW), hl = fs * 1.35;
    const bf = Math.max(24 * k, fs * 0.7) * q;
    c.font = `400 ${bf}px ${F}`;
    const body = wrapText(c, o.body, maxW), bl = bf * 1.45;
    const pf = Math.max(23 * k, fs * 0.68) * q;
    c.font = `400 ${pf}px ${F}`;
    const ind = pf * 1.1;
    const pts = o.pts.split('\n').filter((p) => p.trim()).map((p) => wrapText(c, p, maxW - ind));
    const pl = pf * 1.4, pg = pf * 0.12;
    let h = padY * 2 + head.length * hl;
    if (items.length) h += chipH + g * 0.8;
    if (body.length) h += g * 0.4 + body.length * bl;
    if (pts.length) h += g * 0.6 + pts.reduce((sum, p) => sum + p.length * pl + pg, 0);
    if (footText) h += g * 0.8 + ff * 1.4;
    return { fs, chipF, chipH, gap, items, chipsW, ff, head, hl, bf, body, bl, pf, ind, pts, pl, pg, h };
  };

  let L = build(o.fs * k);
  while (L.h > (H * o.ph) / 100 && L.fs > 22 * k) L = build(L.fs - 2);
  const cx = m, cy = clamp(H - m - L.h + o.dy * H, m, Math.max(m, H - m - L.h)), r = 34 * k;

  if (o.tpl === 'glass') {
    const snap = document.createElement('canvas');
    snap.width = W; snap.height = H;
    snap.getContext('2d')!.drawImage(c.canvas, 0, 0);
    c.save();
    c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 40 * k; c.shadowOffsetY = 10 * k;
    roundRect(c, cx, cy, cardW, L.h, r); c.fillStyle = 'rgba(0,0,0,.2)'; c.fill();
    c.restore();
    c.save();
    roundRect(c, cx, cy, cardW, L.h, r); c.clip();
    const blur = o.blur * k;
    if (typeof c.filter === 'string') {
      c.filter = `blur(${blur}px)`; c.drawImage(snap, 0, 0); c.filter = 'none';
    } else {
      // পুরোনো Safari: ছোট করে আবার বড় করলে ঝাপসা হয়
      const d = Math.max(4, blur / 2), small = document.createElement('canvas');
      small.width = Math.ceil(W / d); small.height = Math.ceil(H / d);
      small.getContext('2d')!.drawImage(snap, 0, 0, small.width, small.height);
      c.drawImage(small, 0, 0, W, H);
    }
    const a = o.op / 100, gr = c.createLinearGradient(0, cy, 0, cy + L.h);
    if (o.theme === 'light') {
      gr.addColorStop(0, `rgba(255,255,255,${a * 1.4})`); gr.addColorStop(1, `rgba(255,255,255,${a * 0.5})`);
    } else {
      gr.addColorStop(0, `rgba(12,18,44,${0.25 + a})`); gr.addColorStop(1, `rgba(12,18,44,${0.45 + a})`);
    }
    c.fillStyle = gr; c.fillRect(cx, cy, cardW, L.h);
    if (o.theme === 'light') { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(cx, cy, cardW, L.h); }
    c.restore();
    roundRect(c, cx + k, cy + k, cardW - 2 * k, L.h - 2 * k, r);
    c.lineWidth = 2.5 * k; c.strokeStyle = 'rgba(255,255,255,.45)'; c.stroke();
  } else {
    const top = Math.max(0, cy - 160 * k), lg = c.createLinearGradient(0, top, 0, H);
    lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(0.35, 'rgba(0,0,0,.7)'); lg.addColorStop(1, 'rgba(0,0,0,.92)');
    c.fillStyle = lg; c.fillRect(0, top, W, H - top);
  }

  const tx = o.align === 'left' ? cx + padX : o.align === 'right' ? cx + cardW - padX : W / 2;
  let y = cy + padY;
  c.save();
  c.textBaseline = 'middle';
  if (L.items.length) {
    let bx = o.align === 'left' ? cx + padX : o.align === 'right' ? cx + cardW - padX - L.chipsW : W / 2 - L.chipsW / 2;
    c.font = `700 ${L.chipF}px ${F}`; c.textAlign = 'center';
    for (const it of L.items) {
      roundRect(c, bx, y, it.w, L.chipH, L.chipH / 2);
      if (it.fill) { c.fillStyle = o.chip; c.fill(); c.fillStyle = onColor(o.chip); }
      else { c.lineWidth = 2 * k; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke(); c.fillStyle = '#fff'; }
      c.fillText(it.t, bx + it.w / 2, y + L.chipH / 2);
      bx += it.w + L.gap;
    }
    y += L.chipH + g * 0.8;
  }
  c.textAlign = o.align; c.fillStyle = o.tc;
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 8 * k; c.shadowOffsetY = 2 * k;
  c.font = `${o.bold} ${L.fs}px ${F}`;
  for (const t of L.head) { c.fillText(t, tx, y + L.hl / 2); y += L.hl; }
  if (L.body.length) {
    y += g * 0.4; c.font = `400 ${L.bf}px ${F}`;
    for (const t of L.body) { c.fillText(t, tx, y + L.bl / 2); y += L.bl; }
  }
  if (L.pts.length) {
    y += g * 0.6; c.textAlign = 'left'; c.font = `400 ${L.pf}px ${F}`;
    for (const point of L.pts) {
      c.fillStyle = o.chip; c.beginPath(); c.arc(cx + padX + L.pf * 0.25, y + L.pl / 2, L.pf * 0.18, 0, Math.PI * 2); c.fill();
      c.fillStyle = o.tc;
      for (const t of point) { c.fillText(t, cx + padX + L.ind, y + L.pl / 2); y += L.pl; }
      y += L.pg;
    }
  }
  if (footText) {
    y += g * 0.8; c.font = `400 ${L.ff}px ${F}`; c.fillStyle = '#fff'; c.textAlign = o.align;
    c.fillText(footText, tx, y + L.ff * 0.7, maxW);
  }
  c.restore();
  return { x: cx, y: cy, w: cardW, h: L.h };
}

interface PaintResult { box: Box | null; pan: { x: number; y: number }; }

/** পুরো পোস্ট আঁকা: ছবি → ফিল্টার → গাঢ় ভাব → স্টাইল */
function paintPost(c: Ctx, o: RenderOptions, img: HTMLImageElement | null): PaintResult {
  const { W, H } = o;
  const pan = { x: 0, y: 0 };
  c.clearRect(0, 0, W, H);
  if (img) {
    const sc = (Math.max(W / img.width, H / img.height) * o.zm) / 100;
    const dw = img.width * sc, dh = img.height * sc;
    pan.x = dw - W; pan.y = dh - H;
    c.drawImage(img, -pan.x / 2 - (o.ox / 100) * (pan.x / 2), -pan.y / 2 - (o.oy / 100) * (pan.y / 2), dw, dh);
  } else drawSky(c, W, H);
  applyFilter(c, o.filter, W, H);
  if (o.dim) { c.fillStyle = `rgba(0,0,0,${o.dim / 100})`; c.fillRect(0, 0, W, H); }
  const box = o.tpl === 'glass' || o.tpl === 'lower' ? paintPanel(c, o) : paintFree(c, o);
  return { box, pan };
}
