# আমার হিসাব — সোর্স কোড (v4.8)

পুরনো সরল ভার্সন `main` ব্রাঞ্চে আছে। এই ব্রাঞ্চে (`source-v4.7`) সর্বশেষ পূর্ণ সোর্স।

## গঠন
- `app/www/` — অ্যাপের ওয়েব অংশ (HTML/CSS/JavaScript ES-modules): `js/app.js` (মূল), `notes.js`, `report.js` (PDF/Excel), `xlsx.js`, `fm.js` (মসজিদ/মাদ্রাসা/ওয়াইফাই ফান্ড), `prefs.js`, `data.js` (Firebase/লোকাল) ইত্যাদি।
- `app/proj/` — apktool প্রজেক্ট (অ্যান্ড্রয়েড শেল: smali কোড, manifest, রিসোর্স; অ্যালার্ম, স্নুজ, রিংটোন, উইজেট)।
- `app/build.py` — esbuild দিয়ে `www` কে এক ফাইল `index_apk.html` বানায়।
- `app/mkapk.sh <versionCode> <versionName>` — ওই ফাইল `proj/assets/index.html`-এ বসিয়ে apktool দিয়ে APK বানায় ও সাইন করে। (apktool.jar ও uber-apk-signer লাগবে; স্ক্রিপ্টের `SH=` পাথ নিজের মেশিন অনুযায়ী বদলান।)
- `app/tests/` — Playwright টেস্ট (`node t30.cjs`), লোকাল মোডে চলে (`__AH_FORCE_LOCAL`)।
- `app/PROGRESS.md`, `app/APP_OVERVIEW.md` — কাজের ইতিহাস ও অ্যাপের বর্ণনা।

## সীমাবদ্ধতা
- অ্যালার্ম রিংটোন/স্নুজ কোড ফোনে পুরোপুরি যাচাই হয়নি।
- মসজিদ অ্যাপের সাথে এই অ্যাপ কখনো মেশানো যাবে না।
- `www/js/config.js`-এ Firebase ওয়েব কনফিগ আছে (এটি ক্লায়েন্ট-সাইড কী, গোপন নয়; সুরক্ষা `firestore.rules` দিয়ে)।
