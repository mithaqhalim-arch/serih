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
  if(!DAY.shifts||!DAY.shifts.length){
    const s=[...(H.sel||[])].filter(x=>H.SH.includes(x));
    DAY.shifts=s.length?s:H.SH.slice(0,2);
  }
  return DAY.shifts;
}
function blocksFor(mode){
  if(mode==='all'){
    const bl=H.SH.map((s,i)=>({id:'all'+i,type:'roster',name:'وجبة '+H.LET(s),shifts:[s],col:i%2?'l':'r'}));
    bl.push({id:'allaway',type:'away',name:'بيان المتفرقة',col:'l',cats:TPL.blocks.find(b=>b.type==='away').cats});
    return bl;
  }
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
  const here=out.reduce((n,o)=>n+(o.list?o.list.filter(present).length:0),0);
  return {mode,date,shifts,out,total,here,pool};
}

/* ---------- HTML الصفحة ---------- */
const PAGE_CSS=`
#pv{position:fixed;inset:0;z-index:60;background:#4b5563;display:flex;flex-direction:column}
#pv[hidden]{display:none!important}
#pvs{flex:1;overflow:auto;padding:8px 0}
#pr{margin:0 auto;width:210mm}
.rp-page{box-sizing:border-box;width:210mm;max-width:210mm;height:297mm;background:#fff;color:#000;font-family:Tahoma,Arial,sans-serif;direction:rtl;padding:var(--mt,10mm) var(--ms,10mm) var(--mb,10mm);display:flex;flex-direction:column;overflow:hidden;font-size:var(--fs,9pt)}
.rp-h1{text-align:center;font-weight:bold;font-size:calc(var(--fs,9pt)*1.5);margin:0}
.rp-h2{text-align:center;font-size:calc(var(--fs,9pt)*.9);margin:1mm 0 0}
.rp-date{text-align:left;font-size:calc(var(--fs,9pt)*.85);margin:0 0 3mm}
.rp-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:var(--gap,4mm);align-items:start}
.rp-page *{box-sizing:border-box;height:auto;line-height:1.25;font-size:inherit}
.rp-page table{width:100%!important;min-width:0!important;max-width:100%!important;display:table!important;table-layout:fixed;margin:0;border-collapse:collapse}
.rp-page td,.rp-page th{min-width:0;font-weight:normal;white-space:normal}
.rp-page th{font-weight:bold}
.rp-cols>div,.rp-blk{min-width:0;width:100%}
.rp-blk{margin-bottom:var(--gap,4mm);break-inside:avoid}
.rp-blk h3{font-size:calc(var(--fs,9pt)*1.05);margin:0 0 1mm;text-align:center;border:1px solid #000;background:#eee;padding:.6mm}
.rp-t{width:100%;border-collapse:collapse;table-layout:fixed}
.rp-t th,.rp-t td{border:1px solid #000;padding:.4mm 1mm;height:var(--rh,6mm);font-size:var(--fs,9pt);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;vertical-align:middle}
.rp-t th{background:#f3f3f3;font-weight:bold}
.rp-cat{font-weight:bold;text-align:center;border:1px solid #000;background:#fafafa;font-size:calc(var(--fs,9pt)*.95)}
.rp-tot{margin-top:2mm;border:1px solid #000;display:inline-block;padding:1mm 3mm;font-size:var(--fs,9pt);font-weight:bold;background:#f3f3f3}
.rp-sig{margin-top:auto;display:grid;gap:4mm;text-align:center;font-size:var(--fs,9pt);padding-top:var(--sg,12mm)}
.rp-sig div{min-height:12mm}
.rp-sig b{display:block}
.rp-wcols{width:100%;border-collapse:collapse}
.rp-wcols>tbody>tr>td{vertical-align:top;width:50%;padding:0 2mm}
@media print{body *{visibility:hidden}#pv,#pv *{visibility:visible}#pv{position:absolute;inset:0;background:#fff}#pr{zoom:1!important}}
`;
function blockHtml(o,mode,shifts){
  const b=o.b;
  if(o.cats){
    const body=o.cats.filter(c=>c.list.length).map(c=>
      `<tr><td class="rp-cat" colspan="4">${esc(c.label)} (${c.list.length})</td></tr>`+
      c.list.map((r,i)=>rowHtml(r,i+1,true)).join('')).join('');
    return `<div class="rp-blk"><h3>${esc(b.name)}</h3><table class="rp-t">${colsHead()}<tbody>${body||'<tr><td colspan="4">لا يوجد</td></tr>'}</tbody></table></div>`;
  }
  const sh=b.shifts||shifts||[];
  const title = b.type==='roster' ? `${esc(b.name)} — ${esc(sh.map(s=>'وجبة '+H.LET(s)).join(' و '))} دوام` : esc(b.name);
  const rows=o.list.map((r,i)=>rowHtml(r,i+1)).join('');
  return `<div class="rp-blk"><h3>${title} (${o.list.length})</h3><table class="rp-t">${colsHead()}<tbody>${rows||'<tr><td colspan="4">لا يوجد</td></tr>'}</tbody></table></div>`;
}
const colsHead=()=>`<colgroup><col style="width:8%"/><col style="width:20%"/><col style="width:42%"/><col style="width:30%"/></colgroup><thead><tr><th>ت</th><th>الرتبة</th><th>الاسم الكامل</th><th>ملاحظات</th></tr></thead>`;
const rowHtml=(r,n,onlyNote)=>`<tr><td>${n}</td><td>${esc(r['الرتبة'])}</td><td>${esc(r['الاسم الكامل'])}</td><td>${esc(onlyNote?(r['الملاحظات']||'').replace(/\s*—?\s*$/,''):H.noteOf(r))}</td></tr>`;

function sigHtml(){
  const S=H.SIG;
  if(!S||!S.on||!S.list||!S.list.length) return '';
  return `<div class="rp-sig" style="grid-template-columns:repeat(${S.list.length},1fr)">${S.list.map(g=>`<div><span>${esc(g.rank)}</span><b>${esc(g.name)}</b><span>${esc(g.pos)}</span></div>`).join('')}</div>`;
}
function pageHtml(d,mode){
  const title=(TPL.title||'').replace('{day}',H.fmtD(d.date));
  const cols={r:[],l:[]};
  d.out.forEach(o=>cols[o.b.col==='l'?'l':'r'].push(blockHtml(o,mode,d.shifts)));
  const tot=TPL.totals?`<div class="rp-tot">الكلي = ${d.total} &#160; الحاضر = ${d.here}</div>`:'';
  const body= mode==='word'
    ? `<table class="rp-wcols"><tr><td>${cols.r.join('')}</td><td>${cols.l.join('')}</td></tr></table>`
    : `<div class="rp-cols"><div>${cols.r.join('')}</div><div>${cols.l.join('')}</div></div>`;
  return `<div class="rp-page" style="--fs:${TPL.fs}pt;--rh:${TPL.rowH}mm;--gap:${TPL.gap}mm;--mt:${TPL.mt}mm;--mb:${TPL.mb}mm;--ms:${TPL.ms}mm;--sg:${TPL.sigGap}mm">
    <div class="rp-h1">${esc(title)}</div><div class="rp-h2">${esc(TPL.issuer)}</div>
    ${TPL.title.includes("{day}")?"":`<div class="rp-date">${esc(H.fmtD(d.date))}</div>`}${body}${tot}${sigHtml()}</div>`;
}

/* ---------- العرض والمعاينة (مع ملاءمة الصفحة الواحدة) ---------- */
function makeDoc(){ return build(MODE); }
function fitOne(page){
  // يخفّض الخط والارتفاع تلقائياً حتى تبقى الصفحة في ورقة واحدة
  const inner=page;
  let guard=0;
  while(inner.scrollHeight>inner.clientHeight+1 && guard++<12){
    const fs=parseFloat(inner.style.getPropertyValue('--fs'))||9;
    const rh=parseFloat(inner.style.getPropertyValue('--rh'))||6;
    inner.style.setProperty('--fs',Math.max(5,fs-.3).toFixed(2)+'pt');
    inner.style.setProperty('--rh',Math.max(3,rh-.2).toFixed(2)+'mm');
  }
}
function renderDoc(){
  const pr=$('#pr'); if(!pr) return;
  const d=build(MODE);
  pr.innerHTML=`<style>${PAGE_CSS}</style>`+pageHtml(d,'web');
  const page=pr.querySelector('.rp-page');
  fitOne(page);
  const avail=($('#pvs')||pr).clientWidth-16;
  pr.style.zoom=Math.min(1.4,avail/(210*3.7795));
  const tag=$('#pvTag'); if(tag){tag.textContent=MODE==='all'?'جميع الأفراد':'الكشف اليومي';tag.hidden=false}
  const zv=$('#zv'); if(zv) zv.textContent=TPL.fs+'pt';
  const warn=$('#pvWarn'); if(warn) warn.textContent='';
  DOC=d;
}
let DOC=null;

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
async function pageToJpeg(){
  const d=build(MODE);
  const W=794,Hh=1123;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${Hh}px;background:#fff"><style>${PAGE_CSS}</style>${pageHtml(d,'web')}</div></foreignObject></svg>`;
  const full=svg;
  const img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(full);
  await img.decode();
  const k=3, cv=document.createElement('canvas'); cv.width=W*k; cv.height=Hh*k;
  const cx=cv.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,cv.width,cv.height);
  cx.drawImage(img,0,0,cv.width,cv.height);
  const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.92));
  return {bytes:new Uint8Array(await blob.arrayBuffer()),w:cv.width,h:cv.height};
}
function pdfBlob(img){
  const enc=new TextEncoder(), parts=[]; let len=0; const offs=[];
  const push=x=>{const b=typeof x==='string'?enc.encode(x):x; parts.push(b); len+=b.length};
  push('%PDF-1.4\n');
  const content='q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
  const bodies={
    1:'<< /Type /Catalog /Pages 2 0 R >>',
    2:'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    3:'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>'
  };
  for(let i=1;i<=5;i++){
    offs[i]=len; push(i+' 0 obj\n');
    if(i===4) push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    else if(i===5){ push(`<< /Type /XObject /Subtype /Image /Width ${img.w} /Height ${img.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`); push(img.bytes); push('\nendstream'); }
    else push(bodies[i]);
    push('\nendobj\n');
  }
  const xo=len;
  push('xref\n0 6\n0000000000 65535 f \n');
  for(let i=1;i<=5;i++) push(String(offs[i]).padStart(10,'0')+' 00000 n \n');
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xo}\n%%EOF`);
  const out=new Uint8Array(len); let p=0; parts.forEach(b=>{out.set(b,p); p+=b.length});
  return new Blob([out],{type:'application/pdf'});
}
async function sharePdf(){
  try{
    H.toast('جارٍ تجهيز PDF…');
    const img=await pageToJpeg();
    const blob=pdfBlob(img);
    const name=(MODE==='all'?'جميع-الأفراد':'الكشف')+'-'+H.dstr()+'.pdf';
    if(H.CAP()&&H.nativeShare) return H.nativeShare(blob,name,'PDF');
    download(blob,name);
  }catch(e){ H.toast('تعذّر إنشاء PDF: '+e.message) }
}

/* ---------- تصدير Word (ملف .doc يُفتح ويُعدَّل مباشرة في Word) ---------- */
function exportWord(){
  const d=build(MODE);
  const css=`@page WordSection1{size:21cm 29.7cm;margin:${TPL.mt/10}cm ${TPL.ms/10}cm ${TPL.mb/10}cm ${TPL.ms/10}cm}
div.WordSection1{page:WordSection1;font-family:Tahoma,Arial;direction:rtl;font-size:${TPL.fs}pt}
table{border-collapse:collapse;width:100%}
td,th{border:1px solid #000;padding:2px 4px;font-size:${TPL.fs}pt}
th{background:#f3f3f3}
h1{text-align:center;font-size:${TPL.fs*1.5}pt}
.cat{font-weight:bold;text-align:center;background:#fafafa}
.wc{border:none}.wc>td{border:none;vertical-align:top;width:50%}
.blk h3{text-align:center;font-size:${TPL.fs*1.05}pt;background:#eee;border:1px solid #000}
.sig{text-align:center}`;
  const pg=pageHtml(d,'word').replace(/^<div class="rp-page"[^>]*>/,'<div class="WordSection1">').replace(/<\/div>$/,'</div>');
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
  const page=`${sec('الصفحة',
      `<label>العنوان (استخدم {day} للتاريخ)${inp(TPL.title,'','data-t="title"')}</label>
       <label>المصدر${inp(TPL.issuer,'','data-t="issuer"')}</label>
       <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem;margin-top:.4rem">
       <label>الخط (pt)${inp(TPL.fs,'','type="number" step="0.5" data-n="fs"')}</label>
       <label>ارتفاع الصف (mm)${inp(TPL.rowH,'','type="number" step="0.5" data-n="rowH"')}</label>
       <label>المسافة بين الجداول (mm)${inp(TPL.gap,'','type="number" step="0.5" data-n="gap"')}</label>
       <label>الهامش الأعلى${inp(TPL.mt,'','type="number" data-n="mt"')}</label>
       <label>الهامش الأسفل${inp(TPL.mb,'','type="number" data-n="mb"')}</label>
       <label>الهامش الجانبي${inp(TPL.ms,'','type="number" data-n="ms"')}</label>
       <label>المسافة قبل التواقيع (mm)${inp(TPL.sigGap,'','type="number" data-n="sigGap"')}</label>
       </div>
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
    DAY.shifts=[...ed.querySelectorAll('[data-sh]:checked')].map(x=>x.dataset.sh);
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
$('#pvSet').onclick=openEditor;
$('#zmP').onclick=()=>{TPL.fs=Math.min(14,+(TPL.fs+.5).toFixed(1));saveTpl();renderDoc()};
$('#zmM').onclick=()=>{TPL.fs=Math.max(5,+(TPL.fs-.5).toFixed(1));saveTpl();renderDoc()};
addEventListener('resize',()=>{ if(!$('#pv').hidden) renderDoc() });

window.RosterPrint={openPv,closePv,renderDoc,makeDoc};
})();
