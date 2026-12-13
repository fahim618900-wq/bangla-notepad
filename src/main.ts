function usePhoto(file: Blob, fresh: boolean): void {
  const url = URL.createObjectURL(file);
  const im = new Image();
  im.onload = () => {
    app.img = im;
    URL.revokeObjectURL(url);
    if (fresh) { change({ zm: 100, ox: 0, oy: 0 }); photoDb.save(file); }
    else { syncUI(); schedule(); }
    refreshThumbs();
  };
  im.onerror = () => { URL.revokeObjectURL(url); toast('এই ছবিটি খোলা গেল না'); };
  im.src = url;
}

function bindEvents(): void {
  const on = (id: string, fn: () => void): void => $(id).addEventListener('click', fn);
  const refresh = (): void => { syncUI(); schedule(); refreshThumbs(); };

  $$<HTMLButtonElement>('[data-tool]').forEach((b) =>
    b.addEventListener('click', () => openTool(b.dataset.tool as ToolId)));

  for (const el of $$<HTMLInputElement>('input[type=range][data-k]')) {
    const key = el.dataset.k as keyof Settings;
    el.addEventListener('input', () => change({ [key]: Number(el.value) }, false));
    el.addEventListener('change', () => { store.commit(); syncUI(); });
  }
  for (const group of $$('[data-k]:not(input)')) {
    const key = group.dataset.k as keyof Settings | 'preset';
    group.addEventListener('click', (e) => {
      const value = (e.target as Element).closest('button')?.dataset.val;
      if (value === undefined) return;
      change(key === 'preset' ? PANEL_PRESETS[value] : { [key]: value });
    });
    group.querySelector<HTMLInputElement>('input[type=color]')?.addEventListener('input', (e) =>
      change({ [key]: (e.target as HTMLInputElement).value }));
  }

  const edit = $<HTMLTextAreaElement>('edit');
  edit.addEventListener('input', () => change({ [app.field]: edit.value }, false));
  edit.addEventListener('change', () => { store.commit(); syncUI(); refreshThumbs(); });

  for (const id of ['file', 'camera']) {
    const input = $<HTMLInputElement>(id);
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (file) usePhoto(file, true);
      input.value = '';
    });
  }
  on('pick', () => $('file').click());
  on('gallery', () => $('file').click());
  on('shoot', () => $('camera').click());
  on('nophoto', () => { app.img = null; photoDb.clear(); refresh(); });

  on('undo', () => { store.undo(); refresh(); });
  on('redo', () => { store.redo(); refresh(); });
  on('reset', () => {
    change({ ...DEFAULTS, date: todayBn(), ui: store.data.ui });
    refreshThumbs();
    toast('প্রথম অবস্থায় ফিরেছে — আনডু চাপলে আগেরটা পাবেন');
  });
  on('today', () => { app.field = 'date'; change({ date: todayBn() }); });
  on('mode', () => change({ ui: store.data.ui === 'dark' ? 'light' : 'dark' }, false));
  on('mode', () => store.persist());

  on('ok', () => { edit.blur(); store.commit(); openTool(null); });
  on('cancel', () => {
    edit.blur();
    if (app.snapshot) { change({ ...app.snapshot, ui: store.data.ui }); refreshThumbs(); }
    openTool(null);
  });
  on('dl', () => void download());
  on('sh', () => void share());
  on('help', () => $<HTMLDialogElement>('guide').showModal());

  document.addEventListener('paste', (e) => { const f = e.clipboardData?.files[0]; if (f?.type.startsWith('image/')) usePhoto(f, true); });
  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    const f = e.dataTransfer?.files[0];
    if (f?.type.startsWith('image/')) usePhoto(f, true);
  });
}

async function start(): Promise<void> {
  setupCloudUI();
  buildChoosers();
  bindEvents();
  setupGestures();
  openTool('style');
  syncUI();
  await render();
  refreshThumbs();
  const saved = await photoDb.load();
  if (saved) usePhoto(saved, false);
  void document.fonts.ready.then(() => { schedule(); refreshThumbs(); });
  // অ্যাপ হিসেবে ইনস্টল ও অফলাইন — শুধু ওয়েবে হোস্ট করলে কাজ করে
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    const link = document.createElement('link');
    link.rel = 'manifest'; link.href = 'manifest.webmanifest';
    document.head.appendChild(link);
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

void start();
