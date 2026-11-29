/* ===== v6: element details (personnel / weapons / vehicles), compiled report ===== */
var WP_LIST=['بندقية آلية','بندقية قنص','رشاش متوسط','رشاش ثقيل','مسدس','قاذفة قنابل','أجهزة غير فتاكة (دروع وهراوات)','قنابل دخان وغاز مسيل','كاشف متفجرات محمول','جهاز اتصال لاسلكي محمول'];
var VH_LIST=['عجلة دورية','عجلة مدرعة','ناقلة أفراد','دراجة نارية','سيارة إسعاف','عجلة إطفاء','شاحنة نقل','عجلة قيادة وسيطرة','طائرة مسيّرة للمراقبة'];
function listSum(a){var o={};(a||[]).forEach(function(x){if(x&&x.t&&x.c>0)o[x.t]=(o[x.t]||0)+x.c});return o}
function vehCount(u){var n=0;(u.vh||[]).forEach(function(x){n+=(x.c||0)});if(!n&&u.v>0)n=u.v;return n}
function wpCount(u){var n=0;(u.wp||[]).forEach(function(x){n+=(x.c||0)});return n}
forceTotals=function(plan){var keep=P;if(plan)P=plan;var o={n:0,v:0,w:0,rdS:0,rdN:0,blank:0,low:[],rows:{},wp:{},vh:{}},us=forceUnits();
 us.forEach(function(u){var r=o.rows[u.type]||(o.rows[u.type]={c:0,n:0,v:0,w:0,rd:0,rn:0});r.c++;
  if(u.n>0){o.n+=u.n;r.n+=u.n}var v=vehCount(u);if(v>0){o.v+=v;r.v+=v}var w=wpCount(u);if(w>0){o.w+=w;r.w+=w}
  var sw=listSum(u.wp),sv=listSum(u.vh);Object.keys(sw).forEach(function(k){o.wp[k]=(o.wp[k]||0)+sw[k]});Object.keys(sv).forEach(function(k){o.vh[k]=(o.vh[k]||0)+sv[k]});
  if(typeof u.rd==='number'){o.rdS+=u.rd;o.rdN++;r.rd+=u.rd;r.rn++;if(u.rd<60)o.low.push(u)}
  if(u.n===undefined&&!u.v&&!(u.vh&&u.vh.length)&&!(u.wp&&u.wp.length)&&u.rd===undefined)o.blank++});
 o.rd=o.rdN?Math.round(o.rdS/o.rdN):null;o.cnt=us.length;P=keep;return o};
function rowsHtml(u,k,list,ph){var h='';(u[k]||[]).forEach(function(x,i){h+='<div class="lrow"><input list="'+(k==='wp'?'dl-wp':'dl-vh')+'" data-xf="'+k+'|'+u.id+'|t.'+i+'" value="'+esc(x.t||'')+'" placeholder="'+ph+'"><input type="number" min="0" max="100000" inputmode="numeric" data-xf="'+k+'|'+u.id+'|c.'+i+'" value="'+(x.c===undefined?'':x.c)+'" aria-label="العدد"><button class="btn danger" data-act="lrdel" data-k="'+k+'" data-id="'+u.id+'" data-i="'+i+'" aria-label="حذف">×</button></div>'});return h}
function unitDetails(u){var f=function(k,l,mx){return '<label class="fld">'+l+'<input type="number" inputmode="numeric" min="0" max="'+mx+'" data-xf="u|'+u.id+'|'+k+'" value="'+(u[k]===undefined?'':u[k])+'" placeholder="—"></label>'};
 return '<datalist id="dl-wp">'+WP_LIST.map(function(x){return '<option value="'+x+'">'}).join('')+'</datalist><datalist id="dl-vh">'+VH_LIST.map(function(x){return '<option value="'+x+'">'}).join('')+'</datalist>'
 +'<label class="fld">الموقع: خط العرض، خط الطول (أو MGRS)<input id="pn-coord" dir="ltr" value="'+u.lat.toFixed(6)+', '+u.lon.toFixed(6)+'"></label><p class="note" dir="ltr">MGRS '+mgrs(u.lat,u.lon,5)+'</p>'
 +'<div class="grid2">'+f('n','عدد الأفراد',100000)+f('rd','الجاهزية %',100)+'</div>'
 +'<div class="lbl2">الأسلحة والمعدات</div>'+rowsHtml(u,'wp',null,'نوع السلاح')+'<button class="btn" data-act="lradd" data-k="wp" data-id="'+u.id+'">+ إضافة سلاح</button>'
 +'<div class="lbl2">الآليات</div>'+rowsHtml(u,'vh',null,'نوع الآلية')+'<button class="btn" data-act="lradd" data-k="vh" data-id="'+u.id+'">+ إضافة آلية</button>'
 +'<label class="fld">ملاحظات<textarea rows="2" data-xf="u|'+u.id+'|nt" placeholder="مهمة العنصر، قناة الاتصال، المسؤول…">'+esc(u.nt||'')+'</textarea></label>'}
var _xa0=xfApply;xfApply=function(el){var p=el.dataset.xf.split('|'),k=p[0];
 if(k==='u'||k==='wp'||k==='vh'){var u=P.units.filter(function(x){return x.id===p[1]})[0];if(!u)return;
  if(k==='u'){var f=p[2];if(f==='nt')u.nt=el.value;else{var v=parseFloat(el.value);if(isNaN(v))delete u[f];else u[f]=clamp(Math.round(v),0,f==='rd'?100:100000)}}
  else{var q=p[2].split('.'),a=u[k]=u[k]||[],it=a[+q[1]];if(it){if(q[0]==='t')it.t=el.value;else{var c=parseFloat(el.value);it.c=isNaN(c)?0:clamp(Math.round(c),0,100000)}}}
  save();return}
 _xa0(el)};
/* old quick fields on the deploy tab are replaced by the full form */
forceFields=function(u){return LAND.indexOf(u.type)>=0?'':unitDetails(u)};
var _act6=act;act=function(a,d){switch(a){
 case 'lradd':var u=P.units.filter(function(x){return x.id===d.id})[0];if(u){snap();(u[d.k]=u[d.k]||[]).push({t:'',c:1});save();renderPanel()}return;
 case 'lrdel':var u2=P.units.filter(function(x){return x.id===d.id})[0];if(u2&&u2[d.k]){snap();u2[d.k].splice(+d.i,1);save();renderPanel()}return;
 case 'pickunit':var u3=P.units.filter(function(x){return x.id===d.id})[0];if(u3){select('unit',u3.id);renderAll();flyTo(u3.lon,u3.lat,V.mpp)}return;
 case 'mkreport':showReport();return;
 case 'repdl':repDownload('html');return;
 case 'repcsv':repDownload('csv');return;
 case 'repcopy':var tx=summaryText();if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(tx).then(function(){toast('تم نسخ نص التقرير.')},function(){toast('تعذّر النسخ.')});return;
 case 'repprint':try{window.print()}catch(e){toast('الطباعة غير متاحة هنا. نزّل التقرير ثم اطبعه من المتصفح.')}return;
 default:_act6(a,d)}};
/* ---- tab: elements ---- */
PANES.force=function(){var t=forceTotals(),h='<div class="card"><h3>القوة الإجمالية</h3><div class="stats"><div><b>'+t.n+'</b><span>فرد</span></div><div><b>'+t.v+'</b><span>آلية</span></div><div><b>'+(t.rd===null?'—':t.rd+'%')+'</b><span>متوسط الجاهزية</span></div></div>';
 var wk=Object.keys(t.wp),vk=Object.keys(t.vh);
 if(wk.length)h+='<div class="chips" style="margin-top:8px"><span>الأسلحة:</span>'+wk.map(function(k){return '<span>'+esc(k)+' <b>'+t.wp[k]+'</b></span>'}).join('')+'</div>';
 if(vk.length)h+='<div class="chips" style="margin-top:6px"><span>الآليات:</span>'+vk.map(function(k){return '<span>'+esc(k)+' <b>'+t.vh[k]+'</b></span>'}).join('')+'</div>';
 if(t.low.length)h+='<p class="note">جاهزية منخفضة (أقل من 60%): '+t.low.map(function(u){return esc(u.label)+' '+u.rd+'%'}).join('، ')+'</p>';
 h+='</div>';var u=selUnit();
 if(u&&LAND.indexOf(u.type)<0)h+='<div class="card"><h3>تفاصيل «'+esc(u.label)+'» — '+TYPES[u.type].ar+'</h3>'+unitDetails(u)+'</div>';
 else h+='<div class="card"><p class="note">اختر عنصراً من القائمة أدناه أو اضغط عليه على الخريطة، ثم أدخل أفراده وأسلحته وآلياته وموقعه.</p></div>';
 var us=forceUnits();
 h+='<div class="card"><h3>عناصر الخطة ('+us.length+')</h3>';
 if(!us.length)h+='<p class="note">لا توجد عناصر بعد. أضفها من زر «إضافة» على الخريطة أو اضغط «اقترح توزيعاً».</p>';
 us.forEach(function(x){var n=[];if(x.n)n.push(x.n+' فرد');var vv=vehCount(x);if(vv)n.push(vv+' آلية');var ww=wpCount(x);if(ww)n.push(ww+' سلاح');if(typeof x.rd==='number')n.push('جاهزية '+x.rd+'%');
  h+='<button class="urow'+(x.id===selId?' on':'')+'" data-act="pickunit" data-id="'+x.id+'"><b>'+esc(x.label)+'</b><span>'+TYPES[x.type].ar+(n.length?' — '+n.join('، '):' — بلا بيانات')+'</span></button>'});
 return h+'</div>'};
/* ---- tab: report ---- */
PANES.rep=function(){var h='<div class="card"><h3>التقرير</h3><p class="note">يُجمَّع التقرير تلقائياً من معلومات الخريطة: العناصر وإحداثياتها وقوتها وأسلحتها وآلياتها، وفحص الخطة والتوصيات والمراحل ونتائج المحاكاة والعوائق والدروس المستفادة.</p><div class="row"><button class="btn primary" data-act="mkreport">إنشاء التقرير</button></div></div>';
 h+=panePhases()+paneAar();
 if((P.reports||[]).length)h+='<div class="card"><h3>ملاحظات ميدانية قديمة</h3><ul class="list">'+P.reports.map(function(r){return '<li>'+esc(r.title)+' — '+esc(r.time||'')+'</li>'}).join('')+'</ul></div>';
 return h};
/* ---- report document ---- */
function csvCell(v){v=String(v==null?'':v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function unitRows(){return forceUnits().map(function(u){var ws=(u.wp||[]).filter(function(x){return x.t}).map(function(x){return x.t+' × '+x.c}).join('؛ '),vs=(u.vh||[]).filter(function(x){return x.t}).map(function(x){return x.t+' × '+x.c}).join('؛ ');if(!vs&&u.v)vs=u.v+' آلية';
 return {name:u.label,type:TYPES[u.type].ar,lat:u.lat.toFixed(6),lon:u.lon.toFixed(6),mg:mgrs(u.lat,u.lon,5),n:u.n===undefined?'':u.n,rd:typeof u.rd==='number'?u.rd+'%':'',wp:ws,vh:vs,nt:u.nt||'',range:u.range?u.range+' م':''}})}
function mapSnap(){var s0=[VW,VH,CX,CY];VW=1000;VH=640;CX=500;CY=320;var o='';try{o='<svg class="mapsvg" data-map="'+mapTheme()+'" viewBox="0 0 1000 640" xmlns="http://www.w3.org/2000/svg"><style>'+$('#mapcss').textContent+'</style><rect width="1000" height="640" fill="#f2ecd8"/>'+mapBody(true)+'</svg>'}finally{VW=s0[0];VH=s0[1];CX=s0[2];CY=s0[3]}return o}
function reportHtml(){var us=unitRows(),t=forceTotals(),cs=runChecks(),cov=P.perim.length>=3?coverage():null,rc=recs(),c=centroid()||sc2geo(CX,CY),by=byOf();
 function sec(n,b){return '<section><h2>'+n+'</h2>'+b+'</section>'}
 function tbl(head,rows){return '<table><tr>'+head.map(function(x){return '<th>'+x+'</th>'}).join('')+'</tr>'+rows.map(function(r){return '<tr>'+r.map(function(x){return '<td>'+esc(x)+'</td>'}).join('')+'</tr>'}).join('')+'</table>'}
 var b='<header>'+(CFG.logo?'<img src="'+CFG.logo+'" alt="">':'')+'<div><div class="org">'+esc(CFG.sub||'')+'</div><h1>تقرير خطة عملياتية</h1><div class="pn">'+esc(SITE.name)+'</div></div></header>';
 b+=sec('معلومات الخطة',tbl(['البند','القيمة'],[['اسم الخطة',SITE.name],['أعدّها',(SITE.owner||(by&&by.n)||'—')+(SITE.orgPath?' — '+SITE.orgPath:'')],['تاريخ إنشاء التقرير',fdate(Date.now())],['مركز الخريطة (MGRS)',mgrs(c.lat,c.lon,4)],['الإحداثيات',c.lat.toFixed(5)+', '+c.lon.toFixed(5)],['طول الحدود',P.perim.length>=3?fmtD(perimLenM()):'غير محددة'],['عدد العناصر',String(us.length)]]));
 b+=sec('مخطط الخريطة','<div class="map">'+mapSnap()+'</div><p class="n">مخطط مبسّط للمنطقة والعناصر والمسارات. الصورة الواقعية تُنزَّل من «تنزيل الخريطة مع الخطة».</p>');
 b+=sec('القوة الإجمالية',tbl(['الأفراد','الآليات','الأسلحة','متوسط الجاهزية'],[[t.n,t.v,t.w,t.rd===null?'—':t.rd+'%']])+(Object.keys(t.wp).length?'<p><b>الأسلحة:</b> '+Object.keys(t.wp).map(function(k){return esc(k)+' ('+t.wp[k]+')'}).join('، ')+'</p>':'')+(Object.keys(t.vh).length?'<p><b>الآليات:</b> '+Object.keys(t.vh).map(function(k){return esc(k)+' ('+t.vh[k]+')'}).join('، ')+'</p>':''));
 b+=sec('العناصر ومواقعها',us.length?tbl(['العنصر','النوع','خط العرض','خط الطول','MGRS','الأفراد','الجاهزية','الأسلحة','الآليات','ملاحظات'],us.map(function(r){return [r.name,r.type,r.lat,r.lon,r.mg,r.n,r.rd,r.wp,r.vh,r.nt]})):'<p>لا توجد عناصر.</p>');
 b+=sec('تقييم الخطة','<ul>'+cs.map(function(x){return '<li class="'+x.s+'">'+(x.s==='ok'?'سليم: ':x.s==='warn'?'انتباه: ':'ثغرة: ')+esc(x.t)+'</li>'}).join('')+'</ul>'+(cov?'<p>تغطية الحدود: <b>'+cov.pct+'%</b></p>':'')+(function(){var rr=worstEta(['rr'],unitsOf('ent').concat(unitsOf('ast')));return rr===null?'':'<p>أبطأ وصول للاحتياط: <b>'+fmt(rr)+'</b></p>'})());
 if(rc.length)b+=sec('التوصيات','<ol>'+rc.map(function(r){return '<li><b>'+esc(r.t)+'</b> — '+esc(r.d)+'</li>'}).join('')+'</ol>');
 if((P.phases||[]).length)b+=sec('المراحل الزمنية',tbl(['المرحلة','البداية','النهاية','ملاحظات'],phasesSorted().map(function(p){return [p.name,tm(p.start),tm(p.start+p.dur),p.note||'']})));
 if((P.obst||[]).length)b+=sec('العوائق الطبيعية','<ul>'+P.obst.map(function(o){return '<li>'+esc(o.name||OB[o.k].ar)+' — '+OB[o.k].ar+'</li>'}).join('')+'</ul>');
 var ss=simSummary();if(ss)b+=sec('نتائج المحاكاة','<p style="white-space:pre-line">'+esc(ss)+'</p>');
 var a=P.aar||{};if(a.ok||a.bad||a.fix)b+=sec('الدروس المستفادة',(a.ok?'<p><b>ما نجح:</b><br>'+esc(a.ok).replace(/\n/g,'<br>')+'</p>':'')+(a.bad?'<p><b>ما أخفق أو تأخر:</b><br>'+esc(a.bad).replace(/\n/g,'<br>')+'</p>':'')+(a.fix?'<p><b>التعديل المطلوب:</b><br>'+esc(a.fix).replace(/\n/g,'<br>')+'</p>':''));
 b+='<footer>أُعدّ هذا التقرير آلياً من معلومات الخريطة. وهو للتخطيط والتدريب، والتنفيذ الفعلي بأوامر الجهة المسؤولة.</footer>';return b}
var REPCSS='*{box-sizing:border-box}body{font-family:"IBM Plex Sans Arabic","Noto Naskh Arabic",Tahoma,sans-serif;color:#17242f;margin:0;padding:24px;line-height:1.7;background:#fff}header{display:flex;gap:14px;align-items:center;border-bottom:3px solid #0b5b78;padding-bottom:10px;margin-bottom:12px}header img{height:64px;width:auto}.org{font-size:13px;color:#46606f}h1{margin:0;font-size:24px}.pn{font-size:16px;font-weight:600}h2{font-size:17px;color:#0b5b78;border-bottom:1px solid #cfdde6;padding-bottom:3px;margin:20px 0 8px}table{width:100%;border-collapse:collapse;font-size:13px}th,td{border:1px solid #cfdde6;padding:5px 8px;text-align:start;vertical-align:top}th{background:#eaf3f8}.map{border:1px solid #cfdde6;border-radius:8px;overflow:hidden}.map svg{width:100%;height:auto;display:block}.n{font-size:12px;color:#5a707d}li.warn{color:#8a5a00}li.bad{color:#b42318}li.ok{color:#1a7f4b}footer{margin-top:22px;font-size:12px;color:#5a707d;border-top:1px solid #cfdde6;padding-top:8px}@media print{body{padding:0}section{break-inside:avoid}}';
function reportDoc(){return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>تقرير — '+esc(SITE.name)+'</title><style>'+REPCSS+'</style></head><body>'+reportHtml()+'</body></html>'}
function showReport(){var body=reportHtml();showModal('<div class="repm"><div class="row sp"><h3 style="margin:0">التقرير</h3><button class="btn" data-act="mclose">إغلاق</button></div><div class="row"><button class="btn primary" data-act="repdl">تنزيل التقرير</button><button class="btn" data-act="repcsv">جدول العناصر (CSV)</button><button class="btn" data-act="repcopy">نسخ النص</button><button class="btn" data-act="repprint">طباعة</button></div><div class="repbody"><style>'+REPCSS.replace(/body\{[^}]*\}/,'')+'</style>'+body+'</div></div>');$('#modal').classList.add('wide')}
function repDownload(k){var nm=(SITE.name||'تقرير').replace(/[\\/:*?"<>|]/g,'-');if(k==='csv'){var rs=unitRows(),H=['العنصر','النوع','خط العرض','خط الطول','MGRS','الأفراد','الجاهزية','الأسلحة','الآليات','المدى','ملاحظات'],L=[H.join(',')];rs.forEach(function(r){L.push([r.name,r.type,r.lat,r.lon,r.mg,r.n,r.rd,r.wp,r.vh,r.range,r.nt].map(csvCell).join(','))});saveFile('عناصر-'+nm+'.csv',new Blob(['﻿'+L.join('\r\n')],{type:'text/csv;charset=utf-8'}),'تم حفظ جدول العناصر.')}
 else saveFile('تقرير-'+nm+'.html',new Blob([reportDoc()],{type:'text/html;charset=utf-8'}),'تم حفظ التقرير.')}
var _cm0=closeModal;closeModal=function(){_cm0();var m=$('#modal');if(m)m.classList.remove('wide')};
