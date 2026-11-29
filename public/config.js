// إعدادات عامة آمنة للواجهة — لا تضع مفتاح sb_secret أو Service Role أو مفتاح Turnstile السري في هذا الملف أبداً.
window.SARH_CONFIG = {
  SUPABASE_URL: 'https://bnjjbxrgifzbfawhhgja.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_9McFKpJVFDOoGN8u-GkSuw_-5m-aUhv',
  PRODUCTION_MODE: true,
  SITE_NAME: 'أكاديمية صرح',
  LOGIN_DOMAIN: 'sarh-login.app',

  // TODO: النطاق الخاص. رابط الموقع الأساسي (مؤقت). عند تغييره حدّث أيضاً:
  // وسوم og/canonical في index.html، و public/robots.txt، و public/sitemap.xml (انظر PHASE1_NOTES_AR.md).
  SITE_URL: 'https://sarh-academy.pages.dev',

  // لا يظهر عدد المتدربين في الصفحة الرئيسية إلا إذا بلغ هذا الحد؛ وإلا يُعرض عدد الدورات المنشورة.
  MIN_PUBLIC_STUDENTS: 50,

  // ── روابط التواصل (أي قيمة فارغة يُخفى رابطها تلقائياً) ──
  // TODO: ضع رابط صفحة فيسبوك الرسمية الصحيح (وليس رابط بحث)، مثل https://www.facebook.com/اسم-الصفحة
  FACEBOOK_URL: '',
  INSTAGRAM_URL: 'https://www.instagram.com/sarh_courses/',
  // رقم واتساب بالصيغة الدولية دون + أو أصفار بادئة
  WHATSAPP_NUMBER: '962777826949',
  // TODO: ضع بريد دعم يعمل فعلاً بعد التأكد من أنه يستقبل الرسائل. يبقى مخفياً ما دام فارغاً.
  SUPPORT_EMAIL: '',

  // TODO: مفتاح الموقع العام لـ Cloudflare Turnstile (Site Key، يبدأ عادة بـ 0x4…).
  // المفتاح السري لا يوضع هنا أبداً؛ يُضاف في Cloudflare باسم TURNSTILE_SECRET_KEY.
  // ما دام فارغاً يُخفى الويدجت ولن يُقبل إرسال طلب الانضمام.
  TURNSTILE_SITE_KEY: '',

  // TODO: الاسم القانوني للجهة التي تشغّل المنصة (يظهر في الصفحات القانونية)
  LEGAL_ENTITY_NAME: ''
};
