/* ===== v6: tabs infra, force/readiness, phases, lessons ===== */
var PANES={},PANE_AFTER={};
function ic(p){return '<path d="'+p+'"/>'}
renderTabs=function(){var T=[['deploy','التوزيع','<path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>'],['check','الفحص','<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>'],['recs','التوصيات','<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'],['scen','فرضيات جاهزة','<path d="M6 21V4M6 5h11l-2 4 2 4H6"/>'],
 ['sim','المحاكاة','<circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z"/>'],['terr','التضاريس','<path d="M3 20l6-10 4 6 3-4 5 8z"/>'],['force','العناصر','<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 11a3 3 0 1 0 0-6M17 14c2.5.5 4 2.5 4 6"/>'],['rep','التقارير','<path d="M7 3h8l4 4v14H7zM14 3v5h5M10 13h6M10 17h6"/>']],h='';
 T.forEach(function(x){h+='<button role="tab" data-act="tab" data-v="'+x[0]+'" aria-selected="'+(tab===x[0])+'">'+lineIcon(x[2])+'<span>'+x[1]+'</span></button>'});$('#tabs').innerHTML=h};
var _rp0=renderPanel;
renderPanel=function(){if(!PANES[tab]){_rp0();return}renderTabs();var pn=$('#pane'),sy=pn.scrollTop;pn.innerHTML=PANES[tab]();pn.scrollTop=sy;var rb=document.querySelector('[data-act=redo]');if(rb)rb.disabled=!redoStack.length;if(PANE_AFTER[tab])PANE_AFTER[tab]()};
/* readiness slows response */
var _eta0=etaSec;etaSec=function(u,p){var e=_eta0(u,p);if(e===null)return null;return e*(u.rd?100/clamp(u.rd,20,100):1)};
/* undo includes new data */
stateJSON=function(){return JSON.stringify({u:P.units,r:P.routes,p:P.perim,rep:P.reports,i:P.incident,l:P.layers||[],ob:P.obst||[]})};
undo=function(){var s=undoStack.pop();if(!s)return;redoStack.push(stateJSON());var o=JSON.parse(s);P.units=o.u;P.routes=o.r;P.perim=o.p;P.reports=o.rep||[];P.incident=o.i;P.layers=o.l||[];P.obst=o.ob||[];selId=null;selRep=null;save();renderAll()};
redo=function(){var s=redoStack.pop();if(!s)return;undoStack.push(stateJSON());var o=JSON.parse(s);P.units=o.u;P.routes=o.r;P.perim=o.p;P.reports=o.rep||[];P.incident=o.i;P.layers=o.l||[];P.obst=o.ob||[];selId=null;selRep=null;save();renderAll()};

/* ---- force data ---- */
function forceUnits(){return P.units.filter(function(u){return LAND.indexOf(u.type)<0})}
function forceTotals(plan){var keep=P;if(plan)P=plan;var o={n:0,v:0,rdS:0,rdN:0,blank:0,low:[],rows:{}};
 forceUnits().forEach(function(u){var r=o.rows[u.type]||(o.rows[u.type]={c:0,n:0,v:0,rd:0,rn:0});r.c++;if(u.n>0){o.n+=u.n;r.n+=u.n}if(u.v>0){o.v+=u.v;r.v+=u.v}
  if(u.rd>=0&&u.rd!==undefined&&u.rd!==''&&u.rd!==null){o.rdS+=u.rd;o.rdN++;r.rd+=u.rd;r.rn++;if(u.rd<60)o.low.push(u)}
  if(u.n===undefined&&u.v===undefined&&u.rd===undefined)o.blank++});
 o.rd=o.rdN?Math.round(o.rdS/o.rdN):null;o.cnt=forceUnits().length;P=keep;return o}
function forceFields(u){if(LAND.indexOf(u.type)>=0)return '';var f=function(k,l,mx){return '<label class="fld">'+l+'<input type="number" inputmode="numeric" min="0" max="'+mx+'" data-f="'+k+'" value="'+(u[k]===undefined?'':u[k])+'" placeholder="—"></label>'};
 return '<div class="grid3">'+f('n','أفراد',100000)+f('v','آليات',100000)+f('rd','جاهزية %',100)+'</div>'}
var _pd0=paneDeploy;paneDeploy=function(){var h=_pd0(),u=selUnit();if(u){var i=h.indexOf('<p class="note" dir="ltr"');if(i>0)h=h.slice(0,i)+forceFields(u)+h.slice(i)}return h};
var _af0=applyField;applyField=function(el){var d=el.dataset||{};
 if(d.f==='n'||d.f==='v'||d.f==='rd'){var u=selUnit(),v=parseFloat(el.value);if(u){if(isNaN(v))delete u[d.f];else u[d.f]=clamp(Math.round(v),0,d.f==='rd'?100:100000)}save();return true}
 if(d.xf){xfApply(el);return true}
 return _af0(el)};
function xfApply(el){var p=el.dataset.xf.split('|'),k=p[0],id=p[1],f=p[2],val=el.value,t;
 if(k==='ph'){var ph=(P.phases||[]).filter(function(x){return x.id===id})[0];if(ph){ph[f]=(f==='name'||f==='note')?val:(parseFloat(val)||0)}}
 else if(k==='aar'){P.aar=P.aar||{};P.aar[f]=val}
 else if(k==='thr'){var r=P.routes.filter(function(x){return x.id===id})[0];if(r){if(f==='sp')r.sp=parseFloat(val)||6;if(f==='t0')r.t0=Math.max(0,parseFloat(val)||0);if(f==='name')r.name=val}}
 else if(k==='cfg'){P.simCfg=P.simCfg||{};P.simCfg[f]=parseFloat(val)||0}
 else if(k==='ob'){var o=(P.obst||[]).filter(function(x){return x.id===id})[0];if(o&&f==='name')o.name=val}
 save()}
document.addEventListener('change',function(e){var t=e.target;if(t.dataset&&t.dataset.xf&&t.tagName==='SELECT'){xfApply(t);renderPanel();renderBoard()}});

/* ---- phases ---- */
var PH_DEF=[['ما قبل التنفيذ (التحضير والانتشار)',-60,60],['التنفيذ (المهمة الرئيسية)',0,120],['الانسحاب والتسليم',120,60]];
function phasesSorted(){return (P.phases||[]).slice().sort(function(a,b){return a.start-b.start})}
function tm(m){var s=m<0?'-':'+',a=Math.abs(m),h=Math.floor(a/60),r=Math.round(a%60);return 'H'+s+(h?h+'س ':'')+(r||!h?r+'د':'')}
function panePhases(){var h='<div class="blk"><h3>المراحل الزمنية</h3><p class="note">الوقت بالدقائق نسبة إلى ساعة الصفر (H). السالب قبلها.</p>';
 var L=phasesSorted();if(!L.length)h+='<p class="note">ما فيه مراحل بعد.</p>';
 L.forEach(function(p){h+='<div class="card"><label class="fld">اسم المرحلة<input data-xf="ph|'+p.id+'|name" value="'+esc(p.name)+'"></label><div class="grid3"><label class="fld">البداية (د)<input type="number" data-xf="ph|'+p.id+'|start" value="'+p.start+'"></label><label class="fld">المدة (د)<input type="number" min="0" data-xf="ph|'+p.id+'|dur" value="'+p.dur+'"></label><div class="note" style="align-self:end">'+tm(p.start)+' ← '+tm(p.start+p.dur)+'</div></div><label class="fld">ملاحظات / المسؤول<input data-xf="ph|'+p.id+'|note" value="'+esc(p.note||'')+'"></label><div class="row"><button class="btn danger" data-act="phdel" data-id="'+p.id+'">حذف</button></div></div>'});
 h+='<div class="row"><button class="btn primary" data-act="phadd">إضافة مرحلة</button>'+(L.length?'':'<button class="btn" data-act="phdef">مراحل جاهزة</button>')+'</div></div>';return h}
function paneAar(){var a=P.aar||{};var f=function(k,l,ph){return '<label class="fld">'+l+'<textarea rows="3" data-xf="aar|x|'+k+'" placeholder="'+ph+'">'+esc(a[k]||'')+'</textarea></label>'};
 return '<div class="blk"><h3>الدروس المستفادة</h3><p class="note">سجّلها بعد كل تمرين أو محاكاة، وتُحفظ مع الخطة وتظهر بالملخص.</p>'+f('ok','ما نجح','مثال: وصل الاحتياط خلال 3 دقائق')+f('bad','ما فشل أو تأخر','مثال: المحور الشمالي بلا كشف')+f('fix','التعديل المطلوب بالخطة','مثال: إضافة مراقبة عند المدخل الشمالي')+'<div class="row"><button class="btn" data-act="aarsim">إضافة نتيجة المحاكاة</button></div></div>'}
PANES.force=function(){var t=forceTotals(),h='<div class="card"><h3>إجمالي القوة</h3><div class="stats"><div><b>'+t.n+'</b><span>فرد</span></div><div><b>'+t.v+'</b><span>آلية</span></div><div><b>'+(t.rd===null?'—':t.rd+'%')+'</b><span>متوسط الجاهزية</span></div></div>';
 if(t.blank)h+='<p class="note">'+t.blank+' من '+t.cnt+' عنصر بلا بيانات قوة. اضغط على العنصر بالخريطة من تبويب «التوزيع» وأدخل الأفراد والآليات والجاهزية.</p>';
 h+='<p class="note">الجاهزية الأقل من 100% تبطّئ وصول العنصر بالمحاكاة وبفحص الأزمنة.</p></div>';
 var ks=Object.keys(t.rows);if(ks.length){h+='<div class="card"><table class="tbl"><tr><th>النوع</th><th>العدد</th><th>أفراد</th><th>آليات</th><th>جاهزية</th></tr>'+ks.map(function(k){var r=t.rows[k];return '<tr><td>'+TYPES[k].ar+'</td><td>'+r.c+'</td><td>'+r.n+'</td><td>'+r.v+'</td><td>'+(r.rn?Math.round(r.rd/r.rn)+'%':'—')+'</td></tr>'}).join('')+'</table></div>'}
 if(t.low.length)h+='<div class="card"><h3>جاهزية منخفضة (أقل من 60%)</h3><ul class="list">'+t.low.map(function(u){return '<li>'+esc(u.label)+' — '+u.rd+'%</li>'}).join('')+'</ul></div>';
 return h+panePhases()+paneAar()};
var _act2=act;
act=function(a,d){switch(a){
 case 'phadd':snap();(P.phases=P.phases||[]).push({id:uid(),name:'مرحلة جديدة',start:(phasesSorted().slice(-1)[0]||{start:-60,dur:0}).start+(phasesSorted().slice(-1)[0]||{dur:60}).dur,dur:30,note:''});save();renderPanel();return;
 case 'phdef':snap();P.phases=PH_DEF.map(function(x){return {id:uid(),name:x[0],start:x[1],dur:x[2],note:''}});save();renderPanel();return;
 case 'phdel':P.phases=(P.phases||[]).filter(function(x){return x.id!==d.id});save();renderPanel();return;
 default:_act2(a,d)}};
var _st1=summaryText;summaryText=function(){var L=[_st1()],t=forceTotals();
 if(t.cnt){L.push('');L.push('القوة: '+t.n+' فرد، '+t.v+' آلية'+(t.rd===null?'':'، متوسط الجاهزية '+t.rd+'%'))}
 if((P.phases||[]).length){L.push('');L.push('المراحل:');phasesSorted().forEach(function(p,i){L.push((i+1)+'. '+p.name+' — '+tm(p.start)+' إلى '+tm(p.start+p.dur)+(p.note?' — '+p.note:''))})}
 var a=P.aar||{};if(a.ok||a.bad||a.fix){L.push('');L.push('الدروس المستفادة:');if(a.ok)L.push('نجح: '+a.ok);if(a.bad)L.push('فشل/تأخر: '+a.bad);if(a.fix)L.push('التعديل المطلوب: '+a.fix)}
 if(typeof simSummary==='function'){var s=simSummary();if(s)L.push('',s)}
 return L.join('\n')};
