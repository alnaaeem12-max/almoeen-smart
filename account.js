(async()=>{
const $=id=>document.getElementById(id), m=window.AlmoeenMembers, status=(s)=>{$("status").textContent=s;};
if(!m?.ready){status("خدمة العضويات غير مفعّلة بعد. لا يمكن إنشاء حساب أو حفظ بيانات في النسخة الحالية.");return;}
const c=m.client, redirect=new URL("account.html",location.href);redirect.search="";redirect.hash="";
const titles=["مقدمة التجويد","مراتب التلاوة","اللحن الجلي والخفي","الاستعاذة والبسملة","مخارج الحروف","صفات الحروف","النون الساكنة والتنوين","الميم الساكنة","النون والميم المشددتان"];
let mode="login", recovery=location.hash.includes("type=recovery");
c.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"&&!$("profile").hidden){document.body.replaceChildren();location.replace(redirect.href);return;}if(event==="PASSWORD_RECOVERY"){recovery=true;$("auth").hidden=true;$("profile").hidden=true;$("dashboard").hidden=true;$("recover").hidden=false;status("اختر كلمة مرور جديدة.");}});
function setMode(v){mode=v;$("nameLabel").hidden=v!=="signup";$("name").required=v==="signup";$("passwordLabel").hidden=v==="reset";$("password").required=v!=="reset";$("password").autocomplete=v==="signup"?"new-password":"current-password";$("modeTitle").textContent=v==="signup"?"إنشاء حساب":v==="reset"?"استعادة كلمة المرور":"تسجيل الدخول";$("submit").textContent=v==="signup"?"إنشاء الحساب":v==="reset"?"إرسال رابط الاستعادة":"دخول";$("toggle").textContent=v==="login"?"إنشاء حساب":"العودة للدخول";}
$("toggle").onclick=()=>setMode(mode==="login"?"signup":"login");$("reset").onclick=()=>setMode("reset");
async function busy(button,fn){button.disabled=true;try{await fn();}catch(e){status("لم تكتمل العملية. تحقق من البيانات والاتصال وحاول مجددًا.");}finally{button.disabled=false;}}
$("authForm").onsubmit=e=>{e.preventDefault();busy($("submit"),async()=>{
 const email=$("email").value.trim(),password=$("password").value;let r;
 if(mode==="signup"&&email.toLowerCase()!=="alnaaeem12@gmail.com"){status("التسجيل التجريبي مخصص حاليًا لبريد اللجنة. لا تدخل بيانات طلاب حقيقية.");return;}
 if(mode==="reset"){r=await c.auth.resetPasswordForEmail(email,{redirectTo:redirect.href});if(r.error)throw r.error;status("إذا كان البريد مسجلًا، ستصلك رسالة لاستعادة كلمة المرور.");return;}
 if(mode==="signup"){r=await c.auth.signUp({email,password,options:{emailRedirectTo:redirect.href,data:{display_name:$("name").value.trim()}}});if(r.error)throw r.error;if(!r.data.session){status("تحقق من بريدك لتأكيد الحساب قبل الدخول.");setMode("login");return;}}
 else{r=await c.auth.signInWithPassword({email,password});if(r.error)throw r.error;}
 location.replace(redirect.href);
});};
$("recoveryForm").onsubmit=e=>{e.preventDefault();busy(e.submitter,async()=>{const r=await c.auth.updateUser({password:$("newPassword").value});if(r.error)throw r.error;await c.auth.signOut();location.replace(redirect.href);});};
$("logout").onclick=()=>busy($("logout"),async()=>{const r=await c.auth.signOut();if(r.error)throw r.error;location.replace(redirect.href);});
try{
 const user=await m.init();
 if(recovery&&user){$("recover").hidden=false;status("اختر كلمة مرور جديدة.");return;}
 if(!user){$("auth").hidden=false;status("");return;}
 $("profile").hidden=false;$("memberEmail").textContent=user.email||"";
 const p=await c.from("student_profiles").select("display_name").eq("user_id",user.id).maybeSingle();if(p.error)throw p.error;
 let name=p.data?.display_name||String(user.user_metadata?.display_name||"طالب").trim().slice(0,100)||"طالب";
 if(!p.data){const r=await c.from("student_profiles").insert({user_id:user.id,display_name:name});if(r.error&&r.error.code!=="23505")throw r.error;}
 $("displayName").value=name;$("welcome").textContent="مرحبًا، "+name;
 $("profileForm").onsubmit=e=>{e.preventDefault();busy(e.submitter,async()=>{const n=$("displayName").value.trim();if(!n)return;const r=await c.from("student_profiles").update({display_name:n}).eq("user_id",user.id);if(r.error)throw r.error;$("welcome").textContent="مرحبًا، "+n;status("تم حفظ اسم العرض.");});};
 const store=await m.history(),rows=Object.entries(store).flatMap(([id,rs])=>rs.map(r=>({...r,lesson:Number(id)}))).sort((a,b)=>b.date.localeCompare(a.date));const pct=r=>Math.round(r.right/r.total*100);
 $("completed").textContent=Object.keys(store).length+"/9";$("attempts").textContent=rows.length;$("latest").textContent=rows.length?pct(rows[0])+"%":"—";
 for(let i=1;i<=9;i++){const list=store[i]||[],full=list.filter(r=>!r.repair),r=full[0]||list[0],d=document.createElement("div");d.className="row";const a=document.createElement("a");a.href="member-study.html?lesson="+i;a.textContent=titles[i-1];d.append(a,document.createTextNode(r?" · "+pct(r)+"% ("+r.right+"/"+r.total+")"+(r.repair?" علاجي":" كامل"):" · لم يبدأ بعد"));if(r){const b=document.createElement("div"),v=document.createElement("i");b.className="bar";v.style.width=pct(r)+"%";b.append(v);d.append(b);if(full.length>1){const t=document.createElement("small");t.textContent="التغير بين آخر اختبارين كاملين: "+(pct(full[0])-pct(full[1]))+" نقطة مئوية";d.append(t);}if(r.weak?.length){const t=document.createElement("p");t.append(document.createTextNode("راجع هذا الدرس: "));const link=document.createElement("a");link.href="member-study.html?lesson="+i;link.textContent="فتح الشرح";t.append(link);d.append(t);}}$("lessonScores").append(d);}
 for(const r of rows.slice(0,20)){const d=document.createElement("div");d.className="row";d.textContent=new Date(r.date).toLocaleDateString("ar-BH")+" · "+titles[r.lesson-1]+" · "+(r.repair?"علاجي":"كامل")+" · "+r.right+"/"+r.total;$("recent").append(d);}
 $("dashboard").hidden=false;status("حسابك خاص بك. لا تُحفظ كلمات المرور أو بيانات الطلاب في GitHub.");
}catch(e){status("تعذر تحميل الحساب أو السجل. تحقق من الاتصال وأعد فتح الصفحة؛ لم يُعرض سجل مستخدم آخر.");}
})();
