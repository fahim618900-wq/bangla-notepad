async function makeFile(): Promise<File> {
  await render();
  const jpg = store.data.fmt === 'jpg';
  const type = jpg ? 'image/jpeg' : 'image/png';
  const blob = await new Promise<Blob | null>((done) => cv.toBlob(done, type, 0.95));
  if (!blob) throw new Error('ছবি তৈরি হয়নি');
  return new File([blob], `news-post-${Date.now()}.${jpg ? 'jpg' : 'png'}`, { type });
}

async function download(): Promise<void> {
  try {
    const file = await makeFile();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('✓ ছবি ডাউনলোড হচ্ছে');
  } catch {
    toast('ডাউনলোড করা গেল না, আবার চেষ্টা করুন');
  }
}

async function share(): Promise<void> {
  try {
    const file = await makeFile();
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else toast('এই ব্রাউজারে শেয়ার নেই, ডাউনলোড করুন');
  } catch (e) {
    if ((e as Error).name !== 'AbortError') toast('শেয়ার করা গেল না');
  }
}
