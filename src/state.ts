const STORE_KEY = 'newsStudio2';

const todayBn = (): string =>
  new Date().toLocaleDateString('bn-BD', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const toBn = (n: number): string => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** সেটিংস, সেভ, আর আনডু/রিডু */
class Store {
  data: Settings = { ...DEFAULTS, date: todayBn() };
  private past: string[] = [];
  private future: string[] = [];
  private last = '';

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null');
      if (saved) Object.assign(this.data, saved, { date: todayBn() });
    } catch { /* স্টোরেজ বন্ধ থাকলে ডিফল্ট চলবে */ }
    this.last = JSON.stringify(this.data);
  }

  set(patch: Partial<Settings>): void { Object.assign(this.data, patch); }

  /** একটি কাজ শেষ হলে ডাকা হয় — ইতিহাসে এক ধাপ যোগ হয় */
  commit(): void {
    const now = JSON.stringify(this.data);
    if (now === this.last) return;
    this.past.push(this.last);
    if (this.past.length > 60) this.past.shift();
    this.future = [];
    this.last = now;
    this.persist();
  }

  get canUndo(): boolean { return this.past.length > 0; }
  get canRedo(): boolean { return this.future.length > 0; }
  undo(): void { this.move(this.past, this.future); }
  redo(): void { this.move(this.future, this.past); }

  private move(from: string[], to: string[]): void {
    const snap = from.pop();
    if (snap === undefined) return;
    to.push(this.last);
    this.last = snap;
    const ui = this.data.ui;
    this.data = { ...(JSON.parse(snap) as Settings), ui };
    this.persist();
  }

  load(snapshot: Settings): void {
    this.data = { ...snapshot };
    this.past = [];
    this.future = [];
    this.last = JSON.stringify(this.data);
    this.persist();
  }

  persist(): void {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(this.data)); } catch { /* উপেক্ষা */ }
  }
}

/** বেছে নেওয়া ছবিটি IndexedDB-তে রাখে, যাতে আবার খুললে থাকে */
const photoDb = {
  run<T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open('newsStudio', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('photo');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const req = job(open.result.transaction('photo', mode).objectStore('photo'));
        req.onsuccess = () => { resolve(req.result); open.result.close(); };
        req.onerror = () => reject(req.error);
      };
    });
  },
  save(file: Blob): void { this.run('readwrite', (s) => s.put(file, 'last')).catch(() => {}); },
  load(): Promise<Blob | undefined> {
    return this.run<Blob | undefined>('readonly', (s) => s.get('last')).catch(() => undefined);
  },
  clear(): void { this.run('readwrite', (s) => s.delete('last')).catch(() => {}); },
};
