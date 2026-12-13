# বাংলা নোটপ্যাড / নিউজ পোস্ট স্টুডিও

## ব্যবহার
`dist/index.html` ফোনের Chrome-এ খুলে লোকালভাবে ব্যবহার করা যায়। ক্লাউড অ্যাকাউন্ট ও ডিজাইন সিঙ্কের জন্য Vercel-এ হোস্ট করতে হবে।

## Vercel + MongoDB Atlas সেটআপ
1. MongoDB Atlas-এ একটি আলাদা Database User তৈরি করুন। শুধু `readWrite` অনুমতি দিন এবং ডেটাবেজ হিসেবে `bangla_notepad` ব্যবহার করুন।
2. Atlas-এর Network Access-এ Vercel-এর জন্য নিরাপদ নেটওয়ার্ক অ্যাক্সেস কনফিগার করুন। প্রয়োজন ছাড়া সবার জন্য `0.0.0.0/0` খুলবেন না।
3. Vercel Project → Settings → Environment Variables-এ যোগ করুন:
   - `MONGODB_URI`: Atlas-এর নতুন connection string
   - `MONGODB_DB`: `bangla_notepad`
   - `SESSION_SECRET`: অন্তত ৩২ অক্ষরের একটি দীর্ঘ, র‍্যান্ডম গোপন মান
4. নতুন Environment Variables যোগ করার পর Vercel-এ Redeploy করুন।

**গুরুত্বপূর্ণ:** MongoDB URI ও SESSION_SECRET কখনো GitHub কোড, HTML, TypeScript বা প্রকাশ্য ফাইলে রাখবেন না। Atlas Admin ব্যবহারকারীকে অ্যাপের সংযোগে ব্যবহার করবেন না।

## অ্যাকাউন্ট ও ডিজাইন
- ইমেইল ও পাসওয়ার্ড দিয়ে অ্যাকাউন্ট তৈরি / লগইন।
- HTTP-only session cookie; পাসওয়ার্ড scrypt দিয়ে hash করা হয়।
- প্রত্যেক ব্যবহারকারী শুধু নিজের ডিজাইন দেখতে, খুলতে, আপডেট করতে ও মুছতে পারবেন।
- ডিজাইনের সেটিংস ও নির্বাচিত ছবি MongoDB-তে থাকে। ছবি সর্বোচ্চ ৩ MB।
- প্রতি অ্যাকাউন্টে সর্বশেষ ৫০টি ডিজাইন তালিকায় দেখানো হয়।

## Build
```sh
npm install
npm run check
npm run build
```

## ফাইলের কাজ
| ফাইল | কাজ |
|---|---|
| `api/[...path].js` | লগইন, অ্যাকাউন্ট ও ডিজাইন API |
| `src/cloud.ts` | ক্লাউড অ্যাকাউন্ট UI |
| `src/state.ts` | লোকাল সেভ, undo/redo ও ডিজাইন restore |
| `src/config.ts` | স্টাইল, ফন্ট, ফিল্টার, ডিফল্ট লেখা |
| `src/templates.ts` | পোস্ট টেমপ্লেট আঁকা |
| `src/canvas.ts` | ক্যানভাস ও ফিল্টার |
| `src/ui.ts`, `src/main.ts` | UI ও ইভেন্ট |
| `src/gestures.ts` | স্পর্শ নিয়ন্ত্রণ |
| `src/export.ts` | ডাউনলোড ও শেয়ার |
| `src/index.html`, `src/styles.css` | পেজ ও ডিজাইন |
