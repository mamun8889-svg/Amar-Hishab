
## v7.9
- Context-aware ＋ (fund ctx: fund color, sheet tabs জমা/খরচ/ট্রান্সফার); fund action bar removed; nav on all pages
- Cover split: design × animation (roll/fold/slide/fade) × trigger × autoclose; p-driven rAF
- Home hero card (ring+chips+sparkline), fund page cleanup, member profile page
- Not verified on a real phone. Pending: ＋ true cross-fade, member-page ＋ preselect.

## v7.10
- সদস্য প্রোফাইল থেকে ＋ → জমা ফর্মে সদস্য প্রিসিলেক্ট (+ ctx ট্যাব)
- "মাসিক বিল দেখুন" পূর্ণ-প্রস্থ আউটলাইন বাটন; ＋ রঙ বদলে 0.2s transition
- নতুন টেস্ট t59

## v7.11
- হোমে ব্যাকআপ-পুরনো কার্ড (৭ দিনের বেশি/কখনো নয়; ✕ দিয়ে ১ দিন লুকানো)
- ঋণ: ঐচ্ছিক "ফেরতের তারিখ" (ফর্ম, টাইমলাইন, হোমে সময়সীমা লাইন); datep opt "তারিখ মুছুন"
- রিকারিং: মাসিক খরচ আগে থেকেই আছে (recur=month) — নতুন কিছু যোগ হয়নি
- টেস্ট t60

## v7.12
- Amiri 700 ও Noto Nastaliq Urdu 700 (woff2, @fontsource) app.css-এ base64 এম্বেড — অফলাইনেও বাণীর আরবি/উর্দু ফন্ট

## v7.13
- "Google Drive-এ পাঠান" (সেটিংস → ডাটা ও ব্যাকআপ) ও হোমের ব্যাকআপ কার্ডের "Drive-এ ব্যাকআপ": ফাইল তৈরি করে শেয়ার মেনু (Android.deliver share=1); টেস্ট t61
- সরাসরি এক-চাপ Drive API আপলোড করা হয়নি (OAuth + নেটিভ কোড লাগবে)

## v7.14
- সরাসরি Google Drive ব্যাকআপ (www/js/gdrive.js): OAuth ডিভাইস-কোড ফ্লো, স্কোপ drive.file, ফোল্ডার "আমার হিসাব ব্যাকআপ", সর্বশেষ ১০টি রাখে
- ক্লায়েন্ট আইডি/সিক্রেট www/js/gcfg.js-এ (গিটে যায় না; উদাহরণ gcfg.example.js) — নতুন ক্লোনে বিল্ডের আগে বসাতে হবে
- টেস্ট t62 (নকল Google সার্ভার)। আসল Google-এ (CORS সহ) যাচাই হয়নি

## v7.15
- স্বয়ংক্রিয় Drive ব্যাকআপ: অ্যাপ খোলা/ফিরে আসার সময় শেষ আপলোডের পর ৭ দিন (বা ১ দিন/বন্ধ — সেটিংস) পার হলে নিজে আপলোড; ব্যর্থ হলে চুপচাপ, পরে আবার; টেস্ট t63
- সতর্কতা: বিল্ড করা app/proj/assets/index.html-এ ক্লায়েন্ট সিক্রেট ঢোকে — কমিট করা যাবে না (GitHub push protection আটকায়)

## v7.16
- Drive অনুমতির মেয়াদ শেষ হলে (invalid_grant) সংযোগ "expired" চিহ্নিত (fid/last থাকে), হোমে "নবায়ন দরকার" কার্ড (.bkc.gdr) → কোডের পর্দা; সেটিংসে "আবার সংযুক্ত করুন"; টেস্ট t64
- সেটিংস পেজ নতুন রূপ: প্রোফাইল হিরো কার্ড (লক/Drive অবস্থা চিপ), বিভাগ-ক্যাপশন (অ্যাপ / হিসাব ও নিরাপত্তা / অন্যান্য), গ্রুপভিত্তিক রঙিন গ্রেডিয়েন্ট আইকন (.sgrp.g-<id> --gc), উন্নত সুইচ/ইনপুট/সেগমেন্ট — শুধু UI/CSS (app.css "v7.16 সেটিংস")
