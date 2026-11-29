// إعدادات عامة آمنة للواجهة — لا تضع مفتاح sb_secret أو Service Role في هذا الملف أبداً.
window.SARH_CONFIG = {
  SUPABASE_URL: 'https://bnjjbxrgifzbfawhhgja.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_9McFKpJVFDOoGN8u-GkSuw_-5m-aUhv',
  PRODUCTION_MODE: true,
  SITE_NAME: 'أكاديمية صرح',
  LOGIN_DOMAIN: 'sarh-login.app',
  // لا يظهر عدد المتدربين في الصفحة الرئيسية إلا إذا بلغ هذا الحد؛ وإلا يُعرض عدد الدورات المنشورة.
  MIN_PUBLIC_STUDENTS: 50
};
