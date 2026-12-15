/* Auth and private practice history. No service-role key, no payment handling. */
(() => {
const c=window.ALMOEEN_CONFIG||{};
const ready=c.enabled===true&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(c.url)&&/^sb_publishable_/.test(c.publishableKey||"")&&!!window.supabase;
const client=ready?window.supabase.createClient(c.url,c.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
let user=null;
async function init(){
 if(!client){if(c.enabled)throw Error("تعذر تحميل خدمة الحسابات.");return null;}
 const {data,error}=await client.auth.getSession();
 if(error)throw error;
 if(!data.session)return null;
 const result=await client.auth.getUser();
 if(result.error)throw result.error;
 user=result.data.user;
 return user;
}
async function history(){
 if(!user)throw Error("يلزم تسجيل الدخول.");
 const {data,error}=await client.from("practice_attempts").select("id,lesson_id,kind,correct,total,weak_topics,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(500);
 if(error)throw error;
 const store={};for(const r of data){(store[r.lesson_id]??=[]).push({date:r.created_at,repair:r.kind==="repair",right:r.correct,total:r.total,weak:r.weak_topics,ids:[]});}
 return store;
}
async function save(lesson,row,id){
 if(!user)throw Error("يلزم تسجيل الدخول.");
 const payload={id,user_id:user.id,lesson_id:lesson,kind:row.repair?"repair":"full",correct:row.right,total:row.total,weak_topics:row.weak};
 const {error}=await client.from("practice_attempts").insert(payload);
 if(error){
  if(error.code==="23505"){const found=await client.from("practice_attempts").select("id").eq("id",id).eq("user_id",user.id).maybeSingle();if(found.data)return;}
  throw error;
 }
}
window.AlmoeenMembers={ready,client,init,history,save,get user(){return user;}};
})();
