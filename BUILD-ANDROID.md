# عرب شات — تشغيل الموقع وبناء تطبيق الأندرويد

## ١) المشروع ده إيه
نفس مشروع «عرب شات» (Next.js 14 + Supabase + LiveKit) بعد ما رجّعت فولدراته الأصلية.
الفولدر `android/` هو غلاف Capacitor اللي بيخلي الموقع يشتغل كتطبيق على الموبايل.

## ٢) قاعدة البيانات — بالترتيب ده بالظبط
في Supabase ← SQL Editor، شغّل الملفات واحد ورا التاني:

1. `supabase/schema.sql`
2. `supabase/voice.sql`
3. `supabase/admin.sql`
4. `supabase/lgana-ui.sql`
5. `supabase/rooms-admin.sql`
6. `supabase/lgana-pro.sql`
7. `supabase/lgana-pro2.sql`

## ٣) ملف `.env.local`
موجود عندك أصلاً في النسخة القديمة — انسخه زي ما هو في جذر المشروع. لو ضاع، اعمله من `.env.example`:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_LIVEKIT_URL=wss://...
LIVEKIT_API_KEY=...
LIVEKIT_API_SECRET=...
```

## ٤) تجربة الموقع على اللابتوب
```
npm install
npm run dev
```
افتح http://localhost:3000

## ٥) تغيير رابط الموقع اللي التطبيق بيفتحه (سطر واحد بس)
افتح ملف **`server-url.txt`** بأي محرر (Notepad) — فيه سطر واحد فيه الرابط.
امسحه وحطّ رابط موقعك المنشور (مثال: `https://arab-chat.vercel.app`) واحفظ.
مفيش أي كود تتلمسه. بعد أي تغيير فيه: `npx cap sync android` وبعدها ابني الـAPK تاني.

## ٦) بناء الـAPK على جهازك
المطلوب مرة واحدة: Node.js 20 أو أحدث · JDK 21 · Android Studio (بـAndroid SDK 35).

في PowerShell جوه فولدر المشروع، سطر واحد في كل مرة:

```
npm install
npx cap sync android
cd android
./gradlew assembleDebug
```

الملف بيطلع في:
```
android\app\build\outputs\apk\debug\app-debug.apk
```
انقله للتليفون ونصّبه (لازم تسمح بالتثبيت من مصدر غير معروف).

> لو Gradle اشتكى من JAVA_HOME، شغّل الأول في نفس نافذة PowerShell:
> `$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"`

## ٧) حاجات مهمة في الموبايل
- التطبيق بيحمّل الموقع المنشور جوه نفسه — يعني أي تحديث تنزّله على Vercel بيوصل للموبايل من غير APK جديد.
- **المايك والكاميرا محتاجين HTTPS** — عشان كده الرابط لازم يبدأ بـ`https://`.
- صلاحيات المايك والكاميرا متسجّلة بالفعل في `android/app/src/main/AndroidManifest.xml`.
- لو مفيش نت، بتظهر صفحة عربية فيها زر «إعادة المحاولة».
- الـAPK ده **debug** — للتجربة والتثبيت المباشر، مش للنشر على جوجل بلاي (النشر محتاج نسخة موقّعة).

## ٨) اللي لسه ناقص
شكل شاشة الغرفة وشاشة الدخول وأصوات النقر — مستنيين فيديو برنامج «لقاءنا الصوتي» عشان النسخة تبقى طبق الأصل.
