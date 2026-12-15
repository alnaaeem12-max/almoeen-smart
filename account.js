(async()=>{
const $=id=>document.getElementById(id), m=window.AlmoeenMembers, status=(s,kind="info")=>{const el=$("status");el.textContent=s;el.dataset.kind=kind;el.hidden=!s;};
if(!m?.ready){status("خدمة العضويات غير مفعّلة بعد. لا يمكن إنشاء حساب أو حفظ بيانات في النسخة الحالية.");return;}
const c=m.client, redirect=new URL("account.html",location.href);redirect.search="";redirect.hash="";
let inviteToken="";try{inviteToken=sessionStorage.getItem("almoeen-pilot-invite")||"";}catch{}if(window.almoeenPilotInvite)inviteToken=window.almoeenPilotInvite;if(!/^[a-f0-9]{32}$/.test(inviteToken))inviteToken="";
const titles=["مقدمة التجويد","مراتب التلاوة","اللحن الجلي والخفي","الاستعاذة والبسملة","مخارج الحروف","صفات الحروف","النون الساكنة والتنوين","الميم الساكنة","النون والميم المشددتان"];
let mode="login", recovery=location.hash.includes("type=recovery");
c.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"&&!$("profile").hidden){document.body.replaceChildren();location.replace(redirect.href);return;}if(event==="PASSWORD_RECOVERY"){recovery=true;$("auth").hidden=true;$("profile").hidden=true;$("dashboard").hidden=true;$("recover").hidden=false;status("اختر كلمة مرور جديدة.");}});
function setMode(v){mode=v;$("nameLabel").hidden=v!=="signup";$("name").required=v==="signup";$("passwordLabel").hidden=v==="reset";$("password").required=v!=="reset";$("password").autocomplete=v==="signup"?"new-password":"current-password";$("modeTitle").textContent=v==="signup"?"إنشاء حساب":v==="reset"?"استعادة كلمة المرور":"تسجيل الدخول";$("submit").textContent=v==="signup"?"إنشاء الحساب":v==="reset"?"إرسال رابط الاستعادة":"دخول";$("toggle").textContent=v==="login"?"إنشاء حساب":"العودة للدخول";}
$("toggle").onclick=()=>{status("");setMode(mode==="login"?"signup":"login");};$("reset").onclick=()=>{status("");setMode("reset");};
function showMailNotice(kind,email){
 const signup=kind==="signup",panel=$("mailNotice");
 const title=signup?"تحقق من بريدك لتفعيل حسابك":"تم استلام طلب استعادة كلمة المرور";
 const message=signup?"إذا كان التسجيل متاحًا لهذا البريد، فستصلك رسالة تحتوي على رابط تأكيد الحساب. اضغط الرابط لتفعيل حسابك ثم سجل الدخول. إذا كان لديك حساب بالفعل، يمكنك تسجيل الدخول أو استعادة كلمة المرور.":"إذا كان البريد مرتبطًا بحساب، فستصلك رسالة تحتوي على رابط آمن لتعيين كلمة مرور جديدة. افتح الرابط واتبع التعليمات.";
 if(!panel){setMode("login");status(title+"\n"+message,"success");return;}
 $("mailTitle").textContent=title;$("mailMessage").textContent=message;$("mailAddress").textContent=email;
 $("auth").hidden=true;panel.hidden=false;status("");$("password").value="";
 $("mailTitle").focus();panel.scrollIntoView({block:"start",behavior:"smooth"});
}
if($("mailBack"))$("mailBack").onclick=()=>{$("mailNotice").hidden=true;$("auth").hidden=false;setMode("login");status("");$("email").focus();};
async function busy(button,fn){const controls=button.id==="submit"?[$("submit"),$("toggle"),$("reset")]:[button];controls.forEach(el=>el.disabled=true);try{await fn();}catch(e){const rate=e?.status===429||["over_email_send_rate_limit","over_request_rate_limit"].includes(e?.code);status(rate?"تم بلوغ حد طلبات البريد مؤقتًا. حاول لاحقًا ولا تكرر الإرسال الآن.":mode==="signup"&&e?.status===403?"رابط الدعوة غير صالح أو استُخدم أو انتهت صلاحيته. تواصل مع اللجنة.":"لم تكتمل العملية. تحقق من البيانات والاتصال وحاول مجددًا.","error");$("status").scrollIntoView({block:"nearest"});}finally{controls.forEach(el=>el.disabled=false);}}
$("authForm").onsubmit=e=>{e.preventDefault();busy($("submit"),async()=>{
 const email=$("email").value.trim(),password=$("password").value;let r;
 if(mode==="signup"&&!inviteToken){status("التسجيل التجريبي يتطلب رابط دعوة خاصًا. افتح الرابط الذي أرسلته لك اللجنة.","error");return;}
 if(mode==="reset"){r=await c.auth.resetPasswordForEmail(email,{redirectTo:redirect.href});if(r.error)throw r.error;showMailNotice("reset",email);return;}
 if(mode==="signup"){r=await c.auth.signUp({email,password,options:{emailRedirectTo:redirect.href,data:{display_name:$("name").value.trim(),pilot_invite:inviteToken}}});if(r.error)throw r.error;inviteToken="";try{sessionStorage.removeItem("almoeen-pilot-invite")}catch{}if(!r.data.session){showMailNotice("signup",email);return;}}
 else{r=await c.auth.signInWithPassword({email,password});if(r.error)throw r.error;}
 location.replace(redirect.href);
});};
$("recoveryForm").onsubmit=e=>{e.preventDefault();busy(e.submitter,async()=>{const r=await c.auth.updateUser({password:$("newPassword").value});if(r.error)throw r.error;const out=await c.auth.signOut();if(out.error)throw out.error;try{sessionStorage.setItem("almoeen-password-reset-done","1");}catch(e){}location.replace(redirect.href);});};
$("logout").onclick=()=>busy($("logout"),async()=>{const r=await c.auth.signOut();if(r.error)throw r.error;location.replace(redirect.href);});
try{
 const user=await m.init();
 if(recovery&&user){$("recover").hidden=false;status("اختر كلمة مرور جديدة.");return;}
 if(!user){$("auth").hidden=false;let changed=false;try{changed=sessionStorage.getItem("almoeen-password-reset-done")==="1";sessionStorage.removeItem("almoeen-password-reset-done");}catch(e){}if(inviteToken&&!changed){setMode("signup");status("مرحبًا بك في تجربة المُعين الذكي. أدخل اسمك وبريدك وكلمة مرورك لإنشاء الحساب.");}else{status(changed?"تم تغيير كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.":"","success");}return;}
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
