/** ক্যানভাসে আঙুলের কাজ: টানা, দুই আঙুলে জুম, দুইবার চাপ */
function setupGestures(): void {
  type Point = { x: number; y: number };
  const pointers = new Map<number, Point>();
  let drag: { from: Point; onText: boolean; moved: boolean; dx: number; dy: number; ox: number; oy: number } | null = null;
  let pinch: { dist: number; zm: number } | null = null;
  let lastTap = 0;

  const toCanvas = (e: PointerEvent): Point => {
    const r = cv.getBoundingClientRect(), s = cv.width / r.width;
    return { x: (e.clientX - r.left) * s, y: (e.clientY - r.top) * s };
  };
  const spread = (): number => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  };

  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId);
    const p = toCanvas(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 2) { pinch = { dist: spread(), zm: store.data.zm }; drag = null; return; }
    const box = app.box, s = store.data;
    const onText = !!box && p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h;
    let { dx, dy } = s;
    // দৃশ্যমান অবস্থান থেকেই টানা শুরু হয়, তাই কিনারায় আটকে থাকে না
    if (onText && box) {
      if (s.tpl === 'glass' || s.tpl === 'lower') {
        dy = (box.y - (cv.height - Math.round(cv.width * 0.03) - box.h)) / cv.height;
      } else {
        const anchor = TEMPLATES.find((t) => t.id === s.tpl)!.anchor;
        dx = (box.x + box.w / 2) / cv.width - 0.5;
        dy = (box.y + box.h / 2) / cv.height - anchor;
      }
    }
    drag = { from: p, onText, moved: false, dx, dy, ox: s.ox, oy: s.oy };
  });

  cv.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const p = toCanvas(e);
    pointers.set(e.pointerId, p);
    if (pinch && pointers.size === 2) {
      change({ zm: Math.round(clamp((pinch.zm * spread()) / pinch.dist, 100, 250)) }, false);
      return;
    }
    if (!drag) return;
    const mx = p.x - drag.from.x, my = p.y - drag.from.y;
    if (!drag.moved && Math.hypot(mx, my) < 12) return;
    drag.moved = true;
    if (drag.onText) change({ dx: drag.dx + mx / cv.width, dy: drag.dy + my / cv.height }, false);
    else if (app.img) {
      const patch: Partial<Settings> = {};
      if (app.pan.x > 1) patch.ox = Math.round(clamp(drag.ox - (mx * 200) / app.pan.x, -100, 100));
      if (app.pan.y > 1) patch.oy = Math.round(clamp(drag.oy - (my * 200) / app.pan.y, -100, 100));
      change(patch, false);
    }
  });

  const end = (e: PointerEvent): void => {
    if (drag && !drag.moved && e.type === 'pointerup') {
      if (Date.now() - lastTap < 350) {
        if (drag.onText) { if (app.tool !== 'text') openTool('text'); syncUI(); $('edit').focus(); }
        else $('file').click();
        lastTap = 0;
      } else lastTap = Date.now();
    }
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    drag = null;
    store.commit();
    syncUI();
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);

  cv.addEventListener('keydown', (e) => {
    const step: Record<string, [number, number]> = {
      ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02],
    };
    const move = step[e.key];
    if (!move) return;
    e.preventDefault();
    change({ dx: clamp(store.data.dx + move[0], -0.5, 0.5), dy: clamp(store.data.dy + move[1], -0.9, 0.9) });
  });
}
