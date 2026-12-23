(function(){
"use strict";
const LEGACY_KEY="isls101-study-v1";
const STATE_KEY="university-study-platform-v2";
const imported=globalThis.STUDY_IMPORTED_COURSES||{};

function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));}
function clone(o){return JSON.parse(JSON.stringify(o));}
function shuffle(a){const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r;}

function islsConcepts(){
 return [...conceptMap.values()].map(c=>({id:c.id,chapter:c.unitId,section:c.unitId,title:c.title,lesson:c.summary+" "+c.goal,workedExample:c.distinction,source:c.sourceLabel,coverage:c.unitId==="H"?"optional":c.sourceLabel==="textbook"?"lecture-supported":"bank-supported",pages:c.source,questionIds:QUESTIONS.filter(q=>q.conceptId===c.id).map(q=>q.id),commonMistakes:c.commonMistakes,keyPoints:c.keyPoints,evidence:c.evidence}));
}
const islsConceptList=islsConcepts();
const islsQuestions=QUESTIONS;

const courses=[
 {id:"isls101",code:"ISLS101",name:"الثقافة الإسلامية",nameEn:"Islamic Culture",language:"ar",concepts:islsConceptList,questions:islsQuestions},
 {id:"stat110",code:"STAT110",name:"الإحصاء العام",nameEn:"General Statistics",language:"en",...imported.stat110},
 {id:"math100",code:"MATH100",name:"مقدمة في الرياضيات",nameEn:"Introduction to Mathematics",language:"en",...imported.math100},
 {id:"cpit110",code:"CPIT110",name:"حل المشكلات والبرمجة",nameEn:"Problem Solving and Programming",language:"en",...imported.cpit110}
].map(c=>({...c,subjectId:c.id}));

const defaultCourse=()=>({slidesRead:{},bookmarks:{},concepts:{},activeExam:null,completedAttempts:[],practice:{ids:[],index:0,answers:{},confidence:{},selectedConcept:null},reviewQueue:{},lastLesson:null,history:{},settings:{fontSize:17}});
const defaultState={version:2,currentCourse:"isls101",language:"ar",subjects:{isls101:defaultCourse(),stat110:defaultCourse(),math100:defaultCourse(),cpit110:defaultCourse()},settings:{fontSize:17}};
let state=loadState();
let currentView="dashboard",currentCourseId=state.currentCourse||"isls101",chapterFilter=null,lessonIndex=0,lessonSearchText="",practice={ids:[],index:0,answers:{},confidence:{},selectedConcept:null,optionOrder:{}};

function migrateLegacy(raw){
 let s=defaultState;
 try{
   const legacy=JSON.parse(raw||"null");
   if(legacy&&legacy.version===1){
     s.subjects.isls101={
       slidesRead:legacy.slidesRead||{},bookmarks:legacy.bookmarks||{},concepts:legacy.concepts||{},
       activeExam:legacy.activeExam||null,completedAttempts:legacy.completedAttempts||[],reviewQueue:{},
       lastLesson:legacy.lastLesson||null,history:legacy.history||{},settings:{fontSize:legacy.settings?.fontSize||17}
     };
   }
 }catch(e){}
 return s;
}
function loadState(){
 try{
  const raw=localStorage.getItem(STATE_KEY);
  if(raw){
   const s=JSON.parse(raw);const base=clone(defaultState);
   base.currentCourse=s.currentCourse||"isls101";
   base.language=s.language==="en"?"en":"ar";
   base.settings={...base.settings,...(s.settings||{})};
   for(const c of courses)base.subjects[c.id]={...defaultCourse(),...(s.subjects?.[c.id]||{})};
   return base;
  }
  return migrateLegacy(localStorage.getItem(LEGACY_KEY));
 }catch(e){return clone(defaultState);}
}
function saveState(){
 try{localStorage.setItem(STATE_KEY,JSON.stringify(state));document.getElementById("storageNote").textContent="Saved on this device";return true;}
 catch(e){document.getElementById("storageNote").textContent="Session-only storage";return false;}
}
function currentCourse(){return courses.find(c=>c.id===currentCourseId)||courses[0];}
function subject(){return state.subjects[currentCourseId]||(state.subjects[currentCourseId]=defaultCourse());}
function isEnglish(){return state.language==="en";}
function rotateDhikr(){if(globalThis.DHIKR)globalThis.DHIKR.rotate();}
function localText(text){return globalThis.BILINGUAL?globalThis.BILINGUAL.contentText(text,state.language):String(text??"");}

function toast(msg){
 const el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("show"),2600);
}
function pageHead(title,sub,action){
 return `<div id="dhikrBanner" class="dhikr-banner" dir="rtl" lang="ar" aria-label="أذكار">${globalThis.DHIKR?escapeHtml(globalThis.DHIKR.current):"سبحان الله"}</div><div class="page-head"><div><h1>${escapeHtml(title)}</h1>${sub?`<p>${escapeHtml(sub)}</p>`:""}</div>${action||""}</div>`;
}
function navigate(view){currentView=view;rotateDhikr();render();window.scrollTo(0,0);}

function applyDirection(){
 const ltr=isEnglish();
 document.body.classList.toggle("ltr",ltr);
 document.documentElement.lang=ltr?"en":"ar";
 document.documentElement.dir=ltr?"ltr":"rtl";
 document.title=ltr?"University Exam Prep":"منصة المراجعة الجامعية";
}
function mainNav(){
 const c=currentCourse();
 const items=[
  ["dashboard","الصفحة الرئيسية"],["chapters","الدروس والفصول"],["practice","التدريب"],["exam","الاختبار"],["results","النتائج"],["adaptive","المراجعة التكيفية"],["tools","أدوات المذاكرة"]
 ];
 const labels=isEnglish()?{dashboard:"University Dashboard",chapters:"Chapters & Lessons",practice:"Practice",exam:"Exam",results:"Results",adaptive:"Adaptive Review",tools:"Study Tools"}:Object.fromEntries(items);
 document.getElementById("mainNav").innerHTML=items.map(([id,_])=>`<button class="nav-btn ${currentView===id?"active":""}" data-view="${id}"><span>${isEnglish()?labels[id]:_}</span><span class="nav-progress"><i style="width:${navProgress(id)}%"></i></span></button>`).join("");
}
function navProgress(view){
 const c=currentCourse(),s=subject();
 if(view==="chapters")return c.concepts.length?Object.keys(s.slidesRead).length/c.concepts.length*100:0;
 if(view==="practice"||view==="exam")return testedCount()/Math.max(1,c.concepts.length)*100;
 return 0;
}
function conceptProgress(id){
 const p=subject().concepts[id];
 if(!p)return {attempts:0,correct:0,recent:[],status:"Untested"};
 const recent=(p.recent||[]).slice(-5),correct=recent.filter(x=>x.correct).length;
 const acc=recent.length?correct/recent.length:0;
 let status="Untested";
 if(recent.length){
  if(p.reviewRequired)status="Needs review";
  else if(p.reviewPassed||(!p.reviewRequired&&acc>=.8&&recent.slice(-2).every(x=>x.correct&&x.confidence!=="low")))status="Review passed";
  else status="Improving";
 }
 return {attempts:p.attempts||0,correct:p.correct||0,recent,reviewNeeded:!!p.reviewRequired,status};
}
function testedCount(){return currentCourse().concepts.filter(c=>conceptProgress(c.id).attempts>0).length;}
function recordEvents(events){
 const s=subject();
 for(const ev of events){
  const p=s.concepts[ev.conceptId]||(s.concepts[ev.conceptId]={attempts:0,correct:0,recent:[],reviewRequired:false,reviewPassed:false,reviewDistinctQuestionIds:[]});
  p.attempts=(p.attempts||0)+1;if(ev.correct)p.correct=(p.correct||0)+1;
  p.recent=[...(p.recent||[]),{correct:ev.correct,confidence:ev.confidence||"normal",questionId:ev.questionId,timestamp:ev.timestamp||Date.now()}].slice(-10);
  if(!ev.correct||ev.confidence==="low"){
   p.reviewRequired=true;p.reviewPassed=false;p.reviewQueue=true;p.reviewReviewed=false;p.reviewDistinctQuestionIds=[];
   p.reviewed=false;
  }else if(p.reviewRequired){
   if(p.reviewed){
    p.reviewDistinctQuestionIds=[...(p.reviewDistinctQuestionIds||[])];
    if(!p.reviewDistinctQuestionIds.includes(ev.questionId))p.reviewDistinctQuestionIds.push(ev.questionId);
    if(p.reviewDistinctQuestionIds.length>=2){p.reviewRequired=false;p.reviewPassed=true;p.reviewQueue=false;}
   }
  }else{
   p.reviewPassed=p.reviewPassed||!!p.reviewed;
  }
  p.lastPracticed=ev.timestamp||Date.now();
 }
 saveState();
}

function render(){
 applyDirection();mainNav();
 if(currentView==="dashboard")renderDashboard();
 else if(currentView==="chapters")renderChapters();
 else if(currentView==="practice")renderPractice();
 else if(currentView==="exam")renderExam();
 else if(currentView==="results")renderResults();
 else if(currentView==="adaptive")renderAdaptive();
 else if(currentView==="tools")renderTools();
}
function renderDashboard(){
 const c=currentCourse(),ltr=isEnglish();
 const cards=courses.map(x=>{
  const s=state.subjects[x.id],read=Object.keys(s.slidesRead||{}).length,attempted=x.concepts.filter(v=>s.concepts?.[v.id]?.attempts>0).length;
  const attempts=(s.completedAttempts||[]).length;
  return `<article class="card course-card ${ltr?"ltr":""}"><div class="course-code">${escapeHtml(x.code)}</div><h2>${escapeHtml(ltr?x.nameEn:x.name)} <small>${escapeHtml(ltr?x.name:x.nameEn)}</small></h2><p>${ltr?`${read}/${x.concepts.length} concepts read`:`مفاهيم مقروءة: ${read} من ${x.concepts.length}`}</p><p>${ltr?`${attempted}/${x.concepts.length} concepts attempted`:`مفاهيم تم اختبارها: ${attempted} من ${x.concepts.length}`}</p><p>${ltr?`${attempts} completed exam${attempts===1?"":"s"} · ${x.questions.length} questions available`:`الاختبارات المكتملة: ${attempts} · الأسئلة المتاحة: ${x.questions.length}`}</p><div class="progress-bar"><i style="width:${x.concepts.length?attempted/x.concepts.length*100:0}%"></i></div><div class="course-actions"><button class="primary course-open" data-course="${x.id}">${ltr?"Continue Study":"متابعة الدرس"}</button><button class="secondary course-exam" data-course="${x.id}">${ltr?"Exam":"اختبار"}</button><button class="secondary course-review" data-course="${x.id}">${ltr?"Review":"مراجعة"}</button></div></article>`;
 });
 document.getElementById("view").innerHTML=pageHead(ltr?"University Exam Prep":"منصة المراجعة الجامعية",ltr?"Final exam study dashboard":"لوحة المذاكرة للامتحانات النهائية",`<span class="tag">${ltr?"Offline study platform":"منصة مذاكرة بلا اتصال"}</span>`)+`<div class="grid-4">${cards.join("")}</div>`;
 document.querySelectorAll(".course-open").forEach(b=>b.onclick=()=>openCourse(b.dataset.course,"continue"));
 document.querySelectorAll(".course-exam").forEach(b=>b.onclick=()=>openCourse(b.dataset.course,"exam"));
 document.querySelectorAll(".course-review").forEach(b=>b.onclick=()=>openCourse(b.dataset.course,"adaptive"));
}
function openCourse(id,view){
 currentCourseId=id;state.currentCourse=id;saveState();chapterFilter=null;lessonIndex=0;
 practice=subject().practice?clone(subject().practice):{ids:[],index:0,answers:{},confidence:{},selectedConcept:null,optionOrder:{}};
 if(view==="continue"){
  const last=subject().lastLesson;
  if(last?.courseId===id&&last.conceptId){
   const c=currentCourse(),v=c.concepts.find(x=>x.id===last.conceptId);
   if(v){chapterFilter=String(v.chapter);const group=chapters().find(x=>String(x[0])===String(v.chapter));lessonIndex=Math.max(0,(group?.[1]||[]).findIndex(x=>x.id===v.id));view="chapters";}
  }else{
   const first=chapters()[0];
   chapterFilter=first?String(first[0]):null;lessonIndex=0;view="chapters";
  }
 }
 currentView=view||"chapters";rotateDhikr();render();
}

function chapters(){const c=currentCourse();const map=new Map();for(const v of c.concepts){if(!map.has(v.chapter))map.set(v.chapter,[]);map.get(v.chapter).push(v);}return [...map.entries()];}
function renderChapters(){
 const c=currentCourse(),ltr=isEnglish();
 if(!chapterFilter)chapterFilter=chapters()[0]?.[0];
 if(currentView==="chapters"&&c.concepts.length){
  const groups=chapters();
  document.getElementById("view").innerHTML=pageHead(ltr?`${c.code} Study`:`دراسة ${c.code}`,ltr?c.nameEn:c.name,`<button class="secondary" id="backDashboard">${ltr?"Dashboard":"لوحة الجامعة"}</button>`)+
   `<div class="search-row"><input id="lessonSearch" type="search" value="${escapeHtml(lessonSearchText)}" placeholder="${ltr?"Search lesson titles and concepts":"ابحث في الدروس والمفاهيم"}"><select id="chapterSelect">${groups.map(([ch])=>`<option value="${escapeHtml(ch)}" ${String(ch)===String(chapterFilter)?"selected":""}>${ltr?"Chapter ":"الفصل "}${escapeHtml(ch)}</option>`).join("")}</select></div>
   <div class="slide-layout"><aside class="card unit-nav">${groups.map(([ch,cs])=>`<button data-chapter="${escapeHtml(ch)}" class="${String(ch)===String(chapterFilter)?"active":""}">${ltr?"Chapter ":"الفصل "}${escapeHtml(ch)} · ${cs.length}</button>`).join("")}</aside><div id="lessonHost"></div></div>`;
  document.getElementById("backDashboard").onclick=()=>openCourse("isls101","dashboard");
  document.querySelectorAll("[data-chapter]").forEach(b=>b.onclick=()=>{chapterFilter=b.dataset.chapter;lessonIndex=0;rotateDhikr();renderChapters();});
  document.getElementById("chapterSelect").onchange=e=>{chapterFilter=e.target.value;lessonIndex=0;rotateDhikr();renderChapters();};
  document.getElementById("lessonSearch").oninput=e=>{
    const q=e.target.value.toLowerCase().trim();
    lessonSearchText=e.target.value;
    if(!q){
     requestAnimationFrame(()=>document.getElementById("lessonSearch")?.focus());
     return;
    }
   const f=c.concepts.find(v=>(v.title+" "+v.lesson).toLowerCase().includes(q));
    if(f){
     const start=e.selectionStart,end=e.selectionEnd;
     chapterFilter=String(f.chapter);const cs=chapters().find(x=>String(x[0])===String(f.chapter))[1];lessonIndex=Math.max(0,(cs||[]).findIndex(v=>v.id===f.id));rotateDhikr();renderChapters();
     requestAnimationFrame(()=>{const input=document.getElementById("lessonSearch");if(input){input.focus();input.setSelectionRange(start,end);}});
    }
  };
  renderLesson();
 }
}
function renderLesson(){
 const c=currentCourse(),ltr=isEnglish();
 const group=chapters().find(x=>String(x[0])===String(chapterFilter));if(!group)return;
 const concepts=group[1],v=concepts[Math.min(lessonIndex,concepts.length-1)],q=conceptProgress(v.id);
 subject().lastLesson={courseId:c.id,chapter:v.chapter,conceptId:v.id};
 saveState();
 document.getElementById("lessonHost").innerHTML=`<article class="card lesson-card">
 <div class="lesson-meta">${ltr?"Chapter":"الفصل"} ${escapeHtml(v.chapter)} · ${escapeHtml(v.section||"")} · ${escapeHtml(v.id)}</div>
 <h1>${escapeHtml(v.title)}</h1>
 ${v.coverage&&v.coverage.includes("optional")?`<p class="tag">Optional / objective mentioned; detailed coverage not supplied</p>`:""}
 ${v.coverage==="formula sheet only"||String(v.coverage).includes("formula")?`<p class="tag">Formula sheet only — lecture not supplied</p>`:""}
 <div class="lesson-section"><h3>${ltr?"Idea and recognition":"الفكرة ومعايير التعرف"}</h3><p>${escapeHtml(localText(v.lesson||v.summary||""))}</p></div>
 <div class="worked-example"><h3>${ltr?"Worked Example":"مثال محلول"}</h3><p>${escapeHtml(localText(v.workedExample||""))}</p></div>
 ${v.commonMistakes||v.keyPoints?`<div class="lesson-section"><h3>${ltr?"Common errors":"الأخطاء الشائعة"}</h3><p>${escapeHtml(v.commonMistakes||(v.keyPoints||[]).join(" • "))}</p></div>`:""}
 ${v.keyPoints?.length?`<div class="lesson-section"><h3>${ltr?"Key points":"النقاط الرئيسية"}</h3><ul>${v.keyPoints.map(point=>`<li>${escapeHtml(localText(point))}</li>`).join("")}</ul></div>`:""}
 ${v.evidence?`<div class="lesson-section"><h3>${ltr?"Supporting evidence":"الدليل الداعم"}</h3><p>${escapeHtml(localText(v.evidence))}</p></div>`:""}
 ${v.code?`<div class="lesson-section"><h3>Code</h3><pre class="trace"><code>${escapeHtml(v.code)}</code></pre></div>`:""}
 <div class="source-note"><strong>${ltr?"Source":"المصدر"}:</strong> ${escapeHtml(v.source||v.sourceLabel||"Prepared course data")} · ${escapeHtml(v.pages||"")}</div>
 <div class="lesson-section"><button class="secondary" id="practiceConcept" ${c.questions.some(q=>q.conceptId===v.id)?"":"disabled"}>${ltr?"Practice this concept":"تدريب على هذا المفهوم"}</button><span class="tag">${escapeHtml(q.status)}</span></div>
 <div class="exam-controls"><button class="secondary" id="prevLesson" ${lessonIndex<=0?"disabled":""}>${ltr?"Previous":"السابق"}</button><button class="primary" id="markRead">${ltr?"Mark read":"علّم مقروءًا"}</button><button class="secondary" id="nextLesson" ${lessonIndex>=concepts.length-1?"disabled":""}>${ltr?"Next":"التالي"}</button></div></article>`;
 document.getElementById("prevLesson").onclick=()=>{if(lessonIndex>0){lessonIndex--;rotateDhikr();renderLesson();}};
 document.getElementById("nextLesson").onclick=()=>{if(lessonIndex<concepts.length-1){lessonIndex++;rotateDhikr();renderLesson();}};
 document.getElementById("markRead").onclick=()=>{subject().slidesRead[v.id]=true;const p=subject().concepts[v.id]||(subject().concepts[v.id]={attempts:0,correct:0,recent:[],reviewRequired:false,reviewPassed:false,reviewDistinctQuestionIds:[]});p.reviewed=true;saveState();toast(ltr?"Concept marked read":"تم تعليم المفهوم مقروءًا");renderLesson();};
 document.getElementById("practiceConcept").onclick=()=>startConceptPractice(v.id);
}

function startConceptPractice(conceptId){
 const c=currentCourse();
 const ids=c.questions.filter(q=>q.conceptId===conceptId).map(q=>q.id);
 if(!ids.length){
  toast(isEnglish()?"No practice questions are available for this concept.":"لا تتوفر أسئلة تدريب لهذا المفهوم.");
  return;
 }
 practice={ids:shuffle(ids),index:0,answers:{},confidence:{},selectedConcept:conceptId,optionOrder:{}};
 navigate("practice");
}
function findQuestion(id){return currentCourse().questions.find(x=>x.id===id);}
function savePractice(){subject().practice=clone(practice);saveState();}
function renderPractice(){
 const c=currentCourse(),ltr=isEnglish();
 if(!practice.ids.length){
  practice.ids=shuffle(c.questions).slice(0,15).map(q=>q.id);practice.index=0;practice.answers={};practice.confidence={};
 }
 const q=findQuestion(practice.ids[practice.index]);
 if(!q){document.getElementById("view").innerHTML=pageHead(ltr?"Practice":"تدريب","No questions available");return;}
 const selected=practice.answers[q.id],numeric=q.type==="numeric";
 if(!practice.optionOrder)practice.optionOrder={};
 const options=practice.optionOrder[q.id]?
  practice.optionOrder[q.id].map(id=>(q.options||[]).find(o=>o.id===id)).filter(Boolean):
  (practice.optionOrder[q.id]=shuffle(q.options||[]).map(o=>o.id),(q.options||[]).filter(o=>practice.optionOrder[q.id].includes(o.id)).sort((a,b)=>practice.optionOrder[q.id].indexOf(a.id)-practice.optionOrder[q.id].indexOf(b.id)));
 document.getElementById("view").innerHTML=pageHead(ltr?"Practice":"تدريب",`${practice.index+1}/${practice.ids.length} · ${q.id}`)+
  `<div class="card question-card"><div class="question-meta"><span>${escapeHtml(q.conceptId)} · ${escapeHtml(q.difficulty||"")}</span><span>${ltr?"Immediate feedback":"تصحيح فوري"}</span></div>
  ${q.code?`<pre class="trace"><code>${escapeHtml(q.code)}</code></pre>`:""}
  <h2>${escapeHtml(localText(q.prompt))}</h2>
  ${numeric?`<label>${ltr?"Answer":"الإجابة"}<br><input class="numeric-input" id="numericAnswer" value="${selected!=null?escapeHtml(selected):""}" ${selected!=null?"disabled":""}></label><div style="margin-top:10px"><button class="primary" id="submitNumeric" ${selected!=null?"disabled":""}>${ltr?"Check":"تحقق"}</button></div>`:
   `<div class="options">${options.map(o=>`<button class="option-btn ${selected===o.id?"selected":""} ${selected?(o.id===q.correctOptionId?"correct":selected===o.id?"wrong":""):""}" data-option="${o.id}">${q.verifiedOutput!=null||q.code?`<code>${escapeHtml(o.text)}</code>`:escapeHtml(localText(o.text))}</button>`).join("")}</div>`}
  ${selected!=null?`<div class="explanation">${gradeQuestion(q,selected).correct?(ltr?"Correct.":"إجابة صحيحة."):ltr?"Incorrect.":"إجابة خاطئة."} ${escapeHtml(localText(q.explanation||""))}<br><span class="source-note">${escapeHtml(q.sourceReference?.file||q.source||"")} · ${escapeHtml(q.sourceReference?.pages||q.pages||"")}</span></div>
  <div class="confidence-row"><span>${ltr?"Confidence":"الثقة"}:</span><button class="secondary confidence" data-confidence="normal">${ltr?"Confident":"متأكد"}</button><button class="secondary confidence" data-confidence="low">${ltr?"Unsure":"غير متأكد"}</button></div>`:""}
  <div class="exam-controls"><button class="secondary" id="practicePrev" ${practice.index<=0?"disabled":""}>${ltr?"Previous":"السابق"}</button><button class="secondary" id="restartPractice">${ltr?"Restart / new practice":"إعادة أو بدء جديد"}</button><button class="primary" id="practiceNext">${practice.index===practice.ids.length-1?(ltr?"Finish":"إنهاء"):ltr?"Next":"التالي"}</button></div></div>`;
 document.querySelectorAll("[data-option]").forEach(b=>b.onclick=()=>{
  if(practice.answers[q.id]!=null)return;practice.answers[q.id]=b.dataset.option;
  const g=gradeQuestion(q,b.dataset.option);recordEvents([{conceptId:q.conceptId,correct:g.correct,confidence:"normal",questionId:q.id,timestamp:Date.now()}]);savePractice();renderPractice();
 });
 document.getElementById("submitNumeric")?.addEventListener("click",()=>{
  const val=document.getElementById("numericAnswer").value.trim();if(!val){toast(ltr?"Enter an answer":"أدخل إجابة");return;}
  practice.answers[q.id]=val;const g=gradeQuestion(q,val);recordEvents([{conceptId:q.conceptId,correct:g.correct,confidence:"normal",questionId:q.id,timestamp:Date.now()}]);savePractice();renderPractice();
 });
 document.querySelectorAll(".confidence").forEach(b=>b.onclick=()=>{
  practice.confidence[q.id]=b.dataset.confidence;
  const p=subject().concepts[q.conceptId];
  if(p){
   const event=[...(p.recent||[])].reverse().find(x=>x.questionId===q.id);
   if(event)event.confidence=b.dataset.confidence;
   if(b.dataset.confidence==="low"){
    p.reviewRequired=true;p.reviewPassed=false;p.reviewQueue=true;p.reviewDistinctQuestionIds=[];
    p.reviewed=false;
   }
  }
  savePractice();saveState();renderPractice();
 });
 document.getElementById("practicePrev").onclick=()=>{if(practice.index>0){practice.index--;savePractice();rotateDhikr();renderPractice();}};
 document.getElementById("restartPractice").onclick=()=>{practice={ids:shuffle(c.questions).slice(0,15).map(x=>x.id),index:0,answers:{},confidence:{},selectedConcept:null,optionOrder:{}};savePractice();rotateDhikr();renderPractice();};
 document.getElementById("practiceNext").onclick=()=>{if(practice.index<practice.ids.length-1){practice.index++;savePractice();rotateDhikr();renderPractice();}else toast(ltr?"Practice complete":"اكتمل التدريب");};
}

function parseNumber(raw){
 let s=String(raw).trim().normalize("NFKC")
  .replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d))
  .replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d))
  .replace(/[\u066B\u060C]/g,".").replace(/[\u066C]/g,"").replace(/[−–]/g,"-").replace(/\s+/g,"");
 const decimal=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
 if(s.includes("/")){
  if((s.match(/\//g)||[]).length!==1)return null;
  const [a,b]=s.split("/");
  if(!decimal.test(a)||!decimal.test(b))return null;
 }else if(!decimal.test(s)){return null;}
 let n;
 if(s.includes("/")){const [a,b]=s.split("/");const den=Number(b);if(!den||!isFinite(den))return null;n=Number(a)/den;}
 else n=Number(s);
 return Number.isFinite(n)?n:null;
}
function gradeQuestion(q,selected){
 if(q.type==="numeric"){
  const n=parseNumber(selected);if(n===null)return {correct:false,reason:"invalid"};
  const tol=Number(q.absoluteTolerance??0);return {correct:Math.abs(n-Number(q.answer))<=tol+1e-10};
 }
 return {correct:selected===q.correctOptionId};
}

function diagnosticIds(kind,count,chapter){
 const c=currentCourse();
 let pool=c.questions.slice();
 if(chapter!=null){
  const normalized=String(chapter).trim();
  pool=pool.filter(q=>{
   const concept=c.concepts.find(v=>v.id===q.conceptId);
   return concept && String(concept.chapter).trim()===normalized;
  });
 }
 if(kind==="full"){
  const ids=[];
  for(const concept of c.concepts){
   const qs=pool.filter(q=>q.conceptId===concept.id);if(qs.length)ids.push(shuffle(qs)[0].id);
  }
  return ids;
 }
 if(kind==="short")return shuffle(pool).slice(0,Math.min(20,count||20)).map(q=>q.id);
 if(count)return shuffle(pool).slice(0,count).map(q=>q.id);
 return shuffle(pool).map(q=>q.id);
}
function startExam(mode,count,chapter,timer){
 const c=currentCourse();
 let ids=diagnosticIds(mode,count,chapter);
 if(!ids.length){toast(c.language==="en"?"No questions available":"لا توجد أسئلة متاحة");return;}
 rotateDhikr();
 const items=ids.map(id=>({id,options:shuffle((findQuestion(id)?.options||[]).slice()).map(o=>o.id),marked:false}));
 subject().activeExam={items,answers:{},confidence:{},index:0,startTime:Date.now(),endTime:timer?Date.now()+timer*60000:null,count:items.length};
 saveState();renderExam();
}
function renderExam(){
 const c=currentCourse(),ltr=isEnglish(),ex=subject().activeExam;
 if(!ex){
  document.getElementById("view").innerHTML=pageHead(ltr?"Exam":"الاختبار",ltr?"Submit once, then review every question":"سجّل الإجابات ثم راجع كل سؤال")+
   `<div class="card tool-panel"><div class="tool-grid">
   <label>${ltr?"Format":"النمط"}<select id="examMode"><option value="full">${ltr?"Full diagnostic":"اختبار تشخيصي كامل"}</option><option value="short">${ltr?"Short mixed (20)":"مختلط قصير (20)"}</option><option value="chapter">${ltr?"Chapter quiz":"اختبار فصل"}</option></select></label>
   <label>${ltr?"Chapter":"الفصل"}<select id="examChapter">${chapters().map(([ch])=>`<option value="${escapeHtml(ch)}">${escapeHtml(ch)}</option>`).join("")}</select></label>
   <label>${ltr?"Timer":"المؤقت"}<select id="examTimer"><option value="0">${ltr?"Off":"بدون مؤقت"}</option><option value="45">45 minutes</option><option value="60">60 minutes</option></select></label></div><button class="primary" id="startExam" style="margin-top:14px">${ltr?"Start exam":"بدء الاختبار"}</button></div>`;
  document.getElementById("startExam").onclick=()=>{
   const mode=document.getElementById("examMode").value,chapter=document.getElementById("examChapter").value,timer=Number(document.getElementById("examTimer").value);
   startExam(mode,mode==="short"?20:null,mode==="chapter"?chapter:null,timer);
  };return;
 }
 if(ex.endTime&&Date.now()>=ex.endTime){submitExam(true);return;}
 const item=ex.items[ex.index],q=findQuestion(item.id);if(!q)return;
 const time=ex.endTime?`${ltr?"Remaining":"متبقي"} ${Math.max(0,Math.ceil((ex.endTime-Date.now())/60000))} ${ltr?"min":"دقيقة"}`:(ltr?"No timer":"بدون مؤقت");
 document.getElementById("view").innerHTML=pageHead(ltr?"Exam":"الاختبار",time)+
  `<div class="question-map">${ex.items.map((it,i)=>`<button class="question-dot ${i===ex.index?"current":""} ${ex.answers[it.id]!=null?"answer":""} ${it.marked?"review":""}" data-jump="${i}">${i+1}</button>`).join("")}</div>
  <div class="card question-card"><div class="question-meta"><span>${ltr?"Question":"السؤال"} ${ex.index+1}/${ex.items.length}</span><button class="secondary" id="markReview">${item.marked?(ltr?"Unflag":"إلغاء العلم"):ltr?"Flag":"علّم للمراجعة"}</button></div>
  ${q.code?`<pre class="trace"><code>${escapeHtml(q.code)}</code></pre>`:""}<h2>${escapeHtml(localText(q.prompt))}</h2>
  ${q.type==="numeric"?`<input class="numeric-input" id="examNumeric" value="${ex.answers[q.id]!=null?escapeHtml(ex.answers[q.id]):""}" dir="ltr">`:
   `<div class="options">${item.options.map(id=>{const o=(q.options||[]).find(x=>x.id===id);return `<button class="option-btn ${ex.answers[q.id]===id?"selected":""}" data-answer="${id}">${q.code||q.verifiedOutput!=null?`<code>${escapeHtml(o?.text||"")}</code>`:escapeHtml(localText(o?.text||""))}</button>`}).join("")}</div>`}
  <div class="confidence-row"><span>${ltr?"Confidence":"الثقة"}:</span><button class="secondary ex-conf ${ex.confidence[q.id]==="normal"?"selected":""}" data-conf="normal">${ltr?"Confident":"متأكد"}</button><button class="secondary ex-conf ${ex.confidence[q.id]==="low"?"selected":""}" data-conf="low">${ltr?"Unsure":"غير متأكد"}</button></div>
  <div class="exam-controls"><button class="secondary" id="examPrev" ${ex.index<=0?"disabled":""}>${ltr?"Previous":"السابق"}</button><button class="secondary" id="skipExam">${ltr?"Skip":"تجاوز"}</button><button class="primary" id="examNext">${ex.index===ex.items.length-1?(ltr?"Submit":"تقديم"):ltr?"Next":"التالي"}</button></div></div>`;
 document.querySelectorAll("[data-answer]").forEach(b=>b.onclick=()=>{ex.answers[q.id]=b.dataset.answer;saveState();renderExam();});
 document.getElementById("examNumeric")?.addEventListener("input",e=>{ex.answers[q.id]=e.target.value;saveState();});
 document.querySelectorAll("[data-conf]").forEach(b=>b.onclick=()=>{ex.confidence[q.id]=b.dataset.conf;saveState();renderExam();});
 document.querySelectorAll("[data-jump]").forEach(b=>b.onclick=()=>{ex.index=Number(b.dataset.jump);saveState();rotateDhikr();renderExam();});
 document.getElementById("markReview").onclick=()=>{item.marked=!item.marked;saveState();renderExam();};
 document.getElementById("examPrev").onclick=()=>{if(ex.index>0){ex.index--;saveState();rotateDhikr();renderExam();}};
 document.getElementById("skipExam").onclick=()=>{delete ex.answers[q.id];if(ex.index<ex.items.length-1){ex.index++;saveState();rotateDhikr();renderExam();}};
 document.getElementById("examNext").onclick=()=>{
  if(ex.index<ex.items.length-1){ex.index++;saveState();rotateDhikr();renderExam();}
  else{const unanswered=ex.items.filter(it=>ex.answers[it.id]==null||ex.answers[it.id]==="").length;if(unanswered&&!confirm(`${unanswered} unanswered. Submit anyway?`))return;submitExam(false);}
 };
}
function submitExam(timed){
 const c=currentCourse(),ex=subject().activeExam;if(!ex)return;
 const results=ex.items.map(it=>{
  const q=findQuestion(it.id),selected=ex.answers[q.id],g=gradeQuestion(q,selected),unanswered=selected==null||selected==="";
  return {questionId:q.id,conceptId:q.conceptId,selected,correct:unanswered?false:g.correct,confidence:ex.confidence[q.id]||"normal",unanswered};
 });
 const attempt={id:"attempt-"+Date.now(),timestamp:Date.now(),timed,courseId:c.id,results};
 subject().completedAttempts.push(attempt);
 recordEvents(results.map(r=>({conceptId:r.conceptId,correct:r.correct,confidence:r.confidence,questionId:r.questionId,timestamp:attempt.timestamp})));
 subject().activeExam=null;subject().lastResult=attempt.id;currentView="results";saveState();rotateDhikr();mainNav();renderResults();
}

function renderResults(){
 const c=currentCourse(),ltr=isEnglish(),attempt=subject().completedAttempts.at(-1);
 if(!attempt){
  document.getElementById("view").innerHTML=pageHead(ltr?"Results":"النتائج",ltr?"No completed attempt yet":"لا توجد محاولة مكتملة بعد")+`<div class="card chapter-card"><p>${ltr?"Complete an exam to see graded results.":"أكمل اختبارًا لعرض النتائج."}</p><button class="primary" id="goExamEmpty">${ltr?"Start exam":"ابدأ الاختبار"}</button></div>`;
  document.getElementById("goExamEmpty").onclick=()=>navigate("exam");return;
 }
 const details=attempt.results.map(r=>({...r,question:findQuestion(r.questionId)}));
 const scored=details.filter(r=>r.correct&&!r.unanswered).length,uncertain=details.filter(r=>r.correct&&r.confidence==="low").length;
 const wrong=details.filter(r=>!r.correct&&!r.unanswered).length,unanswered=details.filter(r=>r.unanswered).length,breakdown={};
 for(const r of details){const v=c.concepts.find(x=>x.id===r.conceptId),key=v?.chapter||"Other";(breakdown[key]||(breakdown[key]={total:0,correct:0})).total++;if(r.correct)breakdown[key].correct++;}
 document.getElementById("view").innerHTML=pageHead(ltr?"Results":"النتائج",new Date(attempt.timestamp).toLocaleString())+
  `<div class="grid-4"><div class="card stat"><strong>${scored}/${details.length}</strong><span>${ltr?"Correct":"صحيح"}</span></div><div class="card stat"><strong>${wrong}</strong><span>${ltr?"Wrong":"خطأ"}</span></div><div class="card stat"><strong>${unanswered}</strong><span>${ltr?"Unanswered":"غير مجاب"}</span></div><div class="card stat"><strong>${uncertain}</strong><span>${ltr?"Correct but unsure":"صحيح بتخمين"}</span></div></div>
  <h2>${ltr?"Chapter breakdown":"تفصيل الفصول"}</h2><div class="grid-3">${Object.entries(breakdown).map(([key,m])=>`<div class="card stat"><strong>${m.correct}/${m.total}</strong><span>${ltr?"Chapter":"الفصل"} ${escapeHtml(key)}</span></div>`).join("")}</div>
  <h2>${ltr?"Question review":"مراجعة الأسئلة"}</h2><div class="results-list">${details.map((r,i)=>{
   const q=r.question;if(!q)return "";
   const status=r.unanswered?(ltr?"Unanswered":"غير مجاب"):r.correct?(r.confidence==="low"?(ltr?"Correct - unsure":"صح - غير متأكد"):ltr?"Correct":"صح"):ltr?"Incorrect":"خطأ";
   const selected=r.type==="numeric"?r.selected:(q.options||[]).find(o=>o.id===r.selected)?.text;
   const correct=(q.options||[]).find(o=>o.id===q.correctOptionId)?.text;
   return `<div class="card result-row ${r.correct?"correct":"wrong"}"><div class="question-meta"><span>${i+1} · ${escapeHtml(r.questionId)}</span><span class="tag">${status}</span></div>
   ${q.code?`<pre class="trace"><code>${escapeHtml(q.code)}</code></pre>`:""}<h3>${escapeHtml(localText(q.prompt))}</h3>
   ${r.selected!=null?`<p><strong>${ltr?"Your answer":"إجابتك"}:</strong> ${escapeHtml(q.type==="numeric"?r.selected:(selected||""))}</p>`:""}
   ${q.type==="mcq"?`<p><strong>${ltr?"Correct answer":"الإجابة الصحيحة"}:</strong> ${escapeHtml(localText(correct||""))}</p>`:`<p><strong>${ltr?"Expected":"القيمة المتوقعة"}:</strong> ${escapeHtml(q.answer)} ± ${escapeHtml(q.absoluteTolerance)}</p>`}
   <p>${escapeHtml(localText(q.explanation||""))}</p>${!r.correct||r.confidence==="low"?`<button class="primary review-concept" data-concept="${escapeHtml(r.conceptId)}">${ltr?"Review exact concept":"راجع المفهوم المحدد"}</button>`:""}</div>`;
  }).join("")}</div>`;
 document.querySelectorAll(".review-concept").forEach(b=>b.onclick=()=>{
  const id=b.dataset.concept,v=c.concepts.find(x=>x.id===id);if(!v)return;chapterFilter=v.chapter;const group=chapters().find(x=>String(x[0])===String(v.chapter));lessonIndex=Math.max(0,(group?.[1]||[]).findIndex(x=>x.id===id));navigate("chapters");
 });
}

function renderAdaptive(){
 const c=currentCourse(),ltr=isEnglish();
 const needs=c.concepts.filter(v=>conceptProgress(v.id).status==="Needs review"),improving=c.concepts.filter(v=>conceptProgress(v.id).status==="Improving"),untested=c.concepts.filter(v=>conceptProgress(v.id).status==="Untested");
 const queue=[...needs,...improving,...untested];
 document.getElementById("view").innerHTML=pageHead(ltr?"Adaptive Review":"المراجعة التكيفية",ltr?"Wrong and unsure answers return to the exact lesson":"الخاطئ وغير المتأكد يعود للمفهوم المحدد")+
  `<div class="grid-3"><div class="card stat"><strong>${needs.length}</strong><span>${ltr?"Needs review":"تحتاج إلى مراجعة"}</span></div><div class="card stat"><strong>${improving.length}</strong><span>${ltr?"Improving":"تحسن تدريجي"}</span></div><div class="card stat"><strong>${untested.length}</strong><span>${ltr?"Untested":"لم تُختبر بعد"}</span></div></div>
  <button class="primary" id="startTargetedRetest" ${needs.length?"":"disabled"}>${ltr?"Start targeted retest":"بدء إعادة الاختبار الموجهة"}</button>
  <h2>${ltr?"Review queue":"قائمة المراجعة"}</h2><div class="grid-2">${queue.slice(0,30).map(v=>`<div class="card chapter-card"><span class="tag">${escapeHtml(conceptProgress(v.id).status)}</span><h3>${escapeHtml(v.title)}</h3><p>${escapeHtml(v.lesson||"").slice(0,180)}</p><button class="primary adaptive-concept" data-concept="${escapeHtml(v.id)}">${ltr?"Study exact concept":"مراجعة هذا المفهوم"}</button></div>`).join("")||`<div class="card chapter-card">${ltr?"No concepts in the queue.":"لا توجد مفاهيم في قائمة المراجعة."}</div>`}</div>`;
 document.querySelectorAll(".adaptive-concept").forEach(b=>b.onclick=()=>{
  const id=b.dataset.concept,v=c.concepts.find(x=>x.id===id);
  if(!v)return;
  chapterFilter=String(v.chapter);
  const group=chapters().find(x=>String(x[0])===String(v.chapter));
  lessonIndex=Math.max(0,(group?.[1]||[]).findIndex(x=>x.id===v.id));
  navigate("chapters");
 });
 document.getElementById("startTargetedRetest").onclick=()=>{
  const weakIds=new Set(needs.map(v=>v.id));
  const ids=shuffle(c.questions.filter(q=>weakIds.has(q.conceptId))).slice(0,Math.max(10,needs.length)).map(q=>q.id);
  practice={ids,selectedConcept:null,index:0,answers:{},confidence:{},optionOrder:{}};savePractice();navigate("practice");
 };
}

function renderTools(){
 const c=currentCourse();
 if(c.id==="stat110")renderStatTools();
 else if(c.id==="math100")renderMathTools();
 else if(c.id==="cpit110")renderCpitTools();
 else document.getElementById("view").innerHTML=pageHead("أدوات الدراسة")+`<div class="card tool-panel">استخدم الدروس والتدريب السريع لمادة ISLS101.</div>`;
}
function erf(x){const sign=x<0?-1:1;x=Math.abs(x);const a1=.254829592,a2=-.284496736,a3=1.421413741,a4=-1.453152027,a5=1.061405429,p=.3275911,t=1/(1+p*x);const y=1-(((((a5*t+a4)*t+a3)*t+a2)*t+a1)*t)*Math.exp(-x*x);return sign*y;}
function normalCDF(z){return .5*(1+erf(z/Math.SQRT2));}
function renderStatTools(){
 document.getElementById("view").innerHTML=pageHead("STAT110 Study Tools","Exact formulas and limited interactive tools")+
 `<div class="grid-2"><div class="card tool-panel"><h2>Normal probability</h2><div class="tool-grid"><label>μ<input id="nm" type="number" value="0"></label><label>σ<input id="ns" type="number" value="1"></label><label>x<input id="nx" type="number" value="1"></label></div><button class="primary" id="calcNorm" style="margin-top:12px">Calculate Z / left area</button><div id="normOut"></div></div>
 <div class="card tool-panel"><h2>Z-test</h2><div class="tool-grid"><label>x̄<input id="zx" type="number" value="30.1"></label><label>μ₀<input id="zk" type="number" value="29"></label><label>σ<input id="zs" type="number" value="3.8"></label><label>n<input id="zn" type="number" value="30"></label></div><button class="primary" id="calcZ" style="margin-top:12px">Calculate z</button><div id="zOut"></div></div></div>`;
 document.getElementById("calcNorm").onclick=()=>{const mu=Number(document.getElementById("nm").value),s=Number(document.getElementById("ns").value),x=Number(document.getElementById("nx").value);if(!(s>0)){document.getElementById("normOut").textContent="σ must be positive";return;}const z=(x-mu)/s,a=normalCDF(z);document.getElementById("normOut").innerHTML=`<p>Z = ${z.toFixed(4)}; left area Φ(Z) ≈ ${a.toFixed(4)}; right area ≈ ${(1-a).toFixed(4)}</p>`;};
 document.getElementById("calcZ").onclick=()=>{const x=Number(document.getElementById("zx").value),k=Number(document.getElementById("zk").value),s=Number(document.getElementById("zs").value),n=Number(document.getElementById("zn").value);if(!(s>0&&Number.isInteger(n)&&n>0)){document.getElementById("zOut").textContent="Enter positive σ and integer n.";return;}const z=(x-k)/(s/Math.sqrt(n));document.getElementById("zOut").innerHTML=`<p>z = ${z.toFixed(4)}; right-tail p ≈ ${(1-normalCDF(z)).toFixed(4)}; two-tail p ≈ ${(2*(1-normalCDF(Math.abs(z)))).toFixed(4)}</p>`;};
}
function renderMathTools(){
 document.getElementById("view").innerHTML=pageHead("MATH100 Tools","Safe preset calculations")+
 `<div class="grid-3"><div class="card tool-panel"><h2>Distance and midpoint</h2><div class="tool-grid"><label>x₁<input id="ax" type="number" value="1"></label><label>y₁<input id="ay" type="number" value="2"></label><label>x₂<input id="bx" type="number" value="4"></label><label>y₂<input id="by" type="number" value="6"></label></div><button class="primary" id="calcGeo" style="margin-top:12px">Calculate</button><div id="geoOut"></div></div>
 <div class="card tool-panel"><h2>Degree / radian</h2><div class="tool-grid"><label>Degrees<input id="deg" type="number" value="150"></label></div><button class="primary" id="calcRad" style="margin-top:12px">Convert</button><div id="radOut"></div></div>
 <div class="card tool-panel"><h2>Quadratic</h2><div class="tool-grid"><label>a<input id="qa" type="number" value="1"></label><label>b<input id="qb" type="number" value="-1"></label><label>c<input id="qc" type="number" value="-12"></label></div><button class="primary" id="calcQuad" style="margin-top:12px">Solve real roots</button><div id="quadOut"></div></div></div>`;
 document.getElementById("calcGeo").onclick=()=>{const ax=+document.getElementById("ax").value,ay=+document.getElementById("ay").value,bx=+document.getElementById("bx").value,by=+document.getElementById("by").value,d=Math.hypot(bx-ax,by-ay);document.getElementById("geoOut").innerHTML=`<p>Distance = ${d}</p><p>Midpoint = (${((ax+bx)/2)}, ${((ay+by)/2)})</p>`;};
 document.getElementById("calcRad").onclick=()=>{const d=+document.getElementById("deg").value,r=d*Math.PI/180;document.getElementById("radOut").innerHTML=`<p>${d}° = ${r} radians</p>`;};
 document.getElementById("calcQuad").onclick=()=>{const a=+document.getElementById("qa").value,b=+document.getElementById("qb").value,c=+document.getElementById("qc").value;if(a===0){document.getElementById("quadOut").textContent="a must be nonzero.";return;}const d=b*b-4*a*c;if(d<0)document.getElementById("quadOut").innerHTML=`<p>D = ${d}; no real roots.</p>`;else{const r1=(-b+Math.sqrt(d))/(2*a),r2=(-b-Math.sqrt(d))/(2*a);document.getElementById("quadOut").innerHTML=`<p>D = ${d}; roots: ${r1}, ${r2}</p>`;}};
}
function renderCpitTools(){
 document.getElementById("view").innerHTML=pageHead("CPIT110 Trace Lab","Pre-authored examples; no arbitrary Python execution")+
 `<div class="grid-2"><div class="card tool-panel"><h2>Loop trace</h2><pre class="trace"><code>total = 0
for i in range(1, 4):
    total += i
print(total)</code></pre><button class="primary" id="traceLoop">Play trace</button><div id="traceOut"></div></div>
 <div class="card tool-panel"><h2>Fixed output cases</h2><div class="trace-line">9 / 3 → 3.0</div><div class="trace-line">-7 // 3 → -3</div><div class="trace-line">-7 % 3 → 2</div><div class="trace-line">2**3**2 → 512</div><div class="trace-line">format(.375, ".1%") → "37.5%"</div></div></div>`;
 document.getElementById("traceLoop").onclick=()=>{document.getElementById("traceOut").innerHTML=`<div class="table-wrap"><table class="compare-table"><tr><th>i</th><th>total</th><th>output</th></tr><tr><td>1</td><td>1</td><td></td></tr><tr><td>2</td><td>3</td><td></td></tr><tr><td>3</td><td>6</td><td>6</td></tr></table></div>`;};
}

document.getElementById("mainNav").addEventListener("click",e=>{const b=e.target.closest("[data-view]");if(b)navigate(b.dataset.view);});
document.getElementById("menuBtn").onclick=()=>document.getElementById("sidebar").classList.toggle("open");
document.getElementById("fontSize").oninput=e=>{state.settings.fontSize=Number(e.target.value);document.documentElement.style.fontSize=state.settings.fontSize+"px";saveState();};
document.getElementById("exportBtn").onclick=()=>{
 const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="university-study-progress.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),500);
};
document.getElementById("importBtn").onclick=()=>document.getElementById("importFile").click();
document.getElementById("importFile").onchange=e=>{
 const f=e.target.files[0];if(!f)return;const reader=new FileReader();
 reader.onload=()=>{try{
  const s=JSON.parse(reader.result);
  if(s.version!==2||typeof s.subjects!=="object"||Array.isArray(s.subjects))throw new Error("Invalid export");
  for(const c of courses){
   const subjectState=s.subjects[c.id];
   if(!subjectState||typeof subjectState!=="object"||
      typeof subjectState.slidesRead!=="object"||!Array.isArray(subjectState.completedAttempts)||
      typeof subjectState.concepts!=="object")throw new Error("Invalid subject state");
   if(subjectState.activeExam!==null&&subjectState.activeExam!==undefined){
    if(!Array.isArray(subjectState.activeExam.items)||typeof subjectState.activeExam.answers!=="object")throw new Error("Invalid active exam");
   }
  }
  state=s;s.language=s.language==="en"?"en":"ar";
  for(const c of courses){if(!state.subjects[c.id])state.subjects[c.id]=defaultCourse();}
  practice=subject().practice?clone(subject().practice):{ids:[],index:0,answers:{},confidence:{},selectedConcept:null,optionOrder:{}};
  applyDirection();saveState();toast(isEnglish()?"Progress imported":"تم استيراد التقدم");render();
 }catch(err){toast(isEnglish()?"Invalid progress file":"ملف التقدم غير صالح");}};reader.readAsText(f);
};
document.getElementById("resetBtn").onclick=()=>{
 if(confirm(isEnglish()?"Reset this subject, including its practice and exam progress?":"إعادة ضبط هذه المادة بما يشمل التدريب والاختبارات؟")){
  state.subjects[currentCourseId]=defaultCourse();
  practice={ids:[],index:0,answers:{},confidence:{},selectedConcept:null,optionOrder:{}};
  chapterFilter=null;
  lessonIndex=0;
  lessonSearchText="";
  saveState();
  toast(isEnglish()?"Subject progress reset":"تمت إعادة ضبط المادة");
  navigate("dashboard");
 }
};
function setLanguage(language){
 state.language=language==="en"?"en":"ar";
 saveState();
 document.getElementById("langAr").classList.toggle("active",state.language==="ar");
 document.getElementById("langEn").classList.toggle("active",state.language==="en");
 rotateDhikr();
 render();
}
document.getElementById("langAr").onclick=()=>setLanguage("ar");
document.getElementById("langEn").onclick=()=>setLanguage("en");

window.UNIVERSITY_STUDY={courses,diagnosticIds(courseId,chapter){
 const previous=currentCourseId;currentCourseId=courseId;
 const ids=diagnosticIds("chapter",null,chapter);
 currentCourseId=previous;
 return ids;
},validate(){
 const result={courseCounts:{},errors:[]};
 for(const c of courses){
  result.courseCounts[c.id]={concepts:c.concepts.length,questions:c.questions.length};
  const cids=new Set(c.concepts.map(v=>v.id)),qids=new Set();
  for(const q of c.questions){
   if(qids.has(q.id))result.errors.push("Duplicate question "+q.id);qids.add(q.id);
   if(!cids.has(q.conceptId))result.errors.push("Missing concept "+q.id);
   if(q.type==="mcq"&&(!q.options||!q.options.some(o=>o.id===q.correctOptionId)))result.errors.push("Bad MCQ key "+q.id);
   if(!q.explanation)result.errors.push("Missing explanation "+q.id);
  }
 }
 return result;
}};

document.documentElement.style.fontSize=(state.settings.fontSize||17)+"px";
document.getElementById("langAr").classList.toggle("active",isEnglish()==false);
document.getElementById("langEn").classList.toggle("active",isEnglish());
applyDirection();saveState();rotateDhikr();render();
setInterval(()=>{if(currentView==="exam"&&subject().activeExam?.endTime){if(Date.now()>=subject().activeExam.endTime)submitExam(true);else renderExam();}},30000);
})();


