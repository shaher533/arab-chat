# النشر على Vercel — عرب شات

الخطوات دي بتطلّع نسخة ويب شغالة على لينك، وبعدها نبني الـAPK على نفس اللينك.

---

## ١) المتغيرات المطلوبة (أسماء فقط — القيم من عندك)

حطها في Vercel من: **Project → Settings → Environment Variables** (لكل البيئات: Production و Preview و Development).

| الاسم | لازم يكون | من فين تجيبه |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | نعم | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | نعم | Supabase → Project Settings → API → anon public key |
| `NEXT_PUBLIC_LIVEKIT_URL` | نعم | LiveKit Cloud → Settings → Keys → wss://...livekit.cloud |
| `LIVEKIT_API_KEY` | نعم | LiveKit Cloud → Settings → Keys |
| `LIVEKIT_API_SECRET` | نعم | LiveKit Cloud → Settings → Keys |

ملاحظات:
- اللي بيبدأ بـ `NEXT_PUBLIC_` بيوصل للمتصفح (عادي وآمن للمفاتيح العامة بس: anon key و wss URL).
- `LIVEKIT_API_SECRET` سرّي — سيرفر فقط، وممنوع يتكتب في أي شات أو ملف داخل الريبو.
- المشروع بيقبل كمان `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` بدل `ANON_KEY` لو مشروعك الجديد بيستخدم الاسم ده.
- مفيش أي متغير تاني مطلوب. مفيش Service Role في الكود.

## ٢) قاعدة البيانات (مرة واحدة)

لو لسه ما شغّلتش ملفات `supabase/` على مشروع Supabase بتاعك، شغّلها بالترتيب من **SQL Editor**:
`schema.sql` ← `voice.sql` ← `admin.sql` ← `lgana-ui.sql` ← `rooms-admin.sql` ← `lgana-pro.sql` ← `lgana-pro2.sql`.

## ٣) رفع الكود على GitHub

```bash
git init
git add .
git commit -m "ArabChat"
git branch -M main
git remote add origin https://github.com/<اسمك>/arab-chat.git
git push -u origin main
```

مهم: ملف `.env.local` مش بيرفع (موجود في `.gitignore`). أي مفتاح يتحط في Vercel بس.

## ٤) النشر على Vercel

1. افتح vercel.com → **Add New → Project**.
2. اختار ريبو `arab-chat` من GitHub → **Import**.
3. Framework: **Next.js** (بيتعرّف عليه لوحده). Root Directory: `.` — من غير أي تغيير في Build Command.
4. افتح **Environment Variables** وحط الخمس متغيرات اللي فوق.
5. **Deploy** واستنى دقيقة–دقيقتين.
6. هيطلعلك لينك زي `https://arab-chat-xxxx.vercel.app` — ده اللي هنبني عليه الـAPK.

## ٥) بعد النشر

- افتح اللينك من الموبايل واتأكد إن الغرف بتظهر.
- ابعت اللينك، وبعدها بيتبني الـAPK على نفس العنوان (سطر واحد: `server-url.txt`).
- لو ظهر خطأ في البناء: Vercel → Deployments → اللوج، وابعتلي نص الخطأ من غير أي مفاتيح.
