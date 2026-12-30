(function(){const st=document.createElement('style');st.textContent=".rt{width:100%;border-collapse:collapse;table-layout:fixed;font-size:9pt;margin-bottom:5mm}\n.rt th{height:8mm;background:#d9d9d9;border:.5pt solid #000;font-weight:700;padding:0 1mm;font-size:9pt}#pr>*{min-width:0}.rt td{height:6.5mm;border:.5pt solid #000;text-align:center;padding:0 1mm}\n.rt th:first-child,.rt td:first-child{width:26mm;text-align:right}.rt tr.tot td{background:#eee;font-weight:700}\n.sg{display:grid;gap:6mm;margin-top:auto;padding-top:4mm;text-align:center}\n.sgb{display:flex;flex-direction:column;height:30mm}\n#pr h1{height:11mm;line-height:11mm;margin:0 0 5mm;font-size:19pt;font-weight:700;white-space:nowrap;text-align:center}\n.sub{height:6mm;line-height:6mm;text-align:center;font-size:10.5pt;color:#222}\n.pb1{height:15mm;margin-bottom:4mm;border:1pt solid #000;border-radius:1.5mm;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1mm}\n.pbt{font-weight:700;font-size:11pt;line-height:1.2}.pbr{display:flex;justify-content:space-around;width:100%;padding:0 4mm}\n.pbr label{font-size:9.5pt;margin-left:1.5mm}.pbr b{font-size:12.5pt}\n.kp{height:14mm;margin-bottom:4mm;display:grid;grid-template-columns:repeat(4,1fr);gap:4mm}\n.kp div{border:.8pt solid #000;border-radius:1.5mm;display:flex;flex-direction:column;align-items:center;justify-content:center}\n.kp label{font-size:8.5pt}.kp b{font-size:14pt;line-height:1.15}\n.pr.z{background:#f1f3f6}\n.sg{display:grid;gap:0;margin-top:auto;padding-top:4mm}\n.page{position:relative;background:#fff;color:#000;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;margin:0 0 6mm;box-shadow:0 4px 24px rgba(0,0,0,.45)}\n.ct{height:8mm;line-height:8mm;text-align:center;font-weight:700;font-size:10pt;margin-bottom:2mm}\n.pc{display:grid;grid-template-columns:repeat(var(--c),1fr);column-gap:6mm;column-count:auto;align-items:start}\n.page>*{min-width:0}.page>.rt{width:100%;max-width:100%}.rt th,.rt td{white-space:nowrap;overflow:hidden;text-overflow:clip}\n#pv{position:fixed;inset:0;z-index:60;background:#4b5563;display:flex;flex-direction:column}\n.pvbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 10px;background:#fff;border-bottom:1px solid var(--ln)}\n.zg{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--ln);border-radius:8px;padding:2px 4px}\n.zg button{border:0;background:#f1f4f7;border-radius:6px;padding:4px 10px;cursor:pointer;font-weight:700}\n.pvbar select{padding:7px;border:1px solid var(--ln);border-radius:8px}\n.pvbody{flex:1;overflow:auto;padding:12px 0}\n#pvs{position:relative;width:calc(var(--pw,210)*1mm*var(--s,.45));height:calc(var(--ph2,297)*1mm*var(--s,.45));margin:0 auto}\n#pr{position:absolute;top:0;right:0;width:calc(var(--pw,210)*1mm);transform:scale(var(--s,.45));transform-origin:top right}\n#pr h1{text-align:center;font-size:19pt;margin:0 0 5mm;font-weight:700;white-space:nowrap}\n.hd{display:grid;grid-template-columns:repeat(var(--c),1fr);column-gap:6mm}\n.pr{display:grid;grid-template-columns:var(--gt);height:var(--rh);line-height:var(--rh);font-size:var(--fs);border:.5pt solid #000;border-top:0;break-inside:avoid}\n.pr>*{margin:0;padding:0 1.2mm;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;border-left:.5pt solid #000;font-style:normal;font-weight:500;text-decoration:none}\n.pr>b{font-weight:700}.pr.fitn>*{text-overflow:clip}\n.pr>*:last-child{border-left:0}.pr i{text-align:center;padding:0}\n.pr.h{background:#d9d9d9;border-top:.8pt solid #000}.pr.h>*{font-weight:700}\n.ps{height:var(--rh);line-height:var(--rh);font-size:var(--fs);font-weight:700;text-align:center;background:#c4c4c4;border:.5pt solid #000;border-top:0;break-after:avoid;break-inside:avoid}\n.pvw{background:#fff4e0;color:#7a4b00;border-bottom:1px solid #f3c36b;padding:6px 12px;font-size:12.5px;text-align:center}\n@media print{\n *{-webkit-print-color-adjust:exact;print-color-adjust:exact}\n body{background:#fff}\n .scr,.pvbar,.pvw,#toast,.snk{display:none!important}\n #pv{position:static;display:block!important;background:#fff}\n .pvbody{overflow:visible;padding:0}\n #pvs{width:auto!important;height:auto!important;margin:0}\n #pr{position:static;width:auto;transform:none}\n .page{margin:0!important;box-shadow:none!important;break-after:page;page-break-after:always}\n .page:last-child{break-after:auto;page-break-after:auto}\n}\n";document.head.appendChild(st)})();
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
 }else if(mode==='all'){
  d.title='قائمة جميع أفراد السرية الثالثة';d.sub=`ليوم ${day} ${dsx}`;d.top+=6;
  let n=0;const add=(name,list)=>{if(!list.length)return;d.E.push({sec:`${name} (${list.length})`});list.forEach(r=>d.E.push({n:++n,k:r['الرتبة'],m:r['الاسم الكامل'],t:noteOf(r)}))};
  SH.forEach(c=>add('وجبة '+LET(c),rows.filter(r=>r['الفئة']===c)));add('بدون وجبة',rows.filter(r=>!SH.includes(r['الفئة'])));
  d.maxN=n;d.rhMax=8;d.fsMax=13;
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
function docHtml(d){const L=d.L,g=L.g,nf=PG.nfit!=='c'?' fitn':'';
 const hd=`<div class="pr h${nf}">${d.cols.map((c,i)=>`<${TG[c]}>${d.heads[i]}</${TG[c]}>`).join('')}</div>`;
 const row=e=>e.sec?`<div class="ps">${esc(e.sec)}</div>`:`<div class="pr${e.n%2===0?' z':''}${nf}">${d.cols.map(c=>`<${TG[c]}>${esc(e[c])}</${TG[c]}>`).join('')}</div>`;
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
function openPv(m){pvMode=m||'sheet';$('#pvPr').hidden=!!CAP();$('#pv').hidden=false;document.body.style.overflow='hidden';renderDoc();if(history.pushState&&!CAP())try{history.pushState({pv:1},'')}catch(_){}}
function closePv(){$('#pv').hidden=true;document.body.style.overflow='';pvArch=null;if(pvFromArch){pvFromArch=false;renderArch();$('#dA').showModal()}}
$('#bPv').onclick=()=>{pvArch=null;openPv('sheet')};$('#bAll').onclick=()=>{pvArch=null;openPv('all')};$('#pvX').onclick=closePv;$('#pvPr').onclick=()=>window.print();
const zm=d=>{if(PG.fs>0){PG.fs=Math.max(5,Math.min(20,+(PG.fs+(d>0?.5:-.5)).toFixed(1)));savePG()}else{const z=Math.max(.6,Math.min(1,+(Math.min(1,zoom)+d).toFixed(2)));if(z===Math.min(1,zoom)&&d>0)toast('هذا أكبر حجم يتسع للصفحة — ارفع عدد الصفحات أو اختر خطاً يدوياً');zoom=z;lsSet('roster_zoom',String(z))}renderDoc()};
$('#zmP').onclick=()=>zm(.05);$('#zmM').onclick=()=>zm(-.05);
addEventListener('resize',fitPv);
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
 return {pdf:new Blob(parts,{type:'application/pdf'}),name:`${d.mode==='all'?'جميع-الأفراد':'الموجود'}-${d.date}.pdf`,date:d.date};
}
$('#pvPdf').onclick=async()=>{toast('جارٍ إنشاء ملف PDF…');
 try{const {pdf,name,date}=await sheetPdf(),file=new File([pdf],name,{type:'application/pdf'});
  if(CAP())await nativeShare(pdf,'roster-'+(pvMode==='all'?'all-':'')+date+'.pdf',name);
  else if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:name});
  else{dlBlob(pdf,name);toast('تم تنزيل ملف PDF')}
 }catch(e){if(e.name!=='AbortError'){console.error(e);alert('تعذّر إنشاء ملف PDF: '+e.message)}}};
