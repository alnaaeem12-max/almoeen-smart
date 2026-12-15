function createPool(lesson,attributeQuestions=[]){
  const pool=[];
  lesson.facts.forEach((f,i)=>{
    const [g,p,q,answer,wrong,stem,e,v="",aliases=""]=f, distractors=wrong.split("|");
    const base={g,p,e,v,concept:"f"+i,answer:String(answer),aliases:aliases.split("|").filter(Boolean)};
    pool.push({...base,id:"m"+i,t:"mc",q,options:[String(answer),...distractors]});
    pool.push({...base,id:"t"+i,t:"tf",q:stem,truth:String(answer),falsehood:distractors[0]});
    pool.push({...base,id:"f"+i,t:"fill",q:stem.replace("___","........"),answer:String(answer)});
  });
  lesson.essays.forEach(([g,p,q,answer,e],i)=>pool.push({id:"e"+i,concept:"e"+i,t:"essay",g,p,q,answer,e,v:""}));
  if(lesson.id===6)attributeQuestions.forEach((q,i)=>{
    const choices=q.o||["صح","خطأ"];
    pool.push({id:"old"+i,concept:"old"+i,t:q.t,g:q.g==="breath"||q.g==="tongue"?"opposites":q.g,p:q.p,q:q.q,answer:q.model??choices[q.a],options:q.t==="mc"?choices:undefined,aliases:q.t==="fill"?q.a:[],e:q.e,v:q.v,fixed:q.t==="tf"});
  });
  return pool;
}
function mix(a){let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b;}
function chooseQuiz(pool,previous=[],weak=[],repair=false){
  const seen=new Set(previous), used=new Set(), picked=[], covered=new Set();
  const candidates=repair?pool.filter(q=>weak.includes(q.g)&&q.t!=="essay"):pool;
  const pick=(type,n)=>{
    for(let i=0;i<n;i++){
      const choices=mix(candidates.filter(q=>q.t===type&&!picked.some(x=>x.id===q.id)));
      choices.sort((a,b)=>Number(used.has(a.concept))*8-Number(used.has(b.concept))*8+Number(seen.has(a.id))*4-Number(seen.has(b.id))*4+Number(covered.has(a.g))-Number(covered.has(b.g)));
      if(!choices.length)break;
      const x=choices[0];picked.push(x);used.add(x.concept);covered.add(x.g);
    }
  };
  if(repair){pick("mc",4);pick("tf",3);pick("fill",3);}
  else{pick("mc",8);pick("tf",6);pick("fill",4);pick("essay",2);}
  let tfIndex=0;
  return picked.map(q=>{
    if(q.t==="mc")return {...q,options:mix(q.options)};
    if(q.t==="tf"&&!q.fixed){const yes=tfIndex++%2===0;return {...q,q:q.q.replace("___",yes?q.truth:q.falsehood),answer:yes?"صح":"خطأ",options:["صح","خطأ"]};}
    if(q.t==="tf")return {...q,options:["صح","خطأ"]};
    return q;
  });
}
async function app(){
const lessons=window.LESSON_DATA.sort((a,b)=>a.id-b.id);
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>String(s??"").normalize("NFKC").replace(/[\u064B-\u065F\u0670\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/[٠-٩۰-۹]/g,x=>String("٠١٢٣٤٥٦٧٨٩".includes(x)?"٠١٢٣٤٥٦٧٨٩".indexOf(x):"۰۱۲۳۴۵۶۷۸۹".indexOf(x))).replace(/[\s،,.؛:!?؟\-–—()]+/g,"").toLowerCase();
const equivalents={"1":["واحد","واحدة"],"2":["اثنان","اثنتان","اثنين","اثنتين"],"3":["ثلاث","ثلاثة"],"4":["اربع","اربعة"],"5":["خمس","خمسة"],"6":["ست","ستة"],"7":["سبع","سبعة"],"8":["ثمان","ثمانية"],"10":["عشر","عشرة"],"15":["خمسة عشر"],"17":["سبعة عشر"],"26":["ستة وعشرون","ستة وعشرين"],"لحن جلي":["جلي","اللحن الجلي","اللحن جلي"],"لحن خفي":["خفي","اللحن الخفي","اللحن خفي"]};
function matches(q,a){const aliases=[q.answer,...(q.aliases||[])];for(const [k,vs] of Object.entries(equivalents)){if([k,...vs].some(v=>norm(v)===norm(q.answer)))aliases.push(k,...vs);}
return aliases.some(x=>norm(x)===norm(a)||norm(x).replace(/^ال/,"")===norm(a).replace(/^ال/,""));}
const storageKey="almoeen-pilot-guest-v1";
const member=window.AlmoeenMembers;let signedIn=false;
try{signedIn=!!(await member?.init());}catch(e){document.getElementById("home").textContent="تعذر التحقق من الحساب. أعد تحميل الصفحة أو افتح حسابك.";return;}
let store={},storageOK=true;try{if(signedIn){store=await member.history();}else{const raw=JSON.parse(localStorage.getItem(storageKey)||"{}");if(raw&&typeof raw==="object"&&!Array.isArray(raw))store=raw;}}catch(e){storageOK=false;}
function historyFor(id){return Array.isArray(store[id])?store[id]:[];}
async function save(id,row){if(signedIn){const attemptId=crypto.randomUUID();try{await member.save(id,row,attemptId);store[id]=[row,...historyFor(id)].slice(0,30);return {ok:true,message:"حُفظت نتيجتك في حسابك الشخصي."};}catch(e){return {ok:false,message:"لم تُحفظ النتيجة في حسابك بسبب مشكلة اتصال أو صلاحية. يمكنك طباعة التقرير."};}}store[id]=[row,...historyFor(id)].slice(0,30);try{localStorage.setItem(storageKey,JSON.stringify(store));return {ok:true,message:"حُفظ ملخص المحاولة على هذا المتصفح فقط."};}catch(e){storageOK=false;return {ok:false,message:"لم تُحفظ النتيجة محليًا؛ يمكنك طباعة التقرير."};}}
const date=s=>{try{return new Date(s).toLocaleDateString("ar-BH",{year:"numeric",month:"short",day:"numeric"});}catch(e){return s;}};

const lessonLink=id=>"member-study.html?lesson="+id;
const currentId=Number(new URLSearchParams(location.search).get("lesson"))||(["#lesson","#quiz","#basics","#opposites","#single","#identify","#strength","#summary"].includes(location.hash)?6:0);
const lesson=lessons.find(l=>l.id===currentId);
if(!signedIn){location.replace("account.html");return;}
if(member?.client&&signedIn){const initialUser=member.user.id;member.client.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||(session?.user?.id&&session.user.id!==initialUser)){document.body.replaceChildren();location.replace("account.html");}});}
function historyMarkup(l){
const history=historyFor(l.id);
return history.length?`<div class="tablewrap"><table><thead><tr><th>التاريخ</th><th>النوع</th><th>المصحح آليًا</th><th>محاور للمراجعة</th></tr></thead><tbody>${history.slice(0,10).map(h=>`<tr><td>${esc(date(h.date))}</td><td>${h.repair?"علاجي":"اختبار كامل"}</td><td>${h.right}/${h.total} (${Math.round(h.right/h.total*100)}%)</td><td>${esc((h.weak||[]).map(g=>l.sections.find(s=>s[0]===g)?.[1]||g).join("، ")||"لا أخطاء آلية")}</td></tr>`).join("")}</tbody></table></div>`:"<p class='meta'>لا توجد محاولات معروضة بعد.</p>";
}
function home(){
const attempted=lessons.filter(l=>historyFor(l.id).length).length;
$("lessonList").innerHTML=lessons.map(l=>{const last=historyFor(l.id)[0];return `<article class="card active"><span class="meta">الدرس ${l.id}</span><h3>${esc(l.title)}</h3><span class="tag">شرح واختبار</span><p class="meta">شرح مستقل · مراجعة تفاعلية</p>${last?`<p>آخر نتيجة آلية: <b>${last.right}/${last.total}</b></p>`:`<p class="meta">20 سؤالًا في كل اختبار</p>`}<a class="button" href="${lessonLink(l.id)}">فتح الدرس ←</a></article>`;}).join("");
$("completedCount").textContent=attempted;
$("progressHistory").innerHTML=lessons.filter(l=>historyFor(l.id).length).map(l=>`<details><summary>${esc(l.title)}</summary>${historyMarkup(l)}</details>`).join("")||"<p>ابدأ أي درس لتظهر نتائج محاولاتك هنا.</p>";
$("storageNote").textContent=signedIn?(storageOK?"سجل حسابك الخاص؛ يمكنك الاطلاع عليه من أجهزتك المختلفة.":"تعذر تحميل السجل السابق من الحساب.") : storageOK?"سجل مجهول محليًا في هذا المتصفح فقط؛ ليس سجلًا إداريًا ولا ينتقل بين الأجهزة.":"قد يمنع المتصفح التخزين المحلي؛ لا تعتمد على حفظ النتائج بعد الإغلاق.";
$("clearHistory").hidden=signedIn;
$("clearHistory").onclick=()=>{if(signedIn)return;if(!confirm("حذف سجل المحاولات من هذا المتصفح فقط؟"))return;store={};try{localStorage.removeItem(storageKey)}catch(e){storageOK=false}home();};
}
if(!lesson){home();return;}
$("home").hidden=true;$("lesson").hidden=false;
document.title=lesson.title+" | المُعين الذكي";
$("lessonTitle").textContent=lesson.title;$("lessonMeta").textContent="المستوى الأول / الدرس "+lesson.id;
$("reference").textContent="شرح تعليمي مستقل وتدريبات من إعداد المنصة، ضمن الموضوعات التي تناولها ملخص عمدة البيان في تجويد القرآن. المحتوى للمراجعة ويحتاج اعتماد المعلم.";
$("lessonNav").innerHTML=lesson.sections.map(s=>`<a href="#${s[0]}">${esc(s[1])}</a>`).join("")+'<a href="#quiz">الاختبار</a><a href="#lessonHistory">سجل المحاولات</a>';
$("chapters").innerHTML=lesson.sections.map((s,i)=>`<section id="${s[0]}" class="panel chapter"><h2>${String(i+1).padStart(2,"0")} · ${esc(s[1])}</h2><p>${esc(s[2])}</p>${s[3]?`<div class="mini"><b>تطبيق ومثال</b><p>${esc(s[3])}</p></div>`:""}</section>`).join("");
const pool=createPool(lesson,window.ATTR_Q||[]);
$("poolCount").textContent=pool.length+" صيغة تدريبية";
$("lessonHistoryContent").innerHTML=historyMarkup(lesson);
const historyNote=document.querySelector("#lessonHistory > p.meta");if(historyNote)historyNote.textContent=signedIn?"يعرض هذا القسم محاولات حسابك الشخصي المحفوظة.":"يحفظ المتصفح محاولات الزائر محليًا فقط."
if(window.AlmoeenVisuals){
lesson.sections.forEach(([g])=>{const section=document.getElementById(g);if(section)section.insertAdjacentHTML("beforeend",window.AlmoeenVisuals.render(lesson.id,g));});
$("chapters").insertAdjacentHTML("afterend",window.AlmoeenVisuals.summary(lesson.id));
}
$("quizName").textContent="اختبار "+lesson.title;
const form=$("quizForm"),results=$("results");let questions=[],repair=false,submitted=false;
const groupName=g=>lesson.sections.find(s=>s[0]===g)?.[1]||g;
const titles={mc:"أولًا: اختر الإجابة الصحيحة",tf:"ثانيًا: صح أو خطأ",fill:"ثالثًا: أكمل الفراغ",essay:"رابعًا: الأسئلة المقالية"};
function start(isRepair=false,weak=[]){
repair=isRepair;submitted=false;results.hidden=true;results.innerHTML="";
const prev=historyFor(lesson.id)[0]?.ids||[];
questions=chooseQuiz(pool,prev,weak,isRepair);
if(!questions.length){$("error").textContent="لا توجد أسئلة علاجية في هذا المحور.";return;}
$("quizName").textContent=(repair?"اختبار علاجي – ":"اختبار ")+lesson.title;
$("quizTag").textContent=questions.length+" سؤالًا";
$("quizNote").textContent=repair?"يركز هذا التدريب على المحاور التي أخطأت فيها. جميع أسئلته موضوعية.":"18 سؤالًا موضوعيًا بدرجة لكل سؤال، وسؤالان مقاليان للتقييم البشري. الإجابات القصيرة تُقارن بالصياغات المقبولة وقد تحتاج مراجعة بشرية عند اختلاف التعبير.";
let last="";
$("questions").innerHTML=questions.map((q,i)=>{
let h=q.t!==last?`<h3 style="margin-top:26px">${titles[q.t]}</h3>`:"";last=q.t;
const controls=q.options?q.options.map((o,j)=>`<label><input type="radio" name="q${i}" value="${j}"><span>${esc(o)}</span></label>`).join(""):q.t==="fill"?`<input type="text" name="q${i}" aria-label="إجابة السؤال ${i+1}" autocomplete="off" placeholder="اكتب إجابتك هنا">`:`<textarea name="q${i}" aria-label="إجابة السؤال ${i+1}" placeholder="اكتب إجابتك وتعليلك"></textarea>`;
return h+`<fieldset class="q"><legend>${i+1}. ${esc(q.q)}</legend>${controls}</fieldset>`;
}).join("");
$("error").textContent="";$("submitQuiz").disabled=false;update();
}
function getAnswers(){const d=new FormData(form);return questions.map((q,i)=>String(d.get("q"+i)??"").trim());}
function update(){let n=getAnswers().filter(Boolean).length;$("progressText").textContent=n+" / "+questions.length;$("progressFill").style.width=(questions.length?n/questions.length*100:0)+"%";}
form.addEventListener("input",update);form.addEventListener("change",update);
form.addEventListener("submit",async e=>{
e.preventDefault();if(submitted)return;
const ans=getAnswers(),missing=ans.findIndex(x=>!x);if(missing>=0){$("error").textContent="يرجى إكمال السؤال "+(missing+1)+" قبل التسليم.";form.querySelector("[name=q"+missing+"]").focus();return;}
submitted=true;$("submitQuiz").disabled=true;$("error").textContent="جاري التصحيح والحفظ...";let right=0,total=0,by={},details="";
questions.forEach((q,i)=>{
const pending=q.t==="essay",picked=q.options?q.options[Number(ans[i])]:ans[i],ok=!pending&&(q.t==="fill"?matches(q,picked):picked===q.answer);
if(!pending){total++;right+=Number(ok);by[q.g]??={right:0,total:0};by[q.g].total++;by[q.g].right+=Number(ok);}
details+=`<article class="q ${pending?"pending":ok?"correct":"wrong"}"><h3>${i+1}. ${esc(q.q)}</h3><p class="${pending?"":ok?"good":"bad"}"><b>${pending?"مقالي – يحتاج تقييم المعلم":ok?"إجابة صحيحة":"تحتاج مراجعة"}</b></p><p><b>إجابتك:</b> ${esc(picked)}</p><p><b>${pending?"نموذج الإجابة":"الإجابة الصحيحة"}:</b> ${esc(q.answer)}</p><p><b>${pending?"معيار التصحيح":"التعليل"}:</b> ${esc(q.e)}${q.t==="tf"&&!q.fixed?` · الصياغة الصحيحة: ${esc(pool.find(x=>x.id===q.id)?.q.replace("___",q.truth)||"")}`:""}</p>${q.v?`<p><b>مثال أو تطبيق:</b> ${esc(q.v)}</p>`:""}${!pending&&!ok&&window.AlmoeenVisuals?window.AlmoeenVisuals.render(lesson.id,q.g,true):""}<a href="#${q.g}">الرجوع إلى شرح ${esc(groupName(q.g))}</a></article>`;
});
const weak=Object.keys(by).filter(g=>by[g].right<by[g].total),pendingCount=questions.length-total;
const saved=await save(lesson.id,{date:new Date().toISOString(),repair,right,total,weak,ids:questions.map(q=>q.id)});$("error").textContent="";
$("lessonHistoryContent").innerHTML=historyMarkup(lesson);
const areas=Object.entries(by).map(([g,s])=>`<div class="mini"><b>${esc(groupName(g))}</b> · ${s.right}/${s.total}<div class="progress"><div style="width:${s.right/s.total*100}%"></div></div>${s.right<s.total?`<a href="#${g}">راجع الفقرة المناسبة</a>`:"<span class='meta'>صحيح في أسئلة الجولة</span>"}</div>`).join("");
results.innerHTML=`<div class="panel"><h2>تقرير المعلم – ${esc(lesson.title)}</h2><div class="score" dir="ltr">${right} / ${total}</div><p><b>${Math.round(right/total*100)}% في الجزء المصحح آليًا</b> · ${total-right} إجابة تحتاج مراجعة${pendingCount?" · "+pendingCount+" مقالي بانتظار تقييم المعلم":""}.</p><p>${pendingCount?"لا تُعتمد الدرجة النهائية من 20 حتى تقييم المقاليات. ":""}النتيجة تدريبية وقد تحتاج إجابات الإكمال المختلفة في الصياغة مراجعة بشرية.</p><h3>مستواك حسب المحاور</h3><div class="two">${areas}</div><p class="meta">${esc(saved.message)}</p><div class="actions no-print"><button class="button secondary" id="printResult">طباعة التقرير</button><button class="button secondary" id="retry">اختبار كامل جديد</button>${weak.length?'<button class="button gold" id="repair">اختبار علاجي لنقاط الضعف</button>':""}</div></div><h2 style="margin-top:24px">التصحيح التفصيلي لجميع الأسئلة</h2>${details}`;
results.hidden=false;form.querySelectorAll("input,textarea,button").forEach(x=>x.disabled=true);
$("printResult").onclick=()=>window.print();
$("retry").onclick=()=>{start();$("quiz").scrollIntoView();};
if($("repair"))$("repair").onclick=()=>{start(true,weak);$("quiz").scrollIntoView();};
results.scrollIntoView({behavior:"smooth"});
});
start();if(location.hash){const target=document.getElementById(location.hash.slice(1));if(target)requestAnimationFrame(()=>target.scrollIntoView());}
}
app();
