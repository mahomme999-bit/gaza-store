# متجر غزة — PWA

تطبيق طلبات وتوصيل عربي RTL مبني باستخدام Next.js وTailwind CSS وSupabase.

## التشغيل المحلي

```powershell
npm install
npm run dev
```

افتح `http://localhost:3000`.

المشروع يحتوي حالياً على بيانات عرض تجريبية ويعمل دون إعداد Supabase.

## Supabase

1. أنشئ مشروعاً على Supabase.
2. انسخ العنوان وAnon Key إلى ملف `.env.local` بناءً على `.env.example`.
3. نفذ مخطط SQL في قسم `supabase/schema.sql`.
4. أنشئ Storage Bucket باسم `payment-proofs` للصورة العامة أو الخاصّة.

بعد إعداد Supabase، استخدم مفاتيح Supabase وطبّق سياسات RLS المناسبة. لا تستخدم مفتاح service_role في المتصفح.

## قاعدة البيانات

راجع `supabase/schema.sql` والجداول: `categories`, `products`, `orders`, و`settings`.

## لوحة الأدمن

افتح `/admin`. في النسخة التجريبية، أدخل أي كلمة مرور غير فارغة. للإنتاج، اربط الدخول بـSupabase Auth وشروط RLS.

## النشر

- Vercel: استورد المشروع مباشرة وأضف متغيرات البيئة.
- Netlify: استخدم أمر البناء `npm run build` والـPublish directory `.next` مع محرك Next.js المرفق.

## قبل النشر

- ضع إحداثيات المتجر الحقيقية في إعدادات المتجر وبيئة المتغيرات.
- غيّر رقم جوال باي الافتراضي.
- استبدل الأيقونات والصور التجريبية بأصول المتجر.
- فعّل مصادقة الأدمن وسياسات RLS.
