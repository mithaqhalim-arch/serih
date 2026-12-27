const DEF_URL='https://script.google.com/macros/s/AKfycbwksZSPD8ENDXVKbpmIQh0qBuCbFRDYSOzmF8-zDE7wzsn4MRnlho0WIRPT2T2a2wI/exec';
const SH=['وجبة أ','وجبة ب','وجبة ج','وجبة د'],CATS=SH,SYS={'وجبة أ':'٢×٢','وجبة ب':'٢×٢','وجبة ج':'٧×٧','وجبة د':'٧×٧'};
const STAT=['موجود','إجازة','غياب','سجن / توقيف','تأخير','زمنية','مرضية','واجب / مفرزة','متفرقة'];
const GMAP={'موجود':'present','إجازة':'leave','غياب':'abs','سجن / توقيف':'jail','تأخير':'late','زمنية':'time','مرضية':'sick'};
const PILLS=[['present','موجود'],['leave','إجازة'],['abs','غياب'],['jail','سجن / توقيف'],['late','تأخير'],['time','زمنية'],['sick','مرضية'],['other','أخرى / واجب']];
const KEYS=['ID','الرتبة','الاسم الكامل','الفئة','الحالة','الملاحظات'];
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const grp=s=>GMAP[s]||'other',LET=c=>c.replace('وجبة ','');
const ic=n=>`<svg class="ic"><use href="#i-${n}"/></svg>`,PI={present:'present',leave:'leave',abs:'abs',jail:'jail',late:'late',time:'time',sick:'sick',other:'other'};
const away=s=>!['موجود','تأخير'].includes(s);
let rows=[],sel=new Set(),stF=null,q='',qm='',mc='',view='d',editK=null,trK=null,uid=1,timer=null,pushing=false,again=false,lastErr='';
let dirtySeq=+(localStorage.getItem('roster_dirty_seq')||0);
let url=localStorage.getItem('roster_url')||DEF_URL,zoom=+localStorage.getItem('roster_zoom')||1;

const nk=s=>String(s).replace(/[\s\u200b-\u200f\u202a-\u202e]/g,'').toLowerCase();
const migTmp=n=>TMPRE.test(n||'')?((n||'').replace(TMPRE,'').trim()+' دوام يومي').trim():(n||'');
function norm(a){if(!Array.isArray(a))return[];return a.map(o=>{const m={};
 if(Array.isArray(o))KEYS.forEach((k,i)=>m[nk(k)]=o[i]);else Object.keys(o||{}).forEach(k=>m[nk(k)]=o[k]);
 const r={_k:uid++};KEYS.forEach(k=>r[k]=String(m[nk(k)]??'').trim());
 r['الملاحظات']=migTmp(r['الملاحظات']);
 if(!r['الحالة'])r['الحالة']='موجود';if(!r['الفئة'])r['الفئة']='متفرقة';return r}).filter(r=>r['الاسم الكامل']||r.ID)}
const clean=()=>rows.map(r=>{const o={};KEYS.forEach(k=>o[k]=r[k]);return o});
const api=a=>url+(url.includes('?')?'&':'?')+'action='+a;
function lsSet(k,v){try{localStorage.setItem(k,v);return true}catch(e){toast('مساحة التخزين ممتلئة — احذف بعض الأرشيف أو خذ نسخة احتياطية');return false}}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),2300)}
function setSync(s){const b=$('#sync');b.className='badge '+s;b.title=lastErr||'';b.innerHTML=ic('cloud')+' '+({ok:'متزامن',busy:'جارٍ المزامنة…',wait:'بانتظار الإنترنت',err:'غير متزامن',off:'محلي'}[s]||'—')}
function errMsg(e){if(navigator.onLine===false)return'لا يوجد اتصال بالإنترنت — التعديلات محفوظة محلياً وستُرفع تلقائياً عند عودة الشبكة';
 return e instanceof TypeError?'فشل الاتصال بالرابط (تحقق من الإنترنت أو صلاحية النشر Anyone). ['+e.message+']':(e&&e.message?e.message:String(e))}
async function net(m,u,body){const P=window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()?Capacitor.Plugins:null;
 if(P&&P.CapacitorHttp){const o={url:u,headers:{'Content-Type':'text/plain;charset=utf-8'},responseType:'text'};if(m==='POST')o.data=body;
  const r=await P.CapacitorHttp[m.toLowerCase()](o);if(r.status>=400)throw new Error('رد الخادم '+r.status);
  const t=typeof r.data==='string'?r.data:JSON.stringify(r.data),mv=/Moved (Temporarily|Permanently)/i.test(t)&&t.match(/HREF="([^"]+)"/i);
  if(mv&&!net._d){net._d=1;try{return await net('GET',mv[1].replace(/&amp;/g,'&'))}finally{net._d=0}}
  return t}
 const r=await fetch(u,m==='POST'?{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body}:{redirect:'follow',cache:'no-store'});
 if(!r.ok)throw new Error('رد الخادم '+r.status);return r.text()}
function save(){lsSet('roster_rows',JSON.stringify(clean()));dirtySeq++;lsSet('roster_dirty','1');lsSet('roster_dirty_seq',String(dirtySeq));archSoon();
 if(!url){setSync('off');return}
 if(navigator.onLine===false){lastErr='لا يوجد اتصال بالإنترنت — ستُرفع التعديلات تلقائياً عند عودة الشبكة';setSync('wait');return}
 setSync('busy');clearTimeout(timer);timer=setTimeout(push,700)}
async function push(){
 if(!url){setSync('off');return false}
 if(navigator.onLine===false){lastErr='لا يوجد اتصال بالإنترنت — ستُرفع التعديلات تلقائياً عند عودة الشبكة';setSync('wait');return false}
 if(pushing){again=true;return false}
 pushing=true;let ok=false;const sendSeq=dirtySeq;
 try{const tx=await net('POST',api('sync'),JSON.stringify({data:clean()}));let j;
  try{j=JSON.parse(tx)}catch(_){throw new Error('رد السكربت ليس JSON صالحاً')}
  if(j.status!=='success')throw new Error('رد السكربت: '+(j.message||j.error||j.status||'غير معروف'));
  ok=true;lastErr='';
  if(dirtySeq===sendSeq){localStorage.removeItem('roster_dirty');setSync('ok')}else setSync('busy');
 }catch(e){lastErr=errMsg(e);setSync(localStorage.getItem('roster_dirty')&&navigator.onLine===false?'wait':'err')}
 pushing=false;
 if(again||dirtySeq!==sendSeq){again=false;if(navigator.onLine!==false)setTimeout(push,400)}
 return ok}
async function pull(manual){
 if(!url){setSync('off');return false}
 if(localStorage.getItem('roster_dirty')){return await push()}
 if(navigator.onLine===false){lastErr='لا يوجد اتصال بالإنترنت — يتم عرض النسخة المحفوظة محلياً';setSync('wait');if(manual)toast('لا يوجد إنترنت — البيانات محفوظة محلياً');return false}
 const startSeq=dirtySeq;setSync('busy');
 try{const tx=await net('GET',api('read'));let j;
  try{j=JSON.parse(tx)}catch(_){throw new Error(tx.trim().startsWith('<')?'الرابط يعيد صفحة HTML ['+((tx.match(/<title>([^<]*)/i)||[])[1]||tx.slice(0,60).replace(/\s+/g,' '))+'] (صلاحية النشر أو الرابط قديم).':'رد السكربت ليس JSON: '+tx.slice(0,120))}
  if(j.status!=='success')throw new Error('رد السكربت: '+(j.message||j.error||j.status||'غير معروف'));
  if(!Array.isArray(j.data))throw new Error('الرد لا يحتوي مصفوفة data.');
  if(dirtySeq!==startSeq||localStorage.getItem('roster_dirty')){await push();return false}
  const d=norm(j.data);
  if(!d.length&&j.data.length)throw new Error('أسماء الأعمدة غير مطابقة. أول صف: '+JSON.stringify(j.data[0]).slice(0,150));
  if(d.length){rows=d;lsSet('roster_rows',JSON.stringify(clean()));lastErr='';setSync('ok');render();if(manual)toast('تم التحديث من الجدول')}
  else if(rows.length){return await push()}else{lastErr='';setSync('ok');render()}
  return true
 }catch(e){lastErr=errMsg(e);setSync(localStorage.getItem('roster_dirty')?'wait':'err');if(manual)alert('تعذّرت القراءة:\n'+lastErr);return false}}

const selShifts=()=>sel.size?SH.filter(c=>sel.has(c)):SH;
const pc=a=>a.filter(r=>r['الحالة']==='موجود').length;
function lab(){const L=SH.slice(0,2).filter(c=>!sel.size||sel.has(c)).map(LET);return L.length===2?'وجبتين أ و ب':L.length===1?'وجبة '+L[0]:''}
const boxLab=()=>'الموجود الحالي'+(lab()?' — '+lab():'');
const selH=r=>{const s=r['الحالة'];const o=(STAT.includes(s)?STAT:[...STAT,s]).map(x=>`<option ${x===s?'selected':''}>${esc(x)}</option>`).join('')+'<option value="__c">+ حالة مخصصة...</option>';return `<select class="st g-${grp(s)}" data-a="st">${o}</select>`};
const pad=n=>String(n).padStart(2,'0');

const fmtD=e=>e?e.slice(8)+'/'+e.slice(5,7)+'/'+e.slice(0,4):'';
const TMPRE=/\s*مؤقت \(([أبجد ]+)\) إلى (\d{4}-\d{2}-\d{2})/;
const MMPT=.3528,FF='"IBM Plex Sans Arabic",Tahoma,sans-serif';let _cx;
const emw=(t,w=500)=>{_cx=_cx||document.createElement('canvas').getContext('2d');_cx.font=`${w} 100px ${FF}`;return _cx.measureText(String(t)).width/100};
const noteOf=r=>{const s=r['الحالة'],n=cleanNote(r),h=s==='موجود'||s==='متفرقة';return (h?'':s)+(n?(h?'':' — ')+n:'')};
const TKEYS=['present','leave','abs','jail','late','time','sick','other'],TG={n:'i',k:'em',m:'b',t:'u'};
let PG;try{PG=JSON.parse(localStorage.getItem('roster_page'))}catch(e){}
PG=Object.assign({orient:'p',m:10,pages:1,fs:0,cols:0,wr:0,wn:0,nfit:'s'},PG||{});
const savePG=()=>lsSet('roster_page',JSON.stringify(PG));
const geo=(pg=PG)=>{const l=pg.orient==='l',pw=l?297:210,ph=l?210:297,m=Math.max(0,Math.min(30,+pg.m||0));return {l,pw,ph,m,cw:pw-2*m,ch:ph-2*m,R:pw-m}};
let dateOv=null;
const docNow=()=>dateOv?new Date(dateOv+'T12:00:00'):new Date();
const sets=()=>{const ss=selShifts(),inS=rows.filter(r=>inSel(r,ss));return {ss,inS,M:inS.filter(r=>!away(r['الحالة'])),S:rows.filter(r=>(inSel(r,ss)&&away(r['الحالة']))||!SH.includes(r['الفئة']))}};
const cleanNote=r=>stripTok(r['الملاحظات']).replace(/حتى (\d{4})-(\d{2})-(\d{2})/,'حتى $3/$2/$1');
const sigDate=s=>fmtD(s.date||dateOv||dstr());
const sigHtml=a=>`<div class="sg" style="grid-template-columns:repeat(${a.length},1fr)">${a.map(g=>`<div class="sgb"><span>${esc(g.rank)||'&nbsp;'}</span><b>${esc(g.name)||'&nbsp;'}</b><span>${esc(g.pos)||'&nbsp;'}</span><span>التاريخ : ${sigDate(g)}</span></div>`).join('')}</div>`;
const tableHtml=st=>`<table class="rt"><thead><tr>${st.heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${st.rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
function repScope(){const all=!sel.size;return {all,R:all?rows:rows.filter(r=>sel.has(r['الفئة']))}}
function repStats(sc){const c={};sc.R.forEach(r=>{const k=grp(r['الحالة']);c[k]=(c[k]||0)+1});
 return {heads:['الوجبة','القوة','موجود','إجازة','غياب','سجن','تأخير','زمنية','مرضية','أخرى'],rows:[[sc.all?'جميع الوجبات':(lab()||'الوجبات المحددة'),sc.R.length,...TKEYS.map(k=>c[k]||0)]],h:8+6.5+5}}
function layoutDoc(d,pg=PG){
 const g=geo(pg),E=d.E,R=E.filter(e=>!e.sec),mx=f=>Math.max(0,...R.map(f)),hasSec=E.some(e=>e.sec);
 const em={
  n:Math.max(emw(String(d.maxN||1),500),emw('ت',700))*1.05,
  k:Math.max(mx(e=>emw(e.k,500)),emw('الرتبة',700))*1.08,
  m:Math.max(mx(e=>emw(e.m,700)),emw('الاسم',700))*1.10,
  t:Math.max(mx(e=>emw(e.t,500)),emw('ملاحظات',700))*1.05
 };
 const PAD=2.9,NMIN=12,GAP=6,nc=4,sg=d.sig.length?34:0,top1=d.top,topN=10;
 const wr=Math.max(0,+pg.wr||0),wn=Math.max(0,+pg.wn||0);
 const cands=pg.cols>0?[pg.cols]:(g.l?[1,2,3,4]:[1,2,3]),manual=pg.fs>0,z=Math.max(.6,Math.min(1,zoom));
 const rowsOf=(h,rh)=>Math.max(0,Math.floor(h/rh)-1-(hasSec?1:0));
 const capOf=(c,rh,P)=>P===1?c*rowsOf(g.ch-top1-sg,rh):c*(rowsOf(g.ch-top1,rh)+(P-2)*rowsOf(g.ch-topN,rh)+rowsOf(g.ch-topN-sg,rh));
 const calcWs=(W,f,c)=>{
  const w=k=>em[k]*f*MMPT+PAD;
  let wn0=w('n'),wk0=wr>0?wr:w('k'),wt0=wn>0?wn:Math.max(NMIN,c>=2?Math.min(w('t'),W*.24):w('t'));
  const minM=16;
  if(wn0+wk0+wt0>W-minM){
   let ov=(wn0+wk0+wt0)-(W-minM);
   if(wn===0&&wt0>NMIN){const cut=Math.min(ov,wt0-NMIN);wt0-=cut;ov-=cut}
   if(ov>0&&wr===0&&wk0>11){const cut=Math.min(ov,wk0-11);wk0-=cut;ov-=cut}
  }
  return {n:wn0,k:wk0,t:wt0};
 };
 let best=null;
 for(const c of cands){
  const W=(g.cw-(c-1)*GAP)/c;
  const fixedW=(wr>0?wr:0)+(wn>0?wn:0);
  const flexBase=em.n+em.m+(wr>0?0:em.k);
  const autoN=wn>0?0:NMIN,autoPads=(nc-(wr>0?1:0)-(wn>0?1:0))*PAD;
  const tEff=wn>0?0:(c>=2?Math.min(em.t,em.m*.55):em.t);
  const fsA=(W-fixedW-autoPads-autoN)/(flexBase*MMPT);
  const fsB=(W-fixedW-autoPads)/((flexBase+tEff)*MMPT);
  const fw=Math.max(3,((tEff*fsA*MMPT<=NMIN?fsA:fsB)*.96));
  let rh,fs,P,ok=true;
  if(manual){fs=pg.fs;rh=Math.max(3.2,fs*MMPT*1.4);P=1;while(capOf(c,rh,P)<E.length&&P<12)P++;ok=fw>=fs;
   const sc=ok?1000-(P*10+c):fw;if(!best||sc>best.sc)best={c,rh,fs,P,W,sc,ok}}
  else{const N=Math.max(1,(pg.pages|0)||1);rh=d.rhMax||9.5;while(rh>3&&capOf(c,rh,N)<E.length)rh=+(rh-.1).toFixed(2);
   P=1;while(capOf(c,rh,P)<E.length&&P<12)P++;fs=Math.min(rh/MMPT/1.4,fw,d.fsMax||14);
   if(!best||fs>best.fs+1e-6)best={c,rh,fs,P,W,ok}}
 }
 const c=best.c,rh=best.rh,P=best.P,f=manual?best.fs:best.fs*z,ws=calcWs(best.W,f,c);
 const nameW=Math.max(0,best.W-(ws.n+ws.k+ws.t)),minNameW=em.m*f*MMPT+PAD,nameTight=nameW+0.4<minNameW;
 const caps=[];
 for(let p=1;p<=P;p++)caps.push(c*rowsOf(p===1?g.ch-top1-(P===1?sg:0):g.ch-topN-(p===P?sg:0),rh));
 const chunks=[];let i=0;
 for(let p=0;p<P;p++){let n=p===P-1?E.length-i:Math.min(caps[p],E.length-i),ch=E.slice(i,i+n);
  if(p<P-1&&ch.length&&ch[ch.length-1].sec){ch.pop();n--}chunks.push(ch);i+=n}
 if(i<E.length)chunks[P-1]=chunks[P-1].concat(E.slice(i));
 const pgs=chunks.map(ch=>{const per=Math.max(1,Math.ceil(ch.length/c)),cl=[];for(let j=0;j<c;j++)cl.push(ch.slice(j*per,(j+1)*per));
  for(let j=0;j<c-1;j++){const a=cl[j];if(a.length&&a[a.length-1].sec)cl[j+1].unshift(a.pop())}return cl});
 return {c,rh,fs:f,ws,W:best.W,nameW,minNameW,nameTight,P,pgs,g,ok:best.ok&&!nameTight,gt:d.cols.map(q=>q==='m'?'1fr':ws[q].toFixed(2)+'mm').join(' ')};
}
function buildDoc(mode,pg=PG){
 const now=docNow(),day=now.toLocaleDateString('ar-IQ',{weekday:'long'}),dsx=`${now.getFullYear()}/${pad(now.getMonth()+1)}/${pad(now.getDate())}`;
 const d={mode,date:dsx.replace(/\//g,'-'),sig:SIG.on?SIG.list:[],E:[],top:16,cols:['n','k','m','t'],heads:['ت','الرتبة','الاسم','ملاحظات']};
 if(mode==='sheet'){
  const {inS,M,S}=sets();d.title=`موجود السرية الثالثة ليوم ${day} ${dsx}`;
  d.box={title:sel.size?lab():'جميع الوجبات',items:[['الموجود الكلي :',inS.length],['الموجود الحالي :',M.length],['المتفرقة :',S.length]]};d.top+=19;
  M.forEach((r,i)=>d.E.push({n:i+1,k:r['الرتبة'],m:r['الاسم الكامل'],t:noteOf(r)}));
  if(S.length)d.E.push({sec:'المتفرقة'});
  S.forEach((r,i)=>d.E.push({n:i+1+M.length,k:r['الرتبة'],m:r['الاسم الكامل'],t:noteOf(r)}));
  d.maxN=M.length+S.length;d.rhMax=8;d.fsMax=13;
 }else{
  const sc=repScope(),R=sc.R,S=R.filter(r=>away(r['الحالة']));
  d.title='تقرير الموقف التفصيلي — السرية الثالثة';d.sub=`${sc.all?'جميع الوجبات':(lab()||'')}${sc.all||lab()?' — ':''}ليوم ${day} ${dsx}`;d.top+=6;
  d.kpi=[['القوة الكلية',R.length],['الموجود',R.length-S.length],['المتفرقة',S.length]];d.top+=18;
  d.table=repStats(sc);d.top+=d.table.h;
  d.E.push({sec:S.length?'المتفرقة':'لا توجد حالات متفرقة'});
  S.forEach((r,i)=>{let t=noteOf(r);if(r['الحالة']==='إجازة'){const e=leaveEnd(r);if(e){const dl=daysLeft(e);if(dl<=1)t+=dl<0?' (انتهت)':dl===0?' (اليوم)':' (غداً)'}}
   d.E.push({n:i+1,k:r['الرتبة'],m:r['الاسم الكامل'],t})});
  d.maxN=S.length;d.rhMax=7.5;d.fsMax=12;
 }
 d.L=layoutDoc(d,pg);return d;
}
function docHtml(d){const L=d.L,g=L.g,nf=PG.nfit!=='c'?' nf':'';
 const cw=c=>c==='m'?'flex:1 1 0%;min-width:0;':`flex:0 0 ${L.ws[c].toFixed(2)}mm;`;
 const stR=`display:flex;flex-direction:row;align-items:stretch;width:100%;height:${L.rh.toFixed(2)}mm;line-height:${L.rh.toFixed(2)}mm;font-size:${L.fs.toFixed(2)}pt;color:#000;box-sizing:border-box;border:.5pt solid #000;border-top:0;`;
 const stC=(c,isH)=>`display:block;${cw(c)}height:100%;overflow:hidden;white-space:nowrap;color:#000;font-style:normal;text-decoration:none;box-sizing:border-box;padding:0 ${c==='n'?'0':'1.2mm'};text-align:${c==='n'?'center':'right'};border-left:${c==='t'?'0':'.5pt solid #000'};font-weight:${isH||c==='m'?'700':'500'};`;
 const hd=`<div class="pr h${nf}" style="${stR}background:#d9d9d9;border-top:.8pt solid #000;">${d.cols.map((c,i)=>`<${TG[c]} style="${stC(c,true)}">${d.heads[i]}</${TG[c]}>`).join('')}</div>`;
 const row=e=>e.sec?`<div class="ps" style="height:${L.rh.toFixed(2)}mm;line-height:${L.rh.toFixed(2)}mm;font-size:${L.fs.toFixed(2)}pt;font-weight:700;text-align:center;background:#c4c4c4;color:#000;border:.5pt solid #000;border-top:0;">${esc(e.sec)}</div>`:`<div class="pr${e.n%2===0?' z':''}${nf}" style="${stR}${e.n%2===0?'background:#f1f3f6;':''}">${d.cols.map(c=>`<${TG[c]} style="${stC(c,false)}">${esc(e[c])}</${TG[c]}>`).join('')}</div>`;
 return L.pgs.map((pc,p)=>{let h=`<div class="page" style="width:${g.pw}mm;height:${g.ph}mm;padding:${g.m}mm">`;
  if(p===0){h+=`<h1>${esc(d.title)}</h1>`;
   if(d.sub)h+=`<div class="sub">${esc(d.sub)}</div>`;
   if(d.box)h+=`<div class="pb1">${d.box.title?`<div class="pbt">${esc(d.box.title)}</div>`:''}<div class="pbr">${d.box.items.map(([l,v])=>`<span><label>${l}</label><b>${v}</b></span>`).join('')}</div></div>`;
   if(d.kpi)h+=`<div class="kp" style="grid-template-columns:repeat(${d.kpi.length},1fr)">${d.kpi.map(([l,v])=>`<div><label>${l}</label><b>${v}</b></div>`).join('')}</div>`;
   if(d.table)h+=tableHtml(d.table)}
  else h+=`<div class="ct">${esc(d.title)} — صفحة ${p+1} من ${L.P}</div>`;
  h+=`<div class="hd">${hd.repeat(L.c)}</div><div class="pc">${pc.map(c=>`<div class="pcc">${c.map(row).join('')}</div>`).join('')}</div>`;
  if(p===L.P-1&&d.sig.length)h+=sigHtml(d.sig);
  return h+'</div>'}).join('')}
function fitCells(baseFs){
 if(PG.nfit==='c')return;
 document.querySelectorAll('#pr .pr:not(.h) > *').forEach(el=>{
  const cw=el.clientWidth,sw=el.scrollWidth;
  if(cw>0&&sw>cw+1){el.style.fontSize=Math.max(baseFs*0.52,baseFs*(cw-1.5)/sw).toFixed(2)+'pt'}
 })}
let pvMode='sheet',pvArch=null,pvFromArch=false,DOC=null;
function makeDoc(pg=PG){if(pvArch&&ARCH[pvArch]){const keep=rows;rows=arcRows(ARCH[pvArch]);dateOv=pvArch;try{return buildDoc(pvMode,pg)}finally{rows=keep;dateOv=null}}return buildDoc(pvMode,pg)}
function renderDoc(){DOC=makeDoc();const L=DOC.L,g=L.g;
 $('#pgst').textContent=`@page{size:${g.pw}mm ${g.ph}mm;margin:0}`;
 $('#pr').style.cssText=`--c:${L.c};--gt:${L.gt};--rh:${L.rh.toFixed(2)}mm;--fs:${L.fs.toFixed(2)}pt`;
 $('#pr').innerHTML=docHtml(DOC);fitCells(L.fs);
 $('#pvs').style.setProperty('--pw',g.pw);$('#pvs').style.setProperty('--ph2',L.P*g.ph+(L.P-1)*6);
 $('#zv').textContent=PG.fs>0?PG.fs+'pt':Math.round(Math.max(.6,Math.min(1,zoom))*100)+'%';
 const warn=$('#pvWarn');
 if(L.nameTight||!L.ok){warn.hidden=false;warn.textContent=`⚠ عرض عمود الاسم (${L.nameW.toFixed(0)} ملم) أضيق من أطول اسم (${L.minNameW.toFixed(0)} ملم) — `+(PG.nfit!=='c'?'تم تصغير النص الطويل تلقائياً ليظهر كاملاً.':'عدّل عرض الأعمدة أو الخط من «الصفحة».')}
 else warn.hidden=true;
 $('#pvTag').hidden=!pvArch;if(pvArch)$('#pvTag').textContent='أرشيف '+fmtD(pvArch);fitPv()}

function fitPv(){const g=geo();$('#pvs').style.setProperty('--s',Math.min(1.5,(Math.min(innerWidth,900)-20)/(g.pw*3.7795)).toFixed(3))}
function render(){
 const ss=selShifts(),inS=rows.filter(r=>inSel(r,ss)),M=inS.filter(r=>!away(r['الحالة'])),S=rows.filter(r=>(inSel(r,ss)&&away(r['الحالة']))||!SH.includes(r['الفئة'])),t=q.trim().toLowerCase();
 const now=new Date(),day=now.toLocaleDateString('ar-IQ',{weekday:'long'}),dsx=`${now.getFullYear()}/${pad(now.getMonth()+1)}/${pad(now.getDate())}`;
 $('#dt').textContent=day+' '+dsx;
 $('#shifts').innerHTML=SH.map(c=>`<button class="${sel.has(c)?'on':''}" data-c="${c}"><b>وجبة ${LET(c)}</b><span>دوام ${SYS[c]}</span><small>الموجود : ${rows.filter(r=>inSel(r,[c])&&!away(r['الحالة'])).length}</small></button>`).join('')+`<button class="all ${sel.size?'':'on'}" data-all><b>جميع<br>الوجبات</b><small>الموجود : ${rows.filter(r=>!away(r['الحالة'])).length}</small></button>`;
 const pct=inS.length?Math.round(M.length/inS.length*100):0,pctS='\u200E'+pct+'%\u200E';
 $('#boxes').hidden=!sel.size;$('#boxes').innerHTML=`<div class="cb p">${ic('users')}<label>${boxLab()}</label><b>${M.length}</b><span>من ${inS.length} — ${pctS}</span><i class="bar"><i style="width:${pct}%"></i></i></div><div class="cb s">${ic('layers')}<label>المتفرقة</label><b>${S.length}</b><span>منتسب</span></div>`;
 const cnt={};[...M,...S].forEach(r=>{const g=grp(r['الحالة']);cnt[g]=(cnt[g]||0)+1});
 const selTxt=sel.size?(sel.size===1?'وجبة ('+LET([...sel][0])+')':'الوجبات ('+SH.filter(c=>sel.has(c)).map(LET).join(' و ')+')'):'جميع الوجبات',totS=M.length+S.length;
 $('#svc').textContent=selTxt;$('#stn').textContent=totS;
 $('#stsel').innerHTML=SH.map(c=>`<button class="mc ${sel.has(c)?'on':''}" data-c="${c}">وجبة ${LET(c)}</button>`).join('')+`<button class="mc ${sel.size?'':'on'}" data-all>جميع الوجبات</button>`;
 $('#stp').innerHTML=PILLS.map(([k,l])=>`<button class="stt g-${k}" data-s="${k}">${ic(PI[k])}<span>${l}</span><b>${cnt[k]||0}</b></button>`).join('');
 const away0=[...M,...S].filter(r=>r['الحالة']!=='موجود').length;$('#bReset').disabled=!away0;
 const sec=(el,title,arr,off=0)=>{const L=arr.map((r,i)=>[r,i+1+off]).filter(([r])=>!t||[r['الاسم الكامل'],r['الرتبة'],r.ID].some(v=>String(v).toLowerCase().includes(t)));
  $(el).innerHTML=`<h2><span>${title}</span><small>${L.length===arr.length?arr.length:L.length+' من '+arr.length}</small></h2>`+(L.map(([r,i])=>{const g=grp(r['الحالة']);
   return `<div class="rw ${g==='present'?'':'nz'}" style="--c:var(--${g==='present'?'ok':g})" data-k="${r._k}"><span class="sq">${i}</span><span class="nm">${esc(r['الاسم الكامل'])}<small class="rk2">${[esc(r['الرتبة']),(r['الحالة']==='إجازة'&&leaveEnd(r))?'حتى '+fmtD(leaveEnd(r)).slice(0,5):''].filter(Boolean).join(' · ')}${isDaily(r)&&!ss.includes(r['الفئة'])?'<span class="tmp">دوام يومي</span>':''}</small></span>${selH(r)}</div>`}).join('')||'<div class="emp">لا توجد أسماء</div>')};
 sec('#lM',ic('users')+' القوة الفعلية'+(lab()?' — '+lab():''),M,0);sec('#lS',ic('layers')+' المتفرقة',S,M.length);
 $('#seg').innerHTML=`<button class="${lt==='m'?'on':''}" data-lt="m">${ic('users')}<span>القوة الفعلية</span><b>${M.length}</b></button><button class="s ${lt==='s'?'on':''}" data-lt="s">${ic('layers')}<span>المتفرقة</span><b>${S.length}</b></button>`;
 $('#lM').hidden=lt!=='m';$('#lS').hidden=lt!=='s';
 if(mc==='__none'&&!rows.some(r=>!SH.includes(r['الفئة'])))mc='';
 const mgl=mg(),nn0=rows.filter(r=>!SH.includes(r['الفئة'])).length,MC=[['','الكل',rows.length],...SH.map(c=>[c,c,rows.filter(r=>r['الفئة']===c).length])];if(nn0)MC.push(['__none','بدون وجبة',nn0]);
 $('#mcs').innerHTML=MC.map(([v,l,n])=>`<button class="mc ${mc===v?'on':''}" data-mc="${v}">${l}<small>${n}</small></button>`).join('');
 $('#mcnt').textContent=`المعروض ${mgl.length} من ${rows.length}`;
 $('#ml').innerHTML=mgl.map((r,i)=>{const g=grp(r['الحالة']),e=r['الحالة']==='إجازة'?leaveEnd(r):null,dy=isDaily(r);
  return `<div class="mpc${exK===r._k?' ex':''}" data-k="${r._k}" style="--c:var(--${g==='present'?'ok':g})"><div class="mph" data-a="ex"><button class="mseq" data-a="mv" title="تغيير التسلسل">${i+1}</button><div><div class="mpn">${esc(r['الاسم الكامل'])}</div><div class="mps">${r['الرتبة']?`<span>${esc(r['الرتبة'])}</span>`:''}<span class="msh">${esc(r['الفئة']||'بدون وجبة')}</span>${dy?'<span class="tmp">دوام يومي</span>':''}${e?`<span>حتى ${fmtD(e)}</span>`:''}</div></div><span class="stb"><i class="dot"></i>${esc(r['الحالة'])}</span><span class="chv">${ic('chev')}</span></div>
<div class="mpb"><div><div class="mpbi"><div class="mrow">${selH(r)}<input class="nt" data-a="nt" value="${esc(userNote(r))}" placeholder="ملاحظة"></div>
<div class="mac"><button class="mab q" data-a="mv"><span class="tt">ت</span>تغيير التسلسل</button><button class="mab${dy?' on':''}" data-a="dy">${ic('late')}دوام يومي</button><button class="mab" data-a="ed">${ic('edit')}تعديل</button><button class="mab" data-a="tr">${ic('move')}نقل</button><button class="mab d" data-a="del">${ic('trash')}حذف</button></div></div></div></div></div>`}).join('')||'<div class="emp">لا توجد نتائج مطابقة</div>';
 const orp=rows.filter(r=>!SH.includes(r['الفئة']));$('#orph').hidden=!orp.length;$('#orph').textContent=orp.length?`⚠ ${orp.length} منتسب بدون وجبة (يظهرون في المتفرقة). حدّد وجبتهم من «تعديل» أو «نقل». يمكنك عرضهم باختيار «بدون وجبة» من الفلتر.`:'';
 if(!$('#pv').hidden)renderDoc();setHH();
}
const ncard=(r,i,k)=>{const e=r['الحالة']==='إجازة'?leaveEnd(r):null,d=e?daysLeft(e):null,tag=e?(d<0?'انتهت':d===0?'تنتهي اليوم':d===1?'تنتهي غداً':'باقي '+d+' أيام'):'';
 return `<div class="nc" data-k="${r._k}"><div class="nc1"><span class="nsq">${i+1}</span><div class="nin"><b>${esc(r['الاسم الكامل'])}</b><small>${esc(r['الرتبة'])}${r['الرتبة']?' · ':''}${esc(r['الفئة']||'بدون وجبة')}${e?' · حتى '+fmtD(e):''}</small></div>${tag?`<span class="ntg">${tag}</span>`:''}</div><div class="nc2">${selH(r)}${k==='leave'?`<button class="nbk ext" data-a="lvx">تمديد</button>`:''}${k!=='present'?`<button class="nbk" data-a="bk">${ic('present')} موجود</button>`:''}</div></div>`};
function openSt(k){const ss=selShifts(),L=rows.filter(r=>(inSel(r,ss)||!SH.includes(r['الفئة']))&&grp(r['الحالة'])===k),nm=PILLS.find(p=>p[0]===k)[1],by={};
 L.forEach(r=>{const c=r['الفئة']?LET(r['الفئة']):'؟';by[c]=(by[c]||0)+1});
 $('#dN').style.setProperty('--c',`var(--${k==='present'?'ok':k})`);
 $('#nH').innerHTML=`<div class="nh1"><span class="nic">${ic(PI[k])}</span><div><b>${nm}</b><small>${L.length} منتسب${Object.keys(by).length?' — '+Object.entries(by).map(([c,n])=>c+' '+n).join(' · '):''}</small></div><button class="nx" data-close>${ic('close')}</button></div>`;
 $('#nL').innerHTML=L.length?L.map((r,i)=>ncard(r,i,k)).join(''):`<div class="nem">${ic(PI[k])}<b>لا يوجد أحد في هذه الحالة</b><small>يظهر هنا كل من تضع له هذه الحالة</small></div>`;
 curSt=k;if(!$('#dN').open)$('#dN').showModal()}

// events
const rowOf=el=>rows.find(r=>r._k==el.closest('[data-k]').dataset.k);
document.addEventListener('change',e=>{if(e.target.dataset.a!=='st')return;const r=rowOf(e.target);let v=e.target.value;
 if(v==='__c'){v=(prompt('اكتب الحالة الجديدة:')||'').trim();if(!v){render();return}}
 if(v==='إجازة'&&r['الحالة']!=='إجازة'){openLeave(r);return}setStatus(r,v);save();render();if(curSt&&$('#dN').open)openSt(curSt)});
document.addEventListener('input',e=>{if(e.target.dataset.a==='nt'){setUserNote(rowOf(e.target),e.target.value);save()}});
function setView(v,pushH=true){if(view===v)return;view=v;document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x.dataset.v===v));
 $('#vd').hidden=v!=='d';$('#vm').hidden=v!=='m';$('#vs').hidden=v!=='s';
 $('#ttl').textContent={d:'الموقف اليومي',s:'الموقف العددي',m:'إدارة الأفراد'}[v];
 document.body.classList.toggle('fixv',v==='s');setVH();$('#dt').hidden=v!=='d';document.querySelector('.tl2').hidden=v!=='d';setHH();window.scrollTo(0,0);
 if(pushH&&history.pushState&&!CAP())try{history.pushState({v},'')}catch(_){}}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.all!==undefined){sel.clear();render()}
 else if(b.dataset.c){sel.has(b.dataset.c)?sel.delete(b.dataset.c):sel.add(b.dataset.c);if(sel.size===4)sel.clear();render()}
 else if(b.dataset.s)openSt(b.dataset.s)
 else if(b.dataset.v)setView(b.dataset.v)
 else if(b.dataset.a==='ed')openP(rowOf(b));
 else if(b.dataset.a==='tr'){const r=rowOf(b);trK=r._k;$('#tN').textContent=r['الاسم الكامل']+' — حالياً: '+r['الفئة'];$('#tC').innerHTML=CATS.filter(c=>c!==r['الفئة']).map(c=>`<option>${c}</option>`).join('');$('#dT').showModal()}
 else if(b.dataset.a==='del'){const r=rowOf(b);if(confirm('حذف «'+r['الاسم الكامل']+'» نهائياً؟')){const sn=JSON.stringify(rows);rows=rows.filter(x=>x!==r);save();render();snack('تم حذف '+r['الاسم الكامل'],sn)}}
 else if(b.dataset.a==='bk'){setStatus(rowOf(b),'موجود');save();render();if(curSt&&$('#dN').open)openSt(curSt)}
 else if(b.dataset.qv){$('#qV').value=b.dataset.qv==='first'?1:mg().length}
 else if(b.dataset.lt){lt=b.dataset.lt;render()}
 else if(b.dataset.mp){$('#kM').value=b.dataset.mp;updKInfo()}
 else if(b.dataset.kw){const [wr,wn]=b.dataset.kw.split(',');$('#kWr').value=wr;$('#kWn').value=wn;updKInfo()}
 else if(b.dataset.ar){const k=b.closest('.ac').dataset.d;if(b.dataset.ar==='del'){if(confirm('حذف أرشيف '+fmtD(k)+'؟')){delete ARCH[k];archSave();renderArch()}}else viewArch(k,b.dataset.ar)}
 else if(b.dataset.mc!==undefined){mc=b.dataset.mc;render()}
 else if(b.dataset.a==='dy'){const r=rowOf(b);setDaily(r,!isDaily(r));save();render();toast(isDaily(r)?'تم تفعيل الدوام اليومي':'تم إيقاف الدوام اليومي')}
 else if(b.dataset.gx!==undefined){const l=readSig();l.splice(+b.dataset.gx,1);$('#gL').innerHTML=gHtml(l)}
 else if(b.dataset.ld){$('#lD').value=b.dataset.ld;updLE()}
 else if(b.dataset.a==='lvx')openLeave(rowOf(b),true)
 else if(b.dataset.a==='mv')moveTo(rowOf(b))
 else if(b.hasAttribute('data-close'))b.closest('dialog').close()});
$('#q').oninput=e=>{q=e.target.value;render()};$('#qm').oninput=e=>{qm=e.target.value;render()};
$('#bReset').onclick=()=>{const ss=selShifts(),L=rows.filter(r=>(inSel(r,ss)||!SH.includes(r['الفئة']))&&r['الحالة']!=='موجود');
 if(L.length&&confirm(`إعادة ${L.length} منتسب إلى حالة «موجود»؟`)){const sn=JSON.stringify(rows);L.forEach(r=>setStatus(r,'موجود'));save();render();snack('تمت إعادة '+L.length+' منتسب إلى موجود',sn)}};

// add / edit / transfer
$('#fCt').innerHTML='<option value="">— اختر الوجبة —</option>'+CATS.map(c=>`<option>${c}</option>`).join('');$('#fCt').required=true;
$('#fSt').innerHTML=STAT.map(s=>`<option>${s}</option>`).join('')+'<option value="__c">+ حالة مخصصة...</option>';
$('#fSt').onchange=e=>{$('#fStC').style.display=e.target.value==='__c'?'block':'none'};
function openP(r){editK=r?r._k:null;$('#pT').textContent=r?'تعديل بيانات منتسب':'إضافة منتسب جديد';
 $('#fID').value=r?r.ID:'';$('#fRk').value=r?r['الرتبة']:'';$('#fNm').value=r?r['الاسم الكامل']:'';
 $('#fCt').value=r?r['الفئة']:(CATS.includes(mc)?mc:CATS[0]);$('#fNt').value=r?userNote(r):'';
 const s=r?r['الحالة']:'موجود';if(STAT.includes(s)){$('#fSt').value=s;$('#fStC').style.display='none'}else{$('#fSt').value='__c';$('#fStC').style.display='block';$('#fStC').value=s}
 $('#dP').showModal()}
$('#bAdd').onclick=()=>openP(null);
$('#fP').onsubmit=()=>{let st=$('#fSt').value;if(st==='__c')st=$('#fStC').value.trim()||'موجود';
 let id=$('#fID').value.trim();if(!id)id=String(Math.max(0,...rows.map(r=>parseInt(r.ID)||0))+1);
 const d={ID:id,'الرتبة':$('#fRk').value.trim(),'الاسم الكامل':$('#fNm').value.trim(),'الفئة':$('#fCt').value,'الحالة':st,'الملاحظات':$('#fNt').value.trim()};
 if(editK){const r0=rows.find(r=>r._k===editK),nv=d['الملاحظات'];delete d['الملاحظات'];Object.assign(r0,d);if(r0['الحالة']!=='إجازة')r0['الملاحظات']=(r0['الملاحظات']||'').replace(LVRE,'').trim();setUserNote(r0,nv)}else rows.push({_k:uid++,...d});
 if(rows.filter(r=>r.ID===id).length>1)toast('تنبيه: الرقم الإحصائي مكرر');save();render()};
$('#fT').onsubmit=()=>{const r=rows.find(x=>x._k===trK);if(r){r['الفئة']=$('#tC').value;save();render();toast('تم النقل إلى '+r['الفئة'])}};

// preview / pdf / sync / backup
let lt='m';
// ===== archive =====
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),ARCH_MAX=180;
let ARCH={};try{ARCH=JSON.parse(localStorage.getItem('roster_arch'))||{}}catch(e){ARCH={}}
const arcRows=rec=>rec.rows.map((a,i)=>{const r={_k:-(i+1)};KEYS.forEach((kk,j)=>r[kk]=a[j]||'');return r});
function archSave(){const ks=Object.keys(ARCH).sort();while(ks.length>ARCH_MAX)delete ARCH[ks.shift()];
 for(let i=0;i<6;i++){try{localStorage.setItem('roster_arch',JSON.stringify(ARCH));return}catch(e){const k=Object.keys(ARCH).sort();if(k.length<=2)return;for(let j=0;j<Math.min(30,k.length-2);j++)delete ARCH[k[j]]}}}
function snap(date,fill){if(!rows.length)return;ARCH[date]={t:Date.now(),rows:rows.map(r=>KEYS.map(kk=>r[kk]))};if(fill)ARCH[date].fill=1;archSave()}
function archFill(){const today=dstr(),ks=Object.keys(ARCH).sort();if(!ks.length){snap(today,0);return}
 const d=new Date(ks[ks.length-1]+'T12:00:00');for(;;){d.setDate(d.getDate()+1);const k=ymd(d);if(k>=today)break;snap(k,1)}
 if(!ARCH[today])snap(today,0)}
let _as,_lastDay='',_finalDay='';
const archSoon=()=>{clearTimeout(_as);_as=setTimeout(()=>snap(dstr(),0),2000)};
function archTick(){const n=new Date(),t=dstr();if(_lastDay&&t!==_lastDay)archFill();_lastDay=t;
 if(n.getHours()*60+n.getMinutes()>=1410&&_finalDay!==t){snap(t,0);_finalDay=t}}
setInterval(archTick,30000);
function renderArch(){const ks=Object.keys(ARCH).sort().reverse(),today=dstr();
 $('#aL').innerHTML=ks.length?ks.map(k=>{const a=ARCH[k].rows,n=a.length,S=a.filter(r=>away(r[4])).length,dd=new Date(k+'T12:00:00');
  return `<div class="ac" data-d="${k}"><div class="ach"><b>${dd.toLocaleDateString('ar-IQ',{weekday:'long'})} ${fmtD(k)}</b>${k===today?'<em class="tg1">اليوم · جارٍ</em>':ARCH[k].fill?'<em class="tg2">تلقائي</em>':''}</div><div class="acs"><span>القوة <b>${n}</b></span><span>الموجود <b>${n-S}</b></span><span>المتفرقة <b>${S}</b></span></div><div class="aca"><button class="btn" data-ar="sheet">${ic('sheet')} الكشف</button><button class="btn" data-ar="report">${ic('file')} التقرير</button><button class="btn dng" data-ar="del">${ic('trash')}</button></div></div>`}).join(''):`<div class="nem">${ic('archive')}<b>لا توجد مواقف مؤرشفة بعد</b><small>تُحفظ تلقائياً كل يوم</small></div>`}
function openArch(){renderArch();$('#dA').showModal()}
function viewArch(k,mode){$('#dA').close();pvArch=k;pvFromArch=true;openPv(mode)}

function readPGForm(){return {orient:$('#kO').value,m:Math.max(0,Math.min(30,+$('#kM').value||0)),fs:$('#kFm').value==='m'?Math.max(5,Math.min(20,+$('#kFv').value||10)):0,pages:+$('#kP').value,cols:+$('#kC').value,wr:Math.max(0,Math.min(45,+$('#kWr').value||0)),wn:Math.max(0,Math.min(90,+$('#kWn').value||0)),nfit:$('#kNf').checked?'s':'c'}}
function updKInfo(){const box=$('#kInfo');if(!box)return;try{const L=makeDoc(readPGForm()).L;
 box.className='kinfo'+(L.nameTight?' warn':'');
 box.textContent=`الأعمدة: ${L.c} · عرض العمود: ${L.W.toFixed(0)} ملم · الاسم المتاح: ${L.nameW.toFixed(0)} ملم (المطلوب: ${L.minNameW.toFixed(0)} ملم)`+(L.nameTight?' — ضيّق، صغّر الملاحظات أو الخط':' ✓')}catch(e){box.textContent=''}}
function openPgSet(){$('#kO').value=PG.orient;$('#kM').value=PG.m;$('#kFm').value=PG.fs>0?'m':'a';$('#kFv').value=PG.fs>0?PG.fs:10;$('#kP').value=String(PG.pages||1);$('#kC').value=String(PG.cols||0);$('#kWr').value=PG.wr||0;$('#kWn').value=PG.wn||0;$('#kNf').checked=PG.nfit!=='c';kFs();updKInfo();$('#dK').showModal()}
const kFs=()=>{$('#kFw').style.visibility=$('#kFm').value==='m'?'visible':'hidden';updKInfo()};
$('#kFm').onchange=kFs;['kO','kM','kP','kC','kWr','kWn','kFv','kNf'].forEach(id=>{const el=$('#'+id);if(el){el.oninput=updKInfo;el.onchange=updKInfo}});
$('#pvSet').onclick=openPgSet;$('#bAr').onclick=openArch;
$('#fK').onsubmit=()=>{PG=readPGForm();savePG();renderDoc()};
$('#kRs').onclick=()=>{PG={orient:'p',m:10,pages:1,fs:0,cols:0,wr:0,wn:0,nfit:'s'};savePG();$('#dK').close();renderDoc();toast('تمت إعادة الإعدادات')};
let _sk;function snack(msg,snap){const b=$('#snk');$('#snm').textContent=msg;b.hidden=false;clearTimeout(_sk);_sk=setTimeout(()=>b.hidden=true,7000);
 $('#snu').onclick=()=>{rows=JSON.parse(snap);b.hidden=true;save();render();toast('تم التراجع')}}
let exK=null;
document.addEventListener('click',e=>{const h=e.target.closest('[data-a="ex"]');if(!h||e.target.closest('button,select,input'))return;
 const c=h.closest('.mpc'),was=c.classList.contains('ex');document.querySelectorAll('.mpc.ex').forEach(x=>x.classList.remove('ex'));
 if(was)exK=null;else{c.classList.add('ex');exK=+c.dataset.k;setTimeout(()=>c.scrollIntoView({block:'nearest',behavior:'smooth'}),180)}});
const setHH=()=>document.documentElement.style.setProperty('--hh',(document.querySelector('.top').offsetHeight)+'px');
addEventListener('resize',setHH);
const setVH=()=>document.documentElement.style.setProperty('--vh',innerHeight+'px');setVH();addEventListener('resize',setVH);
const DAILY='دوام يومي',DAILYRE=/(?:^|\s)دوام يومي(?=\s|$)/g,DAILYRE_T=/(?:^|\s)دوام يومي(?=\s|$)/;
const isDaily=r=>DAILYRE_T.test(r['الملاحظات']||'');
const inSel=(r,ss)=>ss.includes(r['الفئة'])||(isDaily(r)&&(ss.includes('وجبة أ')||ss.includes('وجبة ب')));
const stripTok=n=>(n||'').replace(TMPRE,'').replace(DAILYRE,' ').replace(/\s+/g,' ').trim();
const userNote=r=>stripTok(r['الملاحظات']).replace(LVRE,'').trim();
const setUserNote=(r,v)=>{const lt=(/حتى \d{4}-\d{2}-\d{2}/.exec(r['الملاحظات']||'')||[''])[0];r['الملاحظات']=[v.trim(),lt,isDaily(r)?DAILY:''].filter(Boolean).join(' ')};
function setDaily(r,on){r['الملاحظات']=stripTok(r['الملاحظات']);if(on)r['الملاحظات']=(r['الملاحظات']+' '+DAILY).trim()}
let SIG;try{SIG=JSON.parse(localStorage.getItem('roster_sig'))}catch(e){}
if(!SIG||!Array.isArray(SIG.list))SIG={on:true,list:[{pos:'منظم الكشف',rank:'',name:'',date:''},{pos:'آمر السرية',rank:'',name:'',date:''}]};
const saveSig=()=>lsSet('roster_sig',JSON.stringify(SIG));
const gHtml=l=>l.map((g,i)=>`<div class="gc"><button type="button" class="gx" data-gx="${i}">${ic('close')}</button><div class="g2"><div><label>الرتبة</label><input data-f="rank" value="${esc(g.rank)}"></div><div><label>الاسم</label><input data-f="name" value="${esc(g.name)}"></div></div><div class="g2"><div><label>المنصب</label><input data-f="pos" value="${esc(g.pos)}"></div><div><label>التاريخ (فارغ = اليوم)</label><input type="date" data-f="date" value="${esc(g.date)}"></div></div></div>`).join('');
const readSig=()=>[...document.querySelectorAll('#gL .gc')].map(c=>{const o={};c.querySelectorAll('[data-f]').forEach(i=>o[i.dataset.f]=i.value.trim());return o});
function openSig(){$('#gOn').checked=SIG.on;$('#gL').innerHTML=gHtml(SIG.list);$('#dG').showModal()}
$('#pvSig').onclick=openSig;
$('#gAdd').onclick=()=>{const l=readSig();if(l.length>=4){toast('الحد الأقصى 4 توقيعات');return}l.push({pos:'',rank:'',name:'',date:''});$('#gL').innerHTML=gHtml(l)};
$('#fG').onsubmit=()=>{SIG={on:$('#gOn').checked,list:readSig()};saveSig();if(!$('#pv').hidden)renderDoc();toast('تم حفظ التوقيع')};
const mg=()=>{const t=qm.trim().toLowerCase();return rows.filter(r=>(!mc||(mc==='__none'?!SH.includes(r['الفئة']):r['الفئة']===mc))&&(!t||[r.ID,r['الرتبة'],r['الاسم الكامل'],r['الملاحظات']].some(v=>String(v).toLowerCase().includes(t))))};
function moveTo(r){qK=r._k;const v=mg(),i=v.indexOf(r),q=$('#qV');
 $('#qN').textContent=(r['الرتبة']+' '+r['الاسم الكامل']).trim();$('#qC').textContent=`رقمه الحالي ${i+1} من ${v.length} — القائمة: ${mc===''?'الكل':mc==='__none'?'بدون وجبة':mc}`;
 q.max=v.length;q.value=i+1;$('#dQ').showModal();setTimeout(()=>{q.focus();q.select()},150)}
let qK=null;
function placeAt(r,n){const v=mg(),o=v.indexOf(r);if(n-1===o)return;const t=v[n-1];rows.splice(rows.indexOf(r),1);rows.splice(rows.indexOf(t)+(n-1>o?1:0),0,r);save();render();toast('تم النقل إلى الرقم '+n)}
$('#fQ').onsubmit=e=>{const r=rows.find(x=>x._k===qK);if(!r)return;const v=mg(),n=parseInt($('#qV').value);if(!n||n<1||n>v.length){e.preventDefault();toast('أدخل رقماً من 1 إلى '+v.length);return}placeAt(r,n)};
const LVRE=/\s*حتى \d{4}-\d{2}-\d{2}/;
const leaveEnd=r=>{const m=/حتى (\d{4}-\d{2}-\d{2})/.exec(r['الملاحظات']||'');return m?m[1]:null};
const daysLeft=e=>Math.round((new Date(e+'T00:00:00')-new Date(dstr()+'T00:00:00'))/864e5);
function setStatus(r,v){r['الحالة']=v;if(v!=='إجازة')r['الملاحظات']=(r['الملاحظات']||'').replace(LVRE,'').trim()}
function setLeaveEnd(r,e){r['الحالة']='إجازة';r['الملاحظات']=((r['الملاحظات']||'').replace(LVRE,'').trim()+' حتى '+e).trim()}
let lvK=null,lvExt=false;
function updLE(){const d=Math.max(1,parseInt($('#lD').value)||1),r=rows.find(x=>x._k===lvK),b=new Date(dstr()+'T00:00:00');
 if(lvExt&&r&&leaveEnd(r)&&daysLeft(leaveEnd(r))>=0){const x=new Date(leaveEnd(r)+'T00:00:00');b.setTime(x.getTime());b.setDate(b.getDate()+d)}else b.setDate(b.getDate()+d-1);
 const e=b.getFullYear()+'-'+pad(b.getMonth()+1)+'-'+pad(b.getDate());$('#lE').textContent='آخر يوم في الإجازة: '+fmtD(e);return e}
function openLeave(r,ext){lvK=r._k;lvExt=!!ext;$('#lN').textContent=(r['الرتبة']+' '+r['الاسم الكامل']).trim();$('#lD').value=1;updLE();$('#dL').showModal()}
$('#lD').oninput=updLE;
$('#fL').onsubmit=()=>{const r=rows.find(x=>x._k===lvK);if(!r)return;setLeaveEnd(r,updLE());save();render();if(curSt&&$('#dN').open)openSt(curSt);toast('تم تسجيل الإجازة')};
$('#dL').addEventListener('close',render);
const CAP=()=>window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()?Capacitor.Plugins:null;
async function nativeShare(blob,name,title){const P=CAP(),b64=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(',')[1]);f.readAsDataURL(blob)});
 const w=await P.Filesystem.writeFile({path:name,data:b64,directory:'CACHE'});await P.Share.share({title,url:w.uri,dialogTitle:title})}
const dstr=()=>{const n=new Date();return n.getFullYear()+'-'+pad(n.getMonth()+1)+'-'+pad(n.getDate())};
function openPv(m){pvMode=m||'sheet';$('#pvPr').hidden=!!CAP();$('#pv').hidden=false;document.body.style.overflow='hidden';renderDoc();if(history.pushState&&!CAP())try{history.pushState({pv:1},'')}catch(_){}}
function closePv(){$('#pv').hidden=true;document.body.style.overflow='';pvArch=null;if(pvFromArch){pvFromArch=false;renderArch();$('#dA').showModal()}}
$('#bPv').onclick=()=>{pvArch=null;openPv('sheet')};$('#bRp').onclick=()=>{pvArch=null;openPv('report')};$('#pvX').onclick=closePv;$('#pvPr').onclick=()=>window.print();
const zm=d=>{if(PG.fs>0){PG.fs=Math.max(5,Math.min(20,+(PG.fs+(d>0?.5:-.5)).toFixed(1)));savePG()}else{const z=Math.max(.6,Math.min(1,+(Math.min(1,zoom)+d).toFixed(2)));if(z===Math.min(1,zoom)&&d>0)toast('هذا أكبر حجم يتسع للصفحة — ارفع عدد الصفحات أو اختر خطاً يدوياً');zoom=z;lsSet('roster_zoom',String(z))}renderDoc()};
$('#zmP').onclick=()=>zm(.05);$('#zmM').onclick=()=>zm(-.05);
addEventListener('resize',fitPv);
let curSt=null;$('#dN').addEventListener('close',()=>curSt=null);
let _exitAt=0;
function handleBack(){
 const dlgs=[...document.querySelectorAll('dialog[open]')];
 if(dlgs.length){dlgs[dlgs.length-1].close();return true}
 if(!$('#pv').hidden){closePv();return true}
 if(exK!==null){exK=null;document.querySelectorAll('.mpc.ex').forEach(x=>x.classList.remove('ex'));return true}
 if(view!=='d'){setView('d',false);return true}
 if(q||qm){q='';qm='';$('#q').value='';$('#qm').value='';render();return true}
 if(sel.size){sel.clear();render();return true}
 return false}
const _P0=CAP();
if(_P0&&_P0.App&&_P0.App.addListener){_P0.App.addListener('backButton',()=>{
 if(handleBack())return;
 const now=Date.now();if(now-_exitAt<2000){_P0.App.exitApp();return}
 _exitAt=now;toast('اضغط رجوع مرة أخرى للخروج')})}
else if(history.pushState){try{history.pushState({s:1},'')}catch(_){}addEventListener('popstate',()=>{if(handleBack()){try{history.pushState({s:1},'')}catch(_){}}})}
const elOf=e=>e.target.nodeType===1?e.target:e.target.parentElement,isTx=e=>elOf(e)&&elOf(e).closest('input,textarea');
document.addEventListener('contextmenu',e=>{if(!isTx(e))e.preventDefault()});
document.addEventListener('selectstart',e=>{if(!isTx(e))e.preventDefault()});
document.addEventListener('gesturestart',e=>e.preventDefault());
function drawDoc(d){
 const L=d.L,g=L.g,k=300/25.4,out=[];
 L.pgs.forEach((pc,p)=>{
  const cv=document.createElement('canvas');cv.width=Math.round(g.pw*k);cv.height=Math.round(g.ph*k);
  const x=cv.getContext('2d'),mm=v=>v*k,F=(w,q)=>`${w} ${q*300/72}px ${FF}`,T=(s,xx,y,al)=>{x.textAlign=al;x.fillText(String(s),mm(xx),mm(y))};
  const rr=(a,b,w,h)=>{x.beginPath();if(x.roundRect)x.roundRect(mm(a),mm(b),mm(w),mm(h),mm(1.5));else x.rect(mm(a),mm(b),mm(w),mm(h));x.stroke()};
  x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.direction='rtl';x.textBaseline='middle';x.strokeStyle='#000';x.fillStyle='#000';x.lineWidth=mm(.5);
  const cx0=g.pw/2;let y=g.m;
  if(p===0){
   let tp=19;x.font=F(700,tp);while(x.measureText(d.title).width/k>g.cw-4&&tp>12){tp-=.5;x.font=F(700,tp)}T(d.title,cx0,y+5.5,'center');y+=16;
   if(d.sub){x.font=F(500,10.5);T(d.sub,cx0,y+3,'center');y+=6}
   if(d.box){const b=d.box;x.lineWidth=mm(.8);rr(g.m,y,g.cw,15);x.lineWidth=mm(.5);const iy=b.title?y+10.3:y+7.5;
    if(b.title){x.font=F(700,11);T(b.title,cx0,y+4.2,'center')}
    b.items.forEach(([l,v],i)=>{const cx=g.R-g.cw*(i+.5)/b.items.length;x.font=F(500,9.5);const wl=x.measureText(l).width/k;x.font=F(700,12.5);const wv=x.measureText(String(v)).width/k,r=cx+(wl+wv+2)/2;
     x.font=F(500,9.5);T(l,r,iy,'right');x.font=F(700,12.5);T(String(v),r-wl-2,iy,'right')});y+=19}
   if(d.kpi){const kn=d.kpi.length,w=(g.cw-(kn-1)*4)/kn;d.kpi.forEach(([l,v],i)=>{const x0=g.R-w-i*(w+4);x.lineWidth=mm(.8);rr(x0,y,w,14);x.lineWidth=mm(.5);x.font=F(500,8.5);T(l,x0+w/2,y+4.2,'center');x.font=F(700,14);T(v,x0+w/2,y+10,'center')});y+=18}
   if(d.table){const st=d.table,nc=st.heads.length,w0=26,cwd=(g.cw-w0)/(nc-1),colR=j=>j===0?g.R:g.R-w0-(j-1)*cwd,colW=j=>j===0?w0:cwd;
    [st.heads,...st.rows].forEach((r,i)=>{const h=i?6.5:8,yy=y+(i?8+(i-1)*6.5:0);
     if(i===0){x.fillStyle='#d9d9d9';x.fillRect(mm(g.m),mm(yy),mm(g.cw),mm(h));x.fillStyle='#000'}
     x.strokeRect(mm(g.m),mm(yy),mm(g.cw),mm(h));x.font=F(i?500:700,9);
     r.forEach((c,j)=>{if(j>0){x.beginPath();x.moveTo(mm(colR(j)),mm(yy));x.lineTo(mm(colR(j)),mm(yy+h));x.stroke()}
      T(c,j===0?colR(0)-1.5:colR(j)-colW(j)/2,yy+h/2+.2,j===0?'right':'center')})});
    y+=st.h}
  }else{x.font=F(700,10);T(`${d.title} — صفحة ${p+1} من ${L.P}`,cx0,y+4,'center');y+=10}
  const {c,rh,W,fs,ws}=L,lc=d.cols,oth=lc.filter(q=>q!=='m').reduce((a,q)=>a+ws[q],0),wm=Math.max(0,W-oth),cwq=q=>q==='m'?wm:ws[q];
  pc.forEach((ce,i)=>{const Rr=g.R-i*(W+6),Lf=Rr-W;
   const box=(yy,fill)=>{if(fill){x.fillStyle=fill;x.fillRect(mm(Lf),mm(yy),mm(W),mm(rh));x.fillStyle='#000'}x.strokeRect(mm(Lf),mm(yy),mm(W),mm(rh))};
   const vl=yy=>{let a=Rr;lc.slice(0,-1).forEach(q=>{a-=cwq(q);x.beginPath();x.moveTo(mm(a),mm(yy));x.lineTo(mm(a),mm(yy+rh));x.stroke()})};
   const cells=(yy,arr,hdr)=>{let a=Rr;lc.forEach((q,j)=>{const w=cwq(q),txt=String(arr[j]??''),wt=(hdr||q==='m')?700:500;
    let cfs=fs;x.font=F(wt,cfs);
    const maxPx=mm(Math.max(1,w-(q==='n'?1:2.4))),mw0=x.measureText(txt).width;
    if(!hdr&&PG.nfit!=='c'&&mw0>maxPx&&mw0>0){cfs=Math.max(fs*0.52,fs*maxPx/mw0);x.font=F(wt,cfs)}
    x.save();x.beginPath();x.rect(mm(a-w),mm(yy),mm(w),mm(rh));x.clip();
    if(q==='n')T(txt,a-w/2,yy+rh/2+.2,'center');else T(txt,a-1.2,yy+rh/2+.2,'right');
    x.restore();a-=w})};
   box(y,'#d9d9d9');vl(y);cells(y,d.heads,true);
   ce.forEach((e,j)=>{const yy=y+rh*(j+1);if(e.sec){box(yy,'#c4c4c4');x.font=F(700,fs);T(e.sec,Lf+W/2,yy+rh/2+.2,'center')}else{box(yy,e.n%2===0?'#f1f3f6':null);vl(yy);cells(yy,lc.map(q=>e[q]),false)}})});
  if(p===L.P-1&&d.sig.length){const n=d.sig.length,bw=g.cw/n,st=g.ph-g.m-30;
   d.sig.forEach((s,i)=>{const cx=g.R-bw*(i+.5);[[s.rank,500,9.5],[s.name,700,10.5],[s.pos,500,9.5],['التاريخ : '+sigDate(s),500,9]].forEach(([t,w,q],j)=>{x.font=F(w,q);T(t,cx,st+6+5.4*(j+.5),'center')})})}
  out.push(cv)});
 return out}
function dlBlob(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),10000)}
async function sheetPdf(){
 await (document.fonts&&document.fonts.ready);
 const d=makeDoc(),cvs=drawDoc(d),g=d.L.g,N=cvs.length,jpgs=[];
 for(const cv of cvs){const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',.92));jpgs.push(new Uint8Array(await b.arrayBuffer()))}
 const mw=(g.pw/25.4*72).toFixed(2),mh=(g.ph/25.4*72).toFixed(2),enc=new TextEncoder(),parts=[],offs=[];let len=0;
 const push=b=>{if(typeof b==='string')b=enc.encode(b);parts.push(b);len+=b.length},obj=(n,b)=>{offs[n]=len;push(`${n} 0 obj\n${b}\nendobj\n`)};
 push('%PDF-1.4\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Kids[${cvs.map((_,i)=>`${3+3*i} 0 R`).join(' ')}]/Count ${N}>>`);
 cvs.forEach((cv,i)=>{const pn=3+3*i,im=4+3*i,ct=5+3*i;
  obj(pn,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${mw} ${mh}]/Resources<</XObject<</Im0 ${im} 0 R>>>>/Contents ${ct} 0 R>>`);
  offs[im]=len;push(`${im} 0 obj\n<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpgs[i].length}>>\nstream\n`);push(jpgs[i]);push('\nendstream\nendobj\n');
  const cs=`q ${mw} 0 0 ${mh} 0 0 cm /Im0 Do Q`;obj(ct,`<</Length ${cs.length}>>\nstream\n${cs}\nendstream`)});
 const tot=3+3*N,xr=len;let tx=`xref\n0 ${tot}\n0000000000 65535 f \n`;for(let i=1;i<tot;i++)tx+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
 push(tx+`trailer\n<</Size ${tot}/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`);
 return {pdf:new Blob(parts,{type:'application/pdf'}),name:`${d.mode==='report'?'تقرير':'الموجود'}-${d.date}.pdf`,date:d.date};
}
$('#pvPdf').onclick=async()=>{toast('جارٍ إنشاء ملف PDF…');
 try{const {pdf,name,date}=await sheetPdf(),file=new File([pdf],name,{type:'application/pdf'});
  if(CAP())await nativeShare(pdf,'roster-'+(pvMode==='report'?'report-':'')+date+'.pdf',name);
  else if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:name});
  else{dlBlob(pdf,name);toast('تم تنزيل ملف PDF')}
 }catch(e){if(e.name!=='AbortError'){console.error(e);alert('تعذّر إنشاء ملف PDF: '+e.message)}}};
function updSyncMsg(){$('#sSt').textContent=$('#sync').textContent.trim()+(lastErr?' — '+lastErr:'')+(localStorage.getItem('roster_dirty')?' — توجد تعديلات محفوظة محلياً بانتظار الرفع':'')}
$('#sync').onclick=()=>{$('#sU').value=url;updSyncMsg();$('#dS').showModal()};
$('#sNow').onclick=async()=>{if(localStorage.getItem('roster_dirty')){const ok=await push();toast(ok?'تم رفع التعديلات بنجاح':'تعذّر الرفع: '+(lastErr||'تحقق من الاتصال'))}else await pull(true);updSyncMsg()};
$('#fS').onsubmit=()=>{url=$('#sU').value.trim();lsSet('roster_url',url);pull(true)};
$('#sDef').onclick=()=>{$('#sU').value=DEF_URL};
$('#sPush').onclick=async()=>{url=$('#sU').value.trim();lsSet('roster_url',url);const ok=await push();toast(ok?'تم رفع البيانات بنجاح':'تعذّر الرفع: '+(lastErr||'تحقق من الاتصال'));updSyncMsg()};
addEventListener('online',()=>{localStorage.getItem('roster_dirty')?push():pull(false)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){archFill();archTick();if(!pushing)(localStorage.getItem('roster_dirty')?push():pull(false))}});
setInterval(()=>{if(localStorage.getItem('roster_dirty')&&url&&!pushing&&navigator.onLine!==false)push()},25000);
$('#bBk').onclick=async()=>{const b=new Blob([JSON.stringify({app:'roster',date:new Date().toISOString(),data:clean(),sig:SIG,arch:ARCH},null,1)],{type:'application/json'}),nm='roster-backup-'+dstr()+'.json';
 if(CAP()){try{await nativeShare(b,nm,'نسخة احتياطية')}catch(e){}return}
 dlBlob(b,nm);toast('تم حفظ النسخة الاحتياطية')};
$('#bRs').onclick=()=>$('#fRs').click();
$('#fRs').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const j=JSON.parse(await f.text()),d=norm(Array.isArray(j)?j:j.data);if(!d.length)throw 0;
  if(confirm(`استعادة ${d.length} منتسب واستبدال البيانات الحالية؟`)){rows=d;if(j.sig&&Array.isArray(j.sig.list)){SIG=j.sig;saveSig()}if(j.arch&&typeof j.arch==='object'){ARCH=j.arch;archSave()}save();render();toast('تمت الاستعادة')}}catch(_){alert('الملف غير صالح.')}};


try{rows=norm(JSON.parse(localStorage.getItem('roster_rows')||'[]'))}catch(e){rows=[]}
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
archFill();render();setHH();if(localStorage.getItem('roster_dirty')){setSync(navigator.onLine===false?'wait':'busy');push()}else pull(false);if(document.fonts)document.fonts.ready.then(render);
