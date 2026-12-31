/* print.js — المعاينة والكشف والتصدير (PDF / Word) — ملف مستقل
 * الاعتماد على التطبيق عبر window.RosterHost في index.html:
 *   قيم: rows, SH, sel, dateOv, pvArch, pvFromArch, ARCH, SIG
 *   دوال: $, toast, lsSet, away, noteOf, LET, fmtD, dstr, arcRows, renderArch, CAP, nativeShare
 * الواجهة المصدَّرة: window.RosterPrint = {openPv, closePv, renderDoc, makeDoc}
 * الإعدادات تُحفظ في localStorage بالمفتاح roster_tpl (الشكل والمجموعات)
 * واختيارات اليوم في roster_day (الوجبات وأفراد كل مجموعة).
 */
(function(){
'use strict';
const H=window.RosterHost;
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));

const DEF={
  title:'واجبات السرية الثالثة ليوم {day}',
  issuer:'أصدرها (الرائد عادل طالب علي حمزة . امر السرية وكالة)',
  fs:9, rowH:6, gap:4, mt:10, mb:10, ms:10, sigGap:12, totals:true,
  blocks:[
    {id:'roster',type:'roster',name:'قوة الحضور',col:'r'},
    {id:'p1',type:'pick',name:'الشركة الصينية',col:'l'},
    {id:'away',type:'away',name:'بيان المتفرقة',col:'l',cats:[
      {label:'إجازة',match:'إجازة'},
      {label:'مرضية',match:'مرضية'},
      {label:'سجن',match:'سجن / توقيف'},
      {label:'غياب',match:'غياب'},
      {label:'أخرى',match:'*'}
    ]}
  ]
};
let TPL=clone(DEF), DAY={shifts:[],picks:{}};
try{const t=JSON.parse(localStorage.getItem('roster_tpl')); if(t&&t.blocks) TPL=Object.assign(clone(DEF),t)}catch(e){}
try{const d=JSON.parse(localStorage.getItem('roster_day')); if(d) DAY=Object.assign({shifts:[],picks:{}},d)}catch(e){}
const saveTpl=()=>H.lsSet('roster_tpl',JSON.stringify(TPL));
const saveDay=()=>H.lsSet('roster_day',JSON.stringify(DAY));
const isShift=r=>H.SH.includes(r['الفئة']);
const present=r=>!H.away(r['الحالة']);

let MODE='sheet';

/* ---------- بناء البيانات ---------- */
function source(){
  const arch=H.pvArch&&H.ARCH&&H.ARCH[H.pvArch];
  return {rows: arch? H.arcRows(arch) : H.rows, date: H.pvArch||H.dateOv||H.dstr()};
}
function shiftsToday(){
  const s=[...(H.sel||[])].filter(x=>H.SH.includes(x));
  if(DAY.date===H.dstr()&&DAY.shifts.length) return DAY.shifts;
  return s.length?s:H.SH.slice(0,2);
}
function blocksFor(mode){
  if(mode==='all'){
    const bl=H.SH.map((s,i)=>({id:'all'+i,type:'roster',name:'وجبة '+H.LET(s),shifts:[s],col:i%2?'l':'r'}));
    bl.push({id:'allaway',type:'away',name:'بيان المتفرقة',col:'l',cats:TPL.blocks.find(b=>b.type==='away').cats});
    return bl;
  }
  if(mode==='away') return [TPL.blocks.find(b=>b.type==='away')];
  return TPL.blocks;
}
function build(mode){
  const {rows,date}=source();
  const shifts=mode==='all'? H.SH.slice() : shiftsToday();
  const pool=rows.filter(r=>!isShift(r)||shifts.includes(r['الفئة']));
  const blocks=blocksFor(mode);
  const used=new Set();
  const out=[];
  // مجموعات الاختيار أولاً (تأخذ أفرادها من الوجبات المختارة)
  blocks.filter(b=>b.type==='pick').forEach(b=>{
    const ids=(DAY.picks[b.id]||[]).map(String);
    const list=pool.filter(r=>ids.includes(String(r.ID)));
    list.forEach(r=>used.add(r));
    out.push({b,list});
  });
  blocks.forEach(b=>{
    if(b.type==='roster'){
      const sh=b.shifts||shifts;
      const list=pool.filter(r=>isShift(r)&&sh.includes(r['الفئة'])&&present(r)&&!used.has(r));
      list.forEach(r=>used.add(r));
      out.push({b,list});
    }
  });
  blocks.forEach(b=>{
    if(b.type==='away'){
      const list=pool.filter(r=>!used.has(r)&&(!present(r)||!isShift(r)));
      const cats=(b.cats||[]).map(c=>({label:c.label,match:c.match,list:[]}));
      const other=cats.find(c=>c.match==='*');
      list.forEach(r=>{
        const st=r['الحالة']||'';
        const c=cats.find(c=>c.match!=='*'&&c.match===st)||other;
        if(c) c.list.push(r);
      });
      out.push({b,cats});
    }
  });
  // ترتيب الإخراج حسب ترتيب الكتل في القالب
  const order=blocks.map(b=>b.id);
  out.sort((x,y)=>order.indexOf(x.b.id)-order.indexOf(y.b.id));
  const total=pool.filter(isShift).length;
  const here=pool.filter(r=>isShift(r)&&present(r)).length;
  return {mode,date,shifts,out,total,here,pool};
}

/* ---------- HTML الصفحة (تقسيم إلى صفحات حسب إعداد الصفحة) ---------- */
const PAGE_CSS=`
#pv{position:fixed;inset:0;z-index:60;background:#3d4a5c;display:flex;flex-direction:column}
#pv[hidden]{display:none!important}
#pvs{flex:1;overflow:auto;padding:12px 0}
#pr{margin:0 auto;width:max-content}
.rp-tabs{display:flex;gap:4px;padding:8px 12px;background:#102a52}
.rp-tabs button{flex:1;border:0;border-radius:10px;padding:9px 4px;background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:13px}
.rp-tabs button.on{background:#fff;color:#102a52;font-weight:700}
.rp-page{box-sizing:border-box;background:#fff;color:#000;font-family:Tahoma,Arial,sans-serif;direction:rtl;display:flex;flex-direction:column;overflow:hidden;margin:0 auto 12px;box-shadow:0 6px 20px rgba(0,0,0,.35);line-height:1.25}
.rp-page *{box-sizing:border-box}
.rp-h1{text-align:center;font-weight:bold;font-size:1.5em}
.rp-h2{text-align:center;font-size:.95em;margin-top:1mm}
.rp-date{display:flex;justify-content:space-between;border-bottom:2px solid #000;padding:1mm 0;margin-bottom:3mm}
.rp-cols{display:flex;gap:4mm;align-items:flex-start}
.rp-cols>div{flex:1;min-width:0}
.rp-blk{margin-bottom:3mm}
.rp-blk h3{margin:0;font-size:1.05em;text-align:center;border:1px solid #000;border-bottom:0;background:#d9e2ee;padding:1mm}
.rp-t{width:100%;border-collapse:collapse;table-layout:fixed}
.rp-t th,.rp-t td{border:1px solid #000;padding:0 1mm;height:var(--rh);overflow:hidden;white-space:nowrap;text-align:center}
.rp-t td:nth-child(3){text-align:right}
.rp-t th{background:#eee}
.rp-cat{font-weight:bold;background:#f3f3f3}
.rp-tot{border:1px solid #000;align-self:flex-start;padding:1mm 4mm;font-weight:bold;background:#eee}
.rp-sig{margin-top:auto;display:grid;text-align:center;gap:4mm}
.rp-sig b,.rp-sig span{display:block;min-height:1.3em}
.rp-num{text-align:center;font-size:.8em;margin-top:2mm}
.rp-wcols{width:100%}.rp-wcols>tbody>tr>td{vertical-align:top}
@media print{body>*:not(#pv){display:none!important}body{overflow:visible!important;background:#fff!important}#pv{position:static;display:block;background:#fff}.pvbar,.rp-tabs,.pvw{display:none!important}#pvs{overflow:visible;padding:0}#pr{zoom:1!important}.rp-page{margin:0;box-shadow:none;break-after:page}.rp-page:last-child{break-after:auto}}
`;
const size=pg=>pg.orient==='l'?[297,210]:[210,297];
const widths=(pg,W)=>{const r=pg.wr||W*.19, n=pg.wn||W*.26, seq=7; return [seq,r,Math.max(10,W-seq-r-n),n]};
function items(o,shifts){
  const rows=[];
  if(o.cats) o.cats.filter(c=>c.list.length).forEach(c=>{rows.push({cat:`${c.label} (${c.list.length})`});c.list.forEach((r,i)=>rows.push({r,n:i+1,note:true}))});
  else o.list.forEach((r,i)=>rows.push({r,n:i+1}));
  const sh=o.b.shifts||shifts;
  const extra=o.b.type==='roster'?' — '+sh.map(s=>'وجبة '+H.LET(s)).join(' و '):'';
  return {title:o.b.name+extra+` (${o.cats?rows.filter(x=>x.r).length:o.list.length})`,rows,col:o.b.col};
}
function layout(d,pg){
  const [pw,ph]=size(pg), c=pg.cols||(d.out.length>1?2:1);
  const W=(pw-2*pg.m-4*(c-1))/c;
  const all=d.out.map(o=>items(o,d.shifts));
  if(d.mode==='sheet') all.sort((a,b)=>(a.col==='l')-(b.col==='l'));
  const plan=fs=>{
    const rh=fs*.3528*1.85;
    const sig=H.SIG&&H.SIG.on?fs*.3528*7+TPL.sigGap:0;
    const cap=Math.max(6,Math.floor((ph-2*pg.m-fs*.3528*7-sig-12)/rh));
    // تعبئة متصلة: العمود الأيمن ثم الأيسر ثم الصفحة التالية
    const flow=[[]]; let free=cap;
    all.forEach(b=>{let k=0;do{
      if(free<4){flow.push([]);free=cap}
      const take=Math.min(b.rows.length-k,free-3);
      flow[flow.length-1].push({title:b.title+(k?' — تابع':''),rows:b.rows.slice(k,k+take)});
      k+=take; free-=take+3;
    }while(k<b.rows.length)});
    const count=Math.ceil(flow.length/c);
    const pages=Array.from({length:c},(_,j)=>Array.from({length:count},(_,i)=>flow[i*c+j]||[]));
    return {fs,rh,pages,count};
  };
  let p;
  if(pg.fs>0) p=plan(pg.fs);
  else for(let fs=11;fs>=6;fs-=.25){p=plan(fs);if(p.count<=(pg.pages||1))break}
  const w=widths(pg,W), nameW=w[2];
  const longest=Math.max(0,...d.pool.map(r=>String(r['الاسم الكامل']||'').length));
  const minNameW=longest*p.fs*.3528*.5;
  return Object.assign(p,{c,W,w,nameW,minNameW,nameTight:nameW<minNameW});
}
function cell(t,mm,fs,pg){
  t=String(t==null?'':t); const need=t.length*fs*.3528*.5;
  const k=pg.nfit!=='c'&&need>mm-2?Math.max(.65,(mm-2)/need):1;
  return `<td${k<1?` style="font-size:${k.toFixed(2)}em"`:''}>${esc(t)}</td>`;
}
function blockHtml(b,L,pg){
  const body=b.rows.map(x=>x.cat?`<tr><td class="rp-cat" colspan="4">${esc(x.cat)}</td></tr>`:
    `<tr><td>${x.n}</td>${cell(x.r['الرتبة'],L.w[1],L.fs,pg)}${cell(x.r['الاسم الكامل'],L.w[2],L.fs,pg)}${cell(x.note?(x.r['الملاحظات']||'').replace(/\s*—?\s*$/,''):H.noteOf(x.r),L.w[3],L.fs,pg)}</tr>`).join('');
  return `<div class="rp-blk"><h3>${esc(b.title)}</h3><table class="rp-t"><colgroup>${L.w.map(v=>`<col style="width:${(v/L.W*100).toFixed(1)}%"/>`).join('')}</colgroup><thead><tr><th>ت</th><th>الرتبة</th><th>الاسم الكامل</th><th>ملاحظات</th></tr></thead><tbody>${body||'<tr><td colspan="4">لا يوجد</td></tr>'}</tbody></table></div>`;
}
function sigHtml(d){
  const S=H.SIG; if(!S||!S.on||!S.list.length) return '';
  return `<div class="rp-sig" style="grid-template-columns:repeat(${S.list.length},1fr);padding-top:${TPL.sigGap}mm">${S.list.map(g=>`<div><span>${esc(g.rank)}</span><b>${esc(g.name)}</b><span>${esc(g.pos)}</span><span>${esc(g.date||H.fmtD(d.date))}</span></div>`).join('')}</div>`;
}
function pagesHtml(d,pg,word){
  const L=layout(d,pg), [pw,ph]=size(pg);
  const title=(TPL.title||'').replace('{day}',H.fmtD(d.date));
  return Array.from({length:L.count},(_,i)=>{
    const cols=L.pages.map(c=>(c[i]||[]).map(b=>blockHtml(b,L,pg)).join(''));
    const body=word?`<table class="rp-wcols"><tr>${cols.map(x=>`<td>${x}</td>`).join('')}</tr></table>`:`<div class="rp-cols">${cols.map(x=>`<div>${x}</div>`).join('')}</div>`;
    const last=i===L.count-1;
    return `<div class="rp-page" style="width:${pw}mm;height:${ph}mm;padding:${pg.m}mm;font-size:${L.fs}pt;--rh:${L.rh.toFixed(2)}mm"><div class="rp-h1">${esc(title)}</div><div class="rp-h2">${esc(TPL.issuer)}</div><div class="rp-date"><span>${d.mode==='away'?'بيان المتفرقة':d.mode==='all'?'جميع الأفراد':'الكشف اليومي'}</span><span>${esc(H.fmtD(d.date))}</span></div>${body}${last&&TPL.totals?`<div class="rp-tot">الكلي ${d.total}، الحاضر ${d.here}، المتفرقة ${d.total-d.here}</div>`:''}${last?sigHtml(d):''}${L.count>1?`<div class="rp-num">صفحة ${i+1} من ${L.count}</div>`:''}</div>`;
  });
}
window.makeDoc=pg=>{const d=build(MODE);return Object.assign(d,{L:layout(d,pg||PG)})};

/* ---------- العرض والمعاينة ---------- */
const makeDoc=()=>window.makeDoc(PG);
function tabs(){
  let t=$('#rpTabs');
  if(!t){t=document.createElement('div');t.className='rp-tabs';t.id='rpTabs';$('#pv').insertBefore(t,$('#pvWarn'))}
  t.innerHTML=[['sheet','الكشف اليومي'],['away','المتفرقة'],['all','جميع الأفراد']].map(([k,n])=>`<button class="${MODE===k?'on':''}" data-m="${k}">${n}</button>`).join('');
  t.querySelectorAll('button').forEach(b=>b.onclick=()=>{MODE=b.dataset.m;renderDoc()});
}
function renderDoc(){
  const pr=$('#pr'); if(!pr||$('#pv').hidden) return;
  const d=build(MODE), pages=pagesHtml(d,PG), L=layout(d,PG);
  pr.innerHTML=`<style>${PAGE_CSS}@page{size:A4 ${PG.orient==='l'?'landscape':'portrait'};margin:0}</style>`+pages.join('');
  tabs();
  pr.style.zoom=Math.min(1.4,($('#pvs').clientWidth-16)/(size(PG)[0]*3.7795));
  const tag=$('#pvTag'); if(tag){tag.textContent=pages.length+' صفحة';tag.hidden=false}
  const zv=$('#zv'); if(zv) zv.textContent=+L.fs.toFixed(2)+'pt';
  const w=$('#pvWarn'); if(w){const m=[];if(!PG.fs&&L.count>PG.pages)m.push('الأسماء لا تسعها '+PG.pages+' صفحة، أضيفت صفحات');if(L.nameTight)m.push('عمود الاسم ضيق');w.textContent=m.join(' — ');w.hidden=!m.length}
}

function openPv(m){
  MODE=m||'sheet';
  ensureEditorBtns();
  const pv=$('#pv'); if(!pv) return;
  const pr=$('#pvPr'); if(pr) pr.hidden=!!H.CAP();
  pv.hidden=false; document.body.style.overflow='hidden';
  renderDoc();
  if(history.pushState&&!H.CAP()) try{history.pushState({pv:1},'')}catch(_){}
}
function closePv(){
  $('#pv').hidden=true; document.body.style.overflow='';
  H.pvArch=null;
  if(H.pvFromArch){H.pvFromArch=false; H.renderArch(); $('#dA').showModal()}
}

/* ---------- تصدير PDF (صورة بدقة عالية داخل ملف PDF) ---------- */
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
    const name=(MODE==='all'?'جميع-الأفراد':'الكشف')+'-'+H.dstr()+'.pdf';
    if(H.CAP()&&H.nativeShare) return H.nativeShare(blob,name,'PDF');
    download(blob,name);
  }catch(e){ H.toast('تعذّر إنشاء PDF: '+e.message) }
}

/* ---------- تصدير Word (ملف .doc يُفتح ويُعدَّل مباشرة في Word) ---------- */
function exportWord(){
  const d=build(MODE);
  const css=`@page WordSection1{size:${size(PG)[0]}mm ${size(PG)[1]}mm;margin:${PG.m}mm}
div.WordSection1{page:WordSection1;font-family:Tahoma,Arial;direction:rtl;font-size:${PG.fs||9}pt}
table{border-collapse:collapse;width:100%}
td,th{border:1px solid #000;padding:2px 4px;font-size:${PG.fs||9}pt}
th{background:#f3f3f3}
h1{text-align:center;font-size:${(PG.fs||9)*1.5}pt}
.cat{font-weight:bold;text-align:center;background:#fafafa}
.wc{border:none}.wc>td{border:none;vertical-align:top;width:50%}
.blk h3{text-align:center;font-size:${(PG.fs||9)*1.05}pt;background:#eee;border:1px solid #000}
.sig{text-align:center}`;
  const pg='<div class="WordSection1">'+pagesHtml(d,PG,true).map(h=>h.replace(/ style="width:[^"]*"/,'')).join('<br style="page-break-before:always"/>')+'</div>';
  const html=`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>${css}</style></head><body dir="rtl">${pg}</body></html>`;
  const blob=new Blob(['\ufeff'+html],{type:'application/msword'});
  download(blob,(MODE==='all'?'جميع-الأفراد':'الكشف')+'-'+H.dstr()+'.doc');
  H.toast('تم تنزيل ملف Word قابل للتعديل');
}
function download(blob,name){
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name;
  document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
}

/* ---------- محرر الكشف (القالب والمجموعات والحالات) ---------- */
function ensureEditorBtns(){
  const pdf=$('#pvPdf'); if(!pdf||$('#pvWord')) return;
  const b=document.createElement('button'); b.className='btn'; b.id='pvWord'; b.textContent='ورد';
  const g=document.createElement('button'); g.className='btn'; g.id='pvGrp'; g.textContent='المجموعات'; g.onclick=openEditor; $('#pvSet').after(g);
  b.onclick=exportWord; pdf.parentNode.insertBefore(b,pdf);
}
function ensureEditor(){
  let ed=$('#rpEd'); if(ed) return ed;
  ed=document.createElement('dialog'); ed.id='rpEd';
  ed.style.cssText='width:min(96vw,560px);max-height:92vh;border:0;border-radius:12px;padding:0;font-family:Tahoma,Arial;direction:rtl';
  document.body.appendChild(ed);
  return ed;
}
function openEditor(){
  const ed=ensureEditor();
  const pool=H.rows.filter(r=>!isShift(r)||H.SH.includes(r['الفئة']));
  const sh=shiftsToday();
  const inp=(v,ph,attrs='')=>`<input value="${esc(v)}" placeholder="${esc(ph||'')}" ${attrs} style="width:100%;padding:.4rem;border:1px solid #bbb;border-radius:6px;font:inherit;box-sizing:border-box">`;
  const sec=(t,html)=>`<fieldset style="border:1px solid #ddd;border-radius:8px;margin:.6rem 0;padding:.6rem"><legend style="font-weight:bold;padding:0 .3rem">${t}</legend>${html}</fieldset>`;
  const blocksHtml=TPL.blocks.map((b,i)=>{
    let extra='';
    if(b.type==='pick'){
      extra=`<div style="max-height:160px;overflow:auto;border:1px solid #eee;padding:.3rem;margin-top:.3rem">${
        pool.filter(r=>isShift(r)&&sh.includes(r['الفئة'])||!isShift(r)).map(r=>`<label style="display:block;padding:.15rem 0"><input type="checkbox" data-pk="${esc(b.id)}" data-id="${esc(r.ID)}" ${(DAY.picks[b.id]||[]).map(String).includes(String(r.ID))?'checked':''}> ${esc(r['الرتبة'])} ${esc(r['الاسم الكامل'])}</label>`).join('')
      }</div>`;
    }
    if(b.type==='away'){
      extra=(b.cats||[]).map((c,j)=>`<div style="display:flex;gap:.3rem;margin:.2rem 0">${inp(c.label,'الاسم في الكشف','data-cl="'+i+','+j+'"')}${inp(c.match,'الحالة (* = البقية)','data-cm="'+i+','+j+'"')}<button data-cdel="${i},${j}" class="btn" style="flex:0 0 auto">×</button></div>`).join('')+
        `<button data-cadd="${i}" class="btn" style="margin-top:.3rem">+ حالة</button>`;
    }
    const canDel=b.type!=='roster'||TPL.blocks.filter(x=>x.type==='roster').length>1;
    return `<div style="border:1px solid #eee;border-radius:8px;padding:.5rem;margin:.4rem 0">
      <div style="display:flex;gap:.3rem;align-items:center">${inp(b.name,'اسم المجموعة','data-bn="'+i+'"')}
      <select data-bc="${i}" style="padding:.3rem;border-radius:6px"><option value="r"${b.col!=='l'?' selected':''}>يمين</option><option value="l"${b.col==='l'?' selected':''}>يسار</option></select>
      ${canDel?`<button data-bdel="${i}" class="btn">حذف</button>`:''}</div>
      <div style="font-size:.8rem;color:#666;margin-top:.2rem">${b.type==='roster'?'قوة الحضور تلقائياً من الوجبات المختارة':b.type==='pick'?'اختر أفرادها لهذا اليوم':'حالات تلقائية حسب الحالة'}</div>${extra}</div>`;
  }).join('');
  const shiftChecks=H.SH.map(s=>`<label style="margin-inline-end:.8rem"><input type="checkbox" data-sh="${esc(s)}" ${sh.includes(s)?'checked':''}> ${esc(s)}</label>`).join('');
  const page=`${sec('العنوان والتواقيع',
      `<label>العنوان (استخدم {day} للتاريخ)${inp(TPL.title,'','data-t="title"')}</label>
       <label>المصدر${inp(TPL.issuer,'','data-t="issuer"')}</label>
       <label>المسافة قبل التواقيع (mm)${inp(TPL.sigGap,'','type="number" data-n="sigGap"')}</label>
       <label style="display:block;margin-top:.4rem"><input type="checkbox" id="rpTot" ${TPL.totals?'checked':''}> إظهار الكلي والحاضر</label>`)}`;
  const day=sec('اليوم — الوجبات المختارة',`<div>${shiftChecks}</div>`);
  const groups=sec('المجموعات',`${blocksHtml}
    <div style="display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.4rem">
      <button id="rpAddPick" class="btn">+ مجموعة (شركة / مرابطة / واجب)</button>
      <button id="rpReset" class="btn">استعادة الافتراضي</button></div>`);
  ed.innerHTML=`<div style="padding:.8rem 1rem;position:sticky;top:0;background:#fff;border-bottom:1px solid #eee;display:flex;justify-content:space-between;align-items:center;z-index:1">
      <b>إعداد الكشف</b><button id="rpClose" class="btn">إغلاق</button></div>
    <div style="padding:.6rem 1rem;overflow:auto">${day}${groups}${page}
      <div style="display:flex;gap:.4rem;flex-wrap:wrap;margin:.6rem 0">
        <button id="rpWord" class="btn pri">تصدير Word</button>
        <button id="rpShow" class="btn">عرض المعاينة</button></div></div>`;
  wireEditor(ed);
  if(!ed.open) ed.showModal();
}
function wireEditor(ed){
  const rerender=()=>{saveTpl();saveDay();renderDoc()};
  ed.querySelectorAll('[data-sh]').forEach(c=>c.onchange=()=>{
    DAY.date=H.dstr(); DAY.shifts=[...ed.querySelectorAll('[data-sh]:checked')].map(x=>x.dataset.sh);
    openEditor(); rerender();
  });
  ed.querySelectorAll('[data-t]').forEach(i=>i.oninput=()=>{TPL[i.dataset.t]=i.value;rerender()});
  ed.querySelectorAll('[data-n]').forEach(i=>i.oninput=()=>{TPL[i.dataset.n]=+i.value||0;rerender()});
  $('#rpTot').onchange=e=>{TPL.totals=e.target.checked;rerender()};
  ed.querySelectorAll('[data-bn]').forEach(i=>i.oninput=()=>{TPL.blocks[+i.dataset.bn].name=i.value;rerender()});
  ed.querySelectorAll('[data-bc]').forEach(s=>s.onchange=()=>{TPL.blocks[+s.dataset.bc].col=s.value;rerender()});
  ed.querySelectorAll('[data-bdel]').forEach(b=>b.onclick=()=>{const bl=TPL.blocks.splice(+b.dataset.bdel,1)[0];delete DAY.picks[bl.id];openEditor();rerender()});
  ed.querySelectorAll('[data-pk]').forEach(c=>c.onchange=()=>{
    const k=c.dataset.pk; const set=new Set((DAY.picks[k]||[]).map(String));
    c.checked?set.add(c.dataset.id):set.delete(c.dataset.id); DAY.picks[k]=[...set]; rerender();
  });
  ed.querySelectorAll('[data-cl]').forEach(i=>i.oninput=()=>{const [a,b]=i.dataset.cl.split(',').map(Number);TPL.blocks[a].cats[b].label=i.value;rerender()});
  ed.querySelectorAll('[data-cm]').forEach(i=>i.oninput=()=>{const [a,b]=i.dataset.cm.split(',').map(Number);TPL.blocks[a].cats[b].match=i.value;rerender()});
  ed.querySelectorAll('[data-cdel]').forEach(b=>b.onclick=()=>{const [a,c]=b.dataset.cdel.split(',').map(Number);TPL.blocks[a].cats.splice(c,1);openEditor();rerender()});
  ed.querySelectorAll('[data-cadd]').forEach(b=>b.onclick=()=>{TPL.blocks[+b.dataset.cadd].cats.push({label:'حالة جديدة',match:''});openEditor();rerender()});
  $('#rpAddPick').onclick=()=>{const n=prompt('اسم المجموعة (مثال: الشركة الصينية، المرابطة، واجب معين)','مجموعة جديدة');if(!n)return;TPL.blocks.push({id:'p'+Date.now(),type:'pick',name:n,col:'l'});openEditor();rerender()};
  $('#rpReset').onclick=()=>{if(!confirm('إعادة القالب إلى الافتراضي؟'))return;TPL=clone(DEF);openEditor();rerender()};
  $('#rpClose').onclick=()=>{ed.close();rerender()};
  $('#rpShow').onclick=()=>{ed.close();rerender()};
  $('#rpWord').onclick=exportWord;
}

/* ---------- ربط الأزرار ---------- */
$('#bPv').onclick=()=>{H.pvArch=null;openPv('sheet')};
$('#bAll').onclick=()=>{H.pvArch=null;openPv('all')};
$('#pvX').onclick=closePv;
$('#pvPr').onclick=()=>window.print();
$('#pvPdf').onclick=sharePdf;
$('#pvSet').onclick=openPgSet;
const bump=v=>{PG.fs=Math.max(5,Math.min(20,(PG.fs||layout(build(MODE),PG).fs)+v));savePG();renderDoc()};
$('#zmP').onclick=()=>bump(.5);
$('#zmM').onclick=()=>bump(-.5);
addEventListener('resize',()=>{ if(!$('#pv').hidden) renderDoc() });

window.RosterPrint={openPv,closePv,renderDoc,makeDoc};
})();
