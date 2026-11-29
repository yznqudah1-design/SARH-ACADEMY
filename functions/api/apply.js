import {json,serviceHeaders,parseResponse,getSecretKey} from './_lib/supabase.js';

// POST /api/apply — استقبال طلب الانضمام بعد التحقق من Cloudflare Turnstile.
// الأسرار المطلوبة في Cloudflare: SUPABASE_URL و SUPABASE_SECRET_KEY و TURNSTILE_SECRET_KEY.
const SPECIALTIES=['هندسة مدنية','هندسة معمارية','هندسة ميكانيكية','هندسة كهربائية','أخرى'];
const APPLICANT_STATUSES=['student','graduate','engineer'];
const MAX_BODY=8000;

async function verifyTurnstile(token,request,env){
  const form=new FormData();
  form.append('secret',env.TURNSTILE_SECRET_KEY);
  form.append('response',token);
  const ip=request.headers.get('CF-Connecting-IP');if(ip)form.append('remoteip',ip);
  form.append('idempotency_key',crypto.randomUUID());
  const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:form});
  const result=await response.json().catch(()=>({success:false}));
  if(!result.success)return false;
  if(result.action&&result.action!=='apply')return false;
  return true;
}

function clean(value,max){return String(value??'').trim().slice(0,max)}

export async function onRequestPost({request,env}){
  try{
    if(!env.SUPABASE_URL||!getSecretKey(env))return json({message:'إعدادات الخادم غير مكتملة'},500);
    if(!env.TURNSTILE_SECRET_KEY)return json({message:'خدمة التحقق غير مهيأة بعد، حاول لاحقاً'},503);
    if(!(request.headers.get('Content-Type')||'').includes('application/json'))return json({message:'صيغة الطلب غير مدعومة'},415);
    const raw=await request.text();if(raw.length>MAX_BODY)return json({message:'حجم الطلب كبير جداً'},413);
    let body;try{body=JSON.parse(raw||'{}')}catch{return json({message:'صيغة الطلب غير صالحة'},400)}

    const token=clean(body.turnstileToken,2048);
    if(!token)return json({message:'يرجى إكمال التحقق الأمني قبل الإرسال'},400);
    if(!await verifyTurnstile(token,request,env))return json({message:'تعذر التحقق من أنك لست برنامجاً آلياً، حدّث الصفحة وحاول مجدداً'},403);

    const name=clean(body.name,120),email=clean(body.email,160).toLowerCase(),phone=clean(body.phone,25),specialty=clean(body.specialty,60),courseId=clean(body.courseId,40).toLowerCase();
    const applicantStatus=clean(body.applicantStatus,20);
    if(name.length<3)return json({message:'الاسم الكامل غير صالح'},400);
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))return json({message:'البريد الإلكتروني غير صالح'},400);
    if(!/^\+?[0-9\s-]{7,20}$/.test(phone))return json({message:'رقم الهاتف غير صالح'},400);
    if(!SPECIALTIES.includes(specialty))return json({message:'يرجى اختيار التخصص الهندسي'},400);
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(courseId))return json({message:'يرجى اختيار الدورة'},400);
    if(!APPLICANT_STATUSES.includes(applicantStatus))return json({message:'يرجى تحديد صفتك: طالب جامعي أو خريج أو مهندس'},400);
    let university=null,studyYear=null;
    if(applicantStatus==='student'){
      university=clean(body.university,120);studyYear=Number(body.studyYear);
      if(university.length<2)return json({message:'يرجى إدخال اسم الجامعة'},400);
      if(!Number.isInteger(studyYear)||studyYear<1||studyYear>7)return json({message:'يرجى اختيار السنة الدراسية'},400);
    }

    const response=await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/submit_enrollment_request_v2`,{
      method:'POST',headers:serviceHeaders(env),
      body:JSON.stringify({p_full_name:name,p_email:email,p_phone:phone,p_specialty:specialty,p_course_id:courseId,p_applicant_status:applicantStatus,p_university:university,p_study_year:studyYear})
    });
    let payload;
    try{payload=await parseResponse(response)}catch(err){return json({message:err.message||'تعذر إرسال الطلب'},400)}
    const row=Array.isArray(payload)?payload[0]:payload;
    if(!row?.reference_id)return json({message:'تعذر إرسال الطلب، حاول مجدداً'},500);
    return json({ok:true,reference_id:row.reference_id});
  }catch(error){
    return json({message:'تعذر إرسال الطلب، حاول لاحقاً'},500);
  }
}
