import {json,serviceHeaders,parseResponse,requireAdmin,audit} from '../_lib/supabase.js';

// الاحتفاظ بالبيانات وفق سياسة الخصوصية:
// - الطلبات المرفوضة تُحذف بعد 12 شهراً من تاريخ القرار.
// - حسابات المتدربين الموقوفة تُحذف بعد 12 شهراً من إيقافها (مع تسجيلاتها وتقدمها وشهاداتها وطلبها الأصلي).
// GET  /api/admin/retention          → معاينة ما يستحق الحذف
// POST /api/admin/retention {target} → target: 'requests' | 'accounts'
const RETENTION_MONTHS=12;

function cutoffDate(){const d=new Date();d.setUTCMonth(d.getUTCMonth()-RETENTION_MONTHS);return d.toISOString()}

async function dueRequests(env,cutoff){
  const c=encodeURIComponent(cutoff);
  const url=`${env.SUPABASE_URL}/rest/v1/enrollment_requests?status=eq.rejected&or=(reviewed_at.lt.${c},and(reviewed_at.is.null,created_at.lt.${c}))&select=id,reference_id,full_name,reviewed_at,created_at&order=created_at.asc&limit=1000`;
  return parseResponse(await fetch(url,{headers:serviceHeaders(env)}));
}
async function dueAccounts(env,cutoff){
  const url=`${env.SUPABASE_URL}/rest/v1/profiles?role=eq.student&status=eq.suspended&status_changed_at=lt.${encodeURIComponent(cutoff)}&select=id,full_name,username,status_changed_at&order=status_changed_at.asc&limit=500`;
  return parseResponse(await fetch(url,{headers:serviceHeaders(env)}));
}

export async function onRequestGet({request,env}){
  try{
    await requireAdmin(request,env);const cutoff=cutoffDate();
    const [requests,accounts]=await Promise.all([dueRequests(env,cutoff),dueAccounts(env,cutoff)]);
    return json({months:RETENTION_MONTHS,cutoff,requests,accounts});
  }catch(error){return json({message:error.message||'تعذر تحميل بيانات الاحتفاظ'},error.status||500)}
}

export async function onRequestPost({request,env}){
  try{
    const admin=await requireAdmin(request,env);const body=await request.json().catch(()=>({}));const cutoff=cutoffDate();
    if(body.target==='requests'){
      const rows=await dueRequests(env,cutoff);if(!rows.length)return json({ok:true,deleted:0});
      const ids=rows.map(r=>r.id).join(',');
      await parseResponse(await fetch(`${env.SUPABASE_URL}/rest/v1/enrollment_requests?id=in.(${ids})&status=eq.rejected`,{method:'DELETE',headers:serviceHeaders(env,{Prefer:'return=minimal'})}));
      await audit(env,admin.id,'retention_delete_rejected_requests',null,{count:rows.length,cutoff,reference_ids:rows.map(r=>r.reference_id)});
      return json({ok:true,deleted:rows.length});
    }
    if(body.target==='accounts'){
      const rows=await dueAccounts(env,cutoff);let deleted=0;const failed=[];
      for(const p of rows){
        // حذف مستخدم Auth يحذف الملف الشخصي وتسجيلاته وتقدمه وشهاداته تلقائياً (on delete cascade)
        const r=await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(p.id)}`,{method:'DELETE',headers:serviceHeaders(env)});
        if(!r.ok&&r.status!==404){failed.push(p.username);continue}
        if(p.username)await fetch(`${env.SUPABASE_URL}/rest/v1/enrollment_requests?generated_username=eq.${encodeURIComponent(p.username)}`,{method:'DELETE',headers:serviceHeaders(env,{Prefer:'return=minimal'})});
        deleted++;
      }
      await audit(env,admin.id,'retention_delete_suspended_accounts',null,{count:deleted,cutoff,usernames:rows.map(r=>r.username),failed});
      return json({ok:failed.length===0,deleted,failed});
    }
    return json({message:'نوع الحذف غير معروف'},400);
  }catch(error){return json({message:error.message||'تعذر تنفيذ الحذف'},error.status||500)}
}
