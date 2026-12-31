/* print.js — المعاينة والتخصيص والطباعة وتصدير PDF / Word (يعتمد على window.RosterHost) */
(function(){
'use strict';
const H=window.RosterHost, $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const old=load('roster_tpl')||{};
const TPL=Object.assign({
  header:(old.title||'واجبات السرية الثالثة ليوم {day}')+'\n'+(old.issuer||'أصدرها (الرائد عادل طالب علي حمزة . امر السرية وكالة)'),
  hs:1.4, frame:true, rank:true, notes:true, totals:true, sigGap:12,
  groups:old.blocks?old.blocks.filter(b=>b.type==='pick').map(b=>({id:b.id,name:b.name})):[{id:'p1',name:'الشركة الصينية'}]
},load('roster_tpl2')||{});
const DAY=Object.assign({shifts:[],picks:{}},load('roster_day')||{});
const save=()=>{H.lsSet('roster_tpl2',JSON.stringify(TPL));H.lsSet('roster_day',JSON.stringify(DAY))};
const isShift=r=>H.SH.includes(r['الفئة']), present=r=>!H.away(r['الحالة']);
let MODE='sheet', TAB='g', OPEN='';

function source(){const a=H.pvArch&&H.ARCH&&H.ARCH[H.pvArch];return {rows:a?H.arcRows(a):H.rows,date:H.pvArch||H.dateOv||H.dstr()}}
function shifts(){
  if(DAY.date===H.dstr()&&DAY.shifts.length) return DAY.shifts;
  const s=H.SH.filter(x=>H.sel&&[...H.sel].includes(x));
  return s.length?s:H.SH.slice(0,1);
}
const mainLab=sh=>H.SH.slice(0,2).filter(s=>sh.includes(s)).map(H.LET).join(' و ');
function build(mode){
  const {rows,date}=source(), sh=mode==='sheet'?shifts():H.SH;
  const pool=rows.filter(r=>!isShift(r)||sh.includes(r['الفئة']));
  const away=pool.filter(r=>!present(r)).sort((a,b)=>String(a['الحالة']).localeCompare(b['الحالة'],'ar'));
  const out=[], used=new Set();
  if(mode==='sheet'){
    const groups=TPL.groups.map(g=>{const ids=(DAY.picks[g.id]||[]).map(String);
      const list=pool.filter(r=>present(r)&&!used.has(r)&&ids.includes(String(r.ID)));
      list.forEach(r=>used.add(r));return {title:g.name,list}}).filter(g=>g.list.length);
    out.push({title:('قوة الحضور '+mainLab(sh)).trim(),list:pool.filter(r=>present(r)&&!used.has(r)&&isShift(r))},...groups,{title:'المتفرقة',list:away});
  }else if(mode==='away') out.push({title:'المتفرقة',list:away});
  else{
    H.SH.forEach(s=>out.push({title:'وجبة '+H.LET(s),list:pool.filter(r=>r['الفئة']===s)}));
    const rest=pool.filter(r=>!isShift(r)); if(rest.length) out.push({title:'آخرون',list:rest});
  }
  const here=pool.filter(present).length;
  return {mode,date,out,pool,total:pool.length,here,away:pool.length-here};
}

const PAGE_CSS=`
#pv{position:fixed;inset:0;z-index:60;background:#3d4a5c;display:flex;flex-direction:column}
#pv[hidden]{display:none!important}
#pvs{flex:1;overflow:auto;padding:12px 0}#pr{margin:0 auto;width:max-content}
#pv .pvbar{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:8px}
#pv .pvbar .btn{justify-content:center;padding:8px 2px;font-size:12.5px}
#pv .zg{grid-column:span 2;justify-content:space-around}
#pv .atag{display:flex;align-items:center;justify-content:center}
#pv #pvSig{display:none}
.rp-tabs{display:flex;gap:4px;padding:8px;background:#102a52}
.rp-tabs button{flex:1;border:0;border-radius:10px;padding:9px 4px;background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:13px}
.rp-tabs button.on{background:#fff;color:#102a52;font-weight:700}
.rp-page{box-sizing:border-box;background:#fff;color:#000;font-family:Tahoma,Arial,sans-serif;direction:rtl;display:flex;flex-direction:column;overflow:hidden;margin:0 auto 12px;line-height:1.25}
.rp-page *{box-sizing:border-box}
.rp-head{text-align:center;font-weight:bold;margin-bottom:3mm;line-height:1.5}
.rp-head.fr{border:2px solid #000;border-radius:2mm;background:#eef2f8;padding:1.5mm 3mm}
.rp-head div+div{font-weight:normal;font-size:.72em}
.rp-cols{display:flex;gap:4mm;align-items:flex-start}.rp-cols>div{flex:1;min-width:0}
.rp-blk{margin-bottom:3mm}
.rp-blk h3{margin:0;font-size:1.05em;text-align:center;border:1px solid #000;border-bottom:0;background:#d9e2ee;padding:1mm}
.rp-page table{width:100%;min-width:0;max-width:100%;border-collapse:collapse;table-layout:fixed}
.rp-page th,.rp-page td{font-size:inherit;line-height:1.25;border:1px solid #000;padding:0 1mm;height:var(--rh);overflow:hidden;white-space:nowrap;text-align:center}
.rp-page th{background:#eee;font-weight:bold}
.rp-page .rp-t td.nm{text-align:right}
.rp-sig{margin-top:auto;display:grid;text-align:center;gap:4mm}.rp-sig b,.rp-sig span{display:block;min-height:1.3em}
.rp-num{text-align:center;font-size:.8em;margin-top:2mm}
@media print{body>*:not(#pv){display:none!important}body{overflow:visible!important;background:#fff!important}#pv{position:static;display:block;background:#fff}.pvbar,.rp-tabs,.pvw{display:none!important}#pvs{overflow:visible;padding:0}#pr{zoom:1!important}.rp-page{margin:0;break-after:page}.rp-page:last-child{break-after:auto}}
`;
const size=pg=>pg.orient==='l'?[297,210]:[210,297];
function layout(d,pg){
  const [pw,ph]=size(pg), c=pg.cols||(d.out.length>1||d.pool.length>35?2:1), W=(pw-2*pg.m-4*(c-1))/c;
  const rank=TPL.rank?W*.19:0, note=TPL.notes?W*.22:0, w=[6.5,rank,W-6.5-rank-note,note];
  const longest=Math.max(1,...d.pool.map(r=>String(r['الاسم الكامل']||'').length));
  const heads=TPL.header.split('\n').length;
  const plan=fs=>{
    const mm=fs*.3528, rh=mm*1.85;
    const sig=H.SIG.on&&H.SIG.list.length?mm*7+TPL.sigGap:0;
    const cap=Math.max(8,Math.floor((ph-2*pg.m-heads*mm*TPL.hs*1.6-8-sig-6)/rh));
    const flow=[[]]; let free=cap;
    const next=()=>{flow.push([]);free=cap};
    const rest=d.out.slice(1).reduce((n,b)=>n+b.list.length+3,TPL.totals?3:0);
    d.out.forEach((b,bi)=>{let k=0;
      if(bi===1&&d.mode==='sheet'&&c===2&&flow.length===1&&rest<=cap) next();
      do{
      if(free<4) next();
      const take=Math.min(b.list.length-k,free-3);
      flow[flow.length-1].push({title:`${b.title} (${b.list.length})${k?' تابع':''}`,list:b.list.slice(k,k+take),start:k});
      k+=take; free-=Math.max(take,1)+3;
    }while(k<b.list.length)});
    if(TPL.totals){if(free<3) next();flow[flow.length-1].push({totals:true})}
    const count=Math.ceil(flow.length/c);
    const nk=Math.min(1,Math.max(.68,(w[2]-2)/(longest*mm*.52)));
    return {fs,rh,nk,count,pages:Array.from({length:count},(_,i)=>Array.from({length:c},(_,j)=>flow[i*c+j]||[]))};
  };
  let p;
  if(pg.fs>0) p=plan(pg.fs);
  else for(let fs=11;fs>=6;fs-=.25){p=plan(fs);if(p.count<=(pg.pages||1)&&(p.nk>=.88||fs<=8))break}
  return Object.assign(p,{c,W,w,nameW:w[2],minNameW:(w[2]-2)/p.nk*.88+2,nameTight:p.nk<=.68});
}
function blockHtml(b,d,L){
  if(b.totals) return `<div class="rp-blk"><table><tr><th>الكلي</th><th>الموجود</th><th>المتفرقة</th></tr><tr><td>${d.total}</td><td>${d.here}</td><td>${d.away}</td></tr></table></div>`;
  const vis=[1,TPL.rank,1,TPL.notes], n=vis.filter(Boolean).length;
  const row=a=>a.filter((_,i)=>vis[i]).join('');
  const body=b.list.map((r,i)=>{const nm=String(r['الاسم الكامل']||''), note=H.noteOf(r), nk=note.length*L.fs*.183>L.w[3]-2?Math.max(.68,(L.w[3]-2)/(note.length*L.fs*.183)):1;
    return '<tr>'+row([`<td>${b.start+i+1}</td>`,`<td>${esc(r['الرتبة'])}</td>`,`<td class="nm" style="font-size:${L.nk.toFixed(2)}em">${esc(nm)}</td>`,`<td style="font-size:${nk.toFixed(2)}em">${esc(note)}</td>`])+'</tr>'}).join('');
  return `<div class="rp-blk"><h3>${esc(b.title)}</h3><table class="rp-t"><colgroup>${row(L.w.map(v=>`<col style="width:${(v/L.W*100).toFixed(1)}%"/>`))}</colgroup><tr>${row(['<th>ت</th>','<th>الرتبة</th>','<th>الاسم الكامل</th>','<th>ملاحظات</th>'])}</tr>${body||`<tr><td colspan="${n}">لا يوجد</td></tr>`}</table></div>`;
}
function pagesHtml(d,pg,word){
  const L=layout(d,pg), [pw,ph]=size(pg), S=H.SIG;
  const head=`<div class="rp-head${TPL.frame?' fr':''}" style="font-size:${TPL.hs}em">${TPL.header.split('{day}').join(H.fmtD(d.date)).split('\n').map(l=>`<div>${esc(l)}</div>`).join('')}</div>`;
  const sig=S.on&&S.list.length?`<div class="rp-sig" style="grid-template-columns:repeat(${S.list.length},1fr);padding-top:${TPL.sigGap}mm">${S.list.map(g=>`<div><span>${esc(g.rank)}</span><b>${esc(g.name)}</b><span>${esc(g.pos)}</span><span>${esc(g.date||H.fmtD(d.date))}</span></div>`).join('')}</div>`:'';
  return L.pages.map((cols,i)=>{
    const c=cols.map(x=>x.map(b=>blockHtml(b,d,L)).join(''));
    const body=word?`<table class="wc"><tr>${c.map(x=>`<td>${x}</td>`).join('')}</tr></table>`:`<div class="rp-cols">${c.map(x=>`<div>${x}</div>`).join('')}</div>`;
    return `<div class="rp-page" style="width:${pw}mm;height:${ph}mm;padding:${pg.m}mm;font-size:${L.fs}pt;--rh:${L.rh.toFixed(2)}mm">${head}${body}${i===L.count-1?sig:''}${L.count>1?`<div class="rp-num">صفحة ${i+1} من ${L.count}</div>`:''}</div>`;
  });
}
window.makeDoc=pg=>{const d=build(MODE);return Object.assign(d,{L:layout(d,pg||PG)})};

function renderDoc(){
  if($('#pv').hidden) return;
  const d=build(MODE), L=layout(d,PG);
  $('#pr').innerHTML=`<style>${PAGE_CSS}@page{size:A4 ${PG.orient==='l'?'landscape':'portrait'};margin:0}</style>`+pagesHtml(d,PG).join('');
  let t=$('#rpTabs'); if(!t){t=document.createElement('div');t.className='rp-tabs';t.id='rpTabs';$('#pv').insertBefore(t,$('#pvWarn'))}
  t.innerHTML=[['sheet','الكشف اليومي'],['away','المتفرقة'],['all','جميع الأفراد']].map(([k,n])=>`<button class="${MODE===k?'on':''}" data-m="${k}">${n}</button>`).join('');
  t.querySelectorAll('button').forEach(b=>b.onclick=()=>{MODE=b.dataset.m;renderDoc()});
  $('#pr').style.zoom=Math.min(1.4,($('#pvs').clientWidth-16)/(size(PG)[0]*3.7795));
  $('#pvTag').textContent=L.count===1?'صفحة واحدة':L.count+' صفحات';$('#pvTag').hidden=false;
  $('#zv').textContent=+L.fs.toFixed(2)+'pt';
  $('#pvWarn').textContent=L.nameTight?'الأسماء الطويلة قد تُقص: قلل الخط أو الأعمدة':'';$('#pvWarn').hidden=!L.nameTight;
}

/* ---------- صفحة التخصيص ---------- */
const chk=(k,v,l)=>`<label class="ce-row"><span>${l}</span><input type="checkbox" data-${k}="1" ${v?'checked':''}></label>`;
const sel=(k,v,l,o)=>`<label class="ce-row"><span>${l}</span><select data-pg="${k}">${o.map(([a,b])=>`<option value="${a}" ${String(v)===String(a)?'selected':''}>${b}</option>`).join('')}</select></label>`;
function panel(){
  if(TAB==='g'){
    const sh=shifts(), all=source().rows.filter(r=>present(r)&&(!isShift(r)||sh.includes(r['الفئة'])));
    const owner={}; TPL.groups.forEach(g=>(DAY.picks[g.id]||[]).forEach(id=>owner[id]=g));
    return `<h4>وجبات اليوم</h4><div class="ce-chips">${H.SH.map(s=>`<button data-sh="${esc(s)}" class="${sh.includes(s)?'on':''}">${esc(s)}</button>`).join('')}</div>
    <h4>المجموعات (تظهر فوق المتفرقة)</h4>`+TPL.groups.map((g,i)=>{
      const mine=all.filter(r=>owner[r.ID]===g).length;
      return `<div class="ce-card"><div class="ce-line"><input data-gn="${i}" value="${esc(g.name)}"><button data-up="${i}" ${i?'':'disabled'}>▲</button><button data-del="${i}" class="x">حذف</button></div>
      <button class="ce-pick" data-open="${esc(g.id)}">${OPEN===g.id?'إخفاء الأسماء':'اختيار الأفراد'} (${mine})</button>${OPEN===g.id?`<input class="ce-find" placeholder="بحث عن اسم"><div class="ce-list">${all.filter(r=>!owner[r.ID]||owner[r.ID]===g).map(r=>`<label><input type="checkbox" data-pk="${esc(r.ID)}" ${owner[r.ID]===g?'checked':''}> ${esc(r['الرتبة'])} ${esc(r['الاسم الكامل'])}</label>`).join('')}</div>`:''}</div>`}).join('')+
      `<div class="ce-chips">${['واجب','مفرزة','مرابطة','شركة'].map(n=>`<button data-add="${n}">+ ${n}</button>`).join('')}</div><small>حذف المجموعة يعيد أفرادها إلى قوة الحضور.</small>`;
  }
  if(TAB==='h') return `<h4>العنوان (سطر لكل جملة، و{day} للتاريخ)</h4><textarea data-head="1" rows="3">${esc(TPL.header)}</textarea>
    <label class="ce-row"><span>حجم العنوان</span><input type="range" min="1" max="2" step=".1" value="${TPL.hs}" data-hs="1"></label>${chk('frame',TPL.frame,'إطار حول العنوان')}`;
  if(TAB==='p') return sel('fs',PG.fs,'حجم الخط',[[0,'تلقائي'],...[7,8,9,10,11,12].map(x=>[x,x+' pt'])])+sel('pages',PG.pages,'أقصى صفحات',[[1,'1'],[2,'2'],[3,'3']])+sel('cols',PG.cols,'الأعمدة',[[0,'تلقائي'],[1,'1'],[2,'2']])+sel('orient',PG.orient,'الورقة',[['p','عمودية'],['l','أفقية']])+sel('m',PG.m,'الهوامش',[[6,'ضيقة'],[10,'عادية'],[15,'واسعة']])+chk('rank',TPL.rank,'عمود الرتبة')+chk('notes',TPL.notes,'عمود الملاحظات')+chk('totals',TPL.totals,'جدول الأرقام تحت المتفرقة');
  return chk('son',H.SIG.on,'إظهار التواقيع')+H.SIG.list.map((g,i)=>`<div class="ce-card">${[['pos','المنصب'],['rank','الرتبة'],['name','الاسم'],['date','التاريخ (فارغ = اليوم)']].map(([k,l])=>`<input data-sg="${i}" data-k="${k}" value="${esc(g[k])}" placeholder="${l}">`).join('')}<button data-sdel="${i}" class="x">حذف التوقيع</button></div>`).join('')+
    `<div class="ce-chips"><button data-sadd="1">+ توقيع</button></div><label class="ce-row"><span>المسافة قبل التواقيع</span><input type="range" min="0" max="30" value="${TPL.sigGap}" data-gap="1"></label>`;
}
const ED_CSS=`#rpEd{width:min(96vw,520px);height:86vh;padding:0;border:0;border-radius:18px;direction:rtl}#rpEd[open]{display:flex;flex-direction:column}
#rpEd nav{display:flex;gap:4px;padding:8px;background:#102a52}#rpEd nav button{flex:1;border:0;border-radius:10px;padding:10px 2px;background:none;color:#fff}#rpEd nav button.on{background:#fff;color:#102a52;font-weight:700}
.ce-body{flex:1;overflow:auto;padding:12px}.ce-body h4{margin:6px 0 8px}.ce-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
#rpEd .ce-body button{border:1px solid #c9d2dc;background:#fff;border-radius:10px;padding:8px 12px}#rpEd .ce-body .ce-chips button.on{background:#0f766e;color:#fff}#rpEd .ce-body button.x{color:#b3261e}
.ce-card{border:1px solid #c9d2dc;border-radius:14px;padding:10px;margin-bottom:10px;display:grid;gap:6px;background:#f8fafc}.ce-line{display:flex;gap:6px}.ce-line input{flex:1;min-width:0}
.ce-body input:not([type=checkbox]),.ce-body select,.ce-body textarea{padding:9px;border:1px solid #c9d2dc;border-radius:10px;font:inherit;max-width:100%}.ce-body textarea{width:100%}
.ce-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 2px;border-bottom:1px solid #e6ebf0}.ce-row input[type=checkbox]{width:22px;height:22px}
.ce-list{max-height:220px;overflow:auto}.ce-list label{display:block;padding:8px 2px;border-bottom:1px solid #e6ebf0}
#rpEd footer{padding:10px;border-top:1px solid #c9d2dc}#rpEd footer button{width:100%;justify-content:center;padding:12px}`;
function openEditor(){
  let e=$('#rpEd'); if(!e){e=document.createElement('dialog');e.id='rpEd';document.body.appendChild(e)}
  const top=e.querySelector('.ce-body')?.scrollTop||0;
  e.innerHTML=`<style>${ED_CSS}</style><nav>${[['g','المجموعات'],['h','العنوان'],['p','الورقة'],['s','التواقيع']].map(([k,n])=>`<button data-tab="${k}" class="${TAB===k?'on':''}">${n}</button>`).join('')}</nav><div class="ce-body">${panel()}</div><footer><button class="btn pri" data-done="1">تم، عرض المعاينة</button></footer>`;
  e.querySelector('.ce-body').scrollTop=top;
  const apply=()=>{save();savePG();saveSig();renderDoc()}, again=()=>{apply();openEditor()};
  e.onclick=ev=>{const b=ev.target.closest('button'); if(!b) return; const x=b.dataset;
    if(x.done){e.close();return}
    if(x.tab) TAB=x.tab;
    else if(x.sh){const s=shifts(), n=s.includes(x.sh)?s.filter(v=>v!==x.sh):[...s,x.sh];if(!n.length)return;DAY.shifts=n;DAY.date=H.dstr()}
    else if(x.open) OPEN=OPEN===x.open?'':x.open;
    else if(x.add){const id='p'+Date.now();TPL.groups.push({id,name:x.add});OPEN=id}
    else if(x.up){const i=+x.up;TPL.groups.splice(i-1,0,...TPL.groups.splice(i,1))}
    else if(x.del){const g=TPL.groups[+x.del];if(!confirm('حذف «'+g.name+'» وإرجاع أفرادها إلى قوة الحضور؟'))return;TPL.groups.splice(+x.del,1);delete DAY.picks[g.id]}
    else if(x.sadd){if(H.SIG.list.length>=4)return;H.SIG.list.push({pos:'',rank:'',name:'',date:''})}
    else if(x.sdel) H.SIG.list.splice(+x.sdel,1);
    again()};
  e.oninput=ev=>{const t=ev.target, x=t.dataset;
    if(t.className==='ce-find'){t.nextElementSibling.querySelectorAll('label').forEach(l=>l.hidden=!l.textContent.includes(t.value.trim()));return}
    if(x.pk){const s=new Set((DAY.picks[OPEN]||[]).map(String));t.checked?s.add(x.pk):s.delete(x.pk);DAY.picks[OPEN]=[...s];e.querySelector(`[data-open="${OPEN}"]`).textContent=`إخفاء الأسماء (${s.size})`}
    else if(x.gn) TPL.groups[+x.gn].name=t.value;
    else if(x.head) TPL.header=t.value;
    else if(x.hs) TPL.hs=+t.value;
    else if(x.gap) TPL.sigGap=+t.value;
    else if(x.pg) PG[x.pg]=x.pg==='orient'?t.value:+t.value;
    else if(x.son) H.SIG.on=t.checked;
    else if(x.sg) H.SIG.list[+x.sg][x.k]=t.value;
    else for(const k of ['frame','rank','notes','totals']) if(x[k]) TPL[k]=t.checked;
    apply()};
  if(!e.open) e.showModal();
}

function openPv(m){
  MODE=m||'sheet';
  $('#pvPr').hidden=!!H.CAP(); $('#pv').hidden=false; document.body.style.overflow='hidden';
  renderDoc();
  if(history.pushState&&!H.CAP()) try{history.pushState({pv:1},'')}catch(_){}
}
function closePv(){
  $('#pv').hidden=true; document.body.style.overflow=''; H.pvArch=null;
  if(H.pvFromArch){H.pvFromArch=false;H.renderArch();$('#dA').showModal()}
}
const fname=()=>({sheet:'الكشف',away:'المتفرقة',all:'جميع-الأفراد'}[MODE])+'-'+source().date;
async function toJpeg(html){
  const [W,Hh]=size(PG).map(v=>Math.round(v*3.7795));
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml"><style>${PAGE_CSS}.rp-page{box-shadow:none}</style>${html}</div></foreignObject></svg>`;
  const img=new Image(); img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); await img.decode();
  const cv=document.createElement('canvas'); cv.width=W*3; cv.height=Hh*3;
  const cx=cv.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(img,0,0,cv.width,cv.height);
  const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.92));
  return {bytes:new Uint8Array(await blob.arrayBuffer()),w:cv.width,h:cv.height};
}
function pdfBlob(imgs){
  const enc=new TextEncoder(), parts=[], offs=[]; let len=0;
  const push=x=>{const b=typeof x==='string'?enc.encode(x):x; parts.push(b); len+=b.length};
  const [mw,mh]=size(PG).map(v=>(v*72/25.4).toFixed(2));
  const obj=(n,...c)=>{offs[n]=len;push(n+' 0 obj\n');c.forEach(push);push('\nendobj\n')};
  push('%PDF-1.4\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,`<< /Type /Pages /Kids [${imgs.map((_,i)=>(3+i*3)+' 0 R').join(' ')}] /Count ${imgs.length} >>`);
  imgs.forEach((m,i)=>{const n=3+i*3, c=`q ${mw} 0 0 ${mh} 0 0 cm /Im0 Do Q`;
    obj(n,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${mw} ${mh}] /Resources << /XObject << /Im0 ${n+2} 0 R >> >> /Contents ${n+1} 0 R >>`);
    obj(n+1,`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
    obj(n+2,`<< /Type /XObject /Subtype /Image /Width ${m.w} /Height ${m.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${m.bytes.length} >>\nstream\n`,m.bytes,'\nendstream');
  });
  const N=3+imgs.length*3, xo=len;
  push(`xref\n0 ${N}\n0000000000 65535 f \n`);
  for(let i=1;i<N;i++) push(String(offs[i]).padStart(10,'0')+' 00000 n \n');
  push(`trailer\n<< /Size ${N} /Root 1 0 R >>\nstartxref\n${xo}\n%%EOF`);
  return new Blob(parts,{type:'application/pdf'});
}
async function sharePdf(){
  try{
    H.toast('جارٍ تجهيز PDF…');
    const imgs=[];
    for(const h of pagesHtml(build(MODE),PG)) imgs.push(await toJpeg(h));
    const blob=pdfBlob(imgs);
    const name=fname()+'.pdf';
    if(H.CAP()&&H.nativeShare) return H.nativeShare(blob,name,'PDF');
    download(blob,name);
  }catch(e){ H.toast('تعذّر إنشاء PDF: '+e.message) }
}

function exportWord(){
  const [pw,ph]=size(PG), L=layout(build(MODE),PG);
  const css=`@page S{size:${pw}mm ${ph}mm;margin:${PG.m}mm}div.S{page:S;direction:rtl;font-family:Tahoma;font-size:${L.fs}pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:1px 3px;text-align:center;font-size:${L.fs}pt}th{background:#eee}h3{text-align:center;background:#d9e2ee;border:1px solid #000;margin:6px 0 0;font-size:${L.fs}pt}.wc>tbody>tr>td,.wc>tr>td{border:none;vertical-align:top}.rp-head{text-align:center;font-weight:bold${TPL.frame?';border:2px solid #000':''}}.rp-sig{text-align:center}`;
  const body=pagesHtml(build(MODE),PG,true).map(h=>h.replace(/ style="width:[^"]*"/,'')).join('<br style="page-break-before:always"/>');
  download(new Blob(['\ufeff<html xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>'+css+'</style></head><body><div class="S">'+body+'</div></body></html>'],{type:'application/msword'}),fname()+'.doc');
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}

const set=$('#pvSet'); set.innerHTML='تخصيص'; set.onclick=openEditor;
$('#pvPdf').textContent='مشاركة PDF';
const wd=document.createElement('button'); wd.className='btn'; wd.textContent='ورد'; wd.onclick=()=>exportWord(); $('#pvPdf').before(wd);
$('#bPv').onclick=()=>{H.pvArch=null;openPv('sheet')};
$('#bAll').onclick=()=>{H.pvArch=null;openPv('all')};
$('#pvX').onclick=closePv; $('#pvPr').onclick=()=>window.print(); $('#pvPdf').onclick=sharePdf;
const bump=v=>{PG.fs=Math.max(6,Math.min(16,(PG.fs||layout(build(MODE),PG).fs)+v));savePG();renderDoc()};
$('#zmP').onclick=()=>bump(.5); $('#zmM').onclick=()=>bump(-.5);
addEventListener('resize',renderDoc);
window.RosterPrint={openPv,closePv,renderDoc,makeDoc:()=>window.makeDoc(PG)};
})();
