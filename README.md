# TajerDZ — تاجر DZ

منصة جزائرية: التجار يسجلون، ينشئون متجرهم، ويستقبلون طلبيات بالدفع عند الاستلام. الاشتراك 2000 دج في الشهر، مع 7 أيام تجربة مجانية.

## ما فيها
- صفحة رئيسية تعرض المنصة والثمن
- تسجيل التاجر وإنشاء المتجر (`/s/اسم-المتجر`)
- لوحة التاجر: المنتجات (مع الصور)، الطلبيات وحالاتها، أسعار التوصيل لـ 58 ولاية، الاشتراك
- صفحة المنتج للزبون مع فورم الطلب (الاسم، الهاتف، الولاية، البلدية، منزل/مكتب)
- لوحة الأدمين: قبول/رفض الدفعات، +30 يوم، إيقاف متجر
- المتجر يتخفى أوتوماتيكيا ملي يسالي الاشتراك

## التشغيل (مرة وحدة)

### 1) Supabase (قاعدة البيانات) — مجاني
1. ادخل supabase.com ← Sign up ← New project (اختر كلمة سر واحفظها، المنطقة: Europe).
2. من القائمة: **SQL Editor** ← New query ← انسخ كامل الملف `supabase/schema.sql` ← **Run**.
3. **Authentication ← Sign In / Providers ← Email**: طفي **Confirm email** (باش التجار يدخلو مباشرة).
4. **Project Settings ← API**: انسخ **Project URL** و **anon public key**.

### 2) Vercel (الاستضافة) — مجاني
1. ادخل vercel.com ← Sign up with GitHub.
2. **Add New ← Project** ← اختر المستودع `tajerdz` ← Import.
3. فـ **Environment Variables** زيد:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon key
   - `NEXT_PUBLIC_CCP` = رقم CCP ديالك
   - `NEXT_PUBLIC_BARIDIMOB` = RIP بريدي موب
   - `NEXT_PUBLIC_CONTACT` = رقم الهاتف
4. **Deploy**. غادي يعطيك رابط بحال `tajerdz.vercel.app` ✅

### 3) تولّي أدمين
1. سجّل فالموقع بالإيميل ديالك.
2. فـ Supabase ← SQL Editor، شغّل (بدّل الإيميل):
```sql
insert into public.admins (user_id) select id from auth.users where email = 'EMAIL@example.com';
```
3. دابا تبان ليك "الأدمين" فالقائمة.

## كيفاش يخدم الاشتراك
التاجر يحوّل 2000 دج على CCP/بريدي موب ← يكتب رقم العملية فصفحة "الاشتراك" ← نتا تقبلها من لوحة الأدمين ← يتزاد 30 يوم أوتوماتيكيا.

## التحديثات
- **update-1.sql**: Facebook/TikTok Pixel، الحماية من الطلبيات الوهمية (حد يومي لكل رقم + أرقام محظورة + تاريخ الزبون)، تخصيص فورم الطلب، اللوغو والبانر وزر واتساب، صور متعددة للمنتج.
  شغّلو فـ Supabase ← SQL Editor ← Run (بعد schema.sql).
- **update-2.sql**: عروض الكمية، المتغيرات (المقاس/اللون)، ربط Yalidine، رقم التتبع. شغّلو بعد update-1.sql.

## التحديث 3
شغّل `supabase/update-3.sql` في SQL Editor. يضيف: إعدادات فورم الطلب، كوبونات التخفيض، السلات المتروكة، المخزون، حالات "لم يرد" و"مؤجلة"، والتوصيل المجاني.

## التحديث 4
شغّل `supabase/update-4.sql`. يضيف: Google Sheets، إشعارات تيليغرام، Facebook Conversions API، وTikTok Events API (من قاعدة البيانات عبر pg_net).

## التحديث 5
شغّل `supabase/update-5.sql`. يضيف للمنتجات: سعر الشراء، SKU، التصنيف، الشارة، الفيديو، المميزات، آراء الزبائن، الأسئلة.

## المساعد الذكي (AI)
في Vercel → Settings → Environment Variables زيد متغير اسمو `ANTHROPIC_API_KEY` (المفتاح من console.anthropic.com) ثم Redeploy.
المساعد يخدم بجلسة التاجر نفسها (RLS)، يعني ما يقدر يوصل غير لمتجرو.
