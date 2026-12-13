# নিউজ পোস্ট স্টুডিও (TypeScript)

## সাথে সাথে ব্যবহার
`dist/index.html` ফাইলটি ফোনের Chrome-এ খুলুন। বানানোর কিছু নেই।
(ফন্ট লোড হতে প্রথমবার ইন্টারনেট লাগে।)

## অ্যাপ হিসেবে ইনস্টল (ঐচ্ছিক)
`dist` ফোল্ডারের সব ফাইল কোনো https হোস্টিং-এ (যেমন GitHub Pages, Netlify) তুলুন।
তারপর Chrome মেনু → "Add to Home screen"।

## কোড বদলাতে
    npm install
    npm run build

| ফাইল | কাজ |
|---|---|
| src/config.ts | স্টাইল, ফন্ট, ফিল্টার, ডিফল্ট লেখা |
| src/templates.ts | প্রতিটি স্টাইল আঁকা |
| src/canvas.ts | আঁকার সহায়ক ফাংশন ও ফিল্টার |
| src/state.ts | সেভ, আনডু/রিডু, ছবি মনে রাখা |
| src/ui.ts, main.ts | বোতাম ও প্যানেল |
| src/gestures.ts | আঙুলের নিয়ন্ত্রণ |
| src/export.ts | ডাউনলোড ও শেয়ার |
| src/index.html, styles.css | পাতার গঠন ও সাজ |
