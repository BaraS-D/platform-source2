/* ===== v5: الخطط العملياتية، المستخدمون والجهات، تقارير ===== */
var scf={q:'',org:'',by:'',sort:'new'},scPick={},scRp={},scDel='',USL=[],AUD=[],uedit=null,oedit='',oDel='',uDel='',ufErr='',pwMsg='',cfgMsg='',KINDS=['وكالة','قيادة','مديرية','قسم','شعبة','مركز / مخفر'];
function loadScen(){api('GET','/scenarios').then(function(r){SCL=r.ok?r.data:[];renderRail();renderScen()})}
function renderScen(){var el=$('#vScen');if(!el)return;
  var orgs={},bys={};SCL.forEach(function(s){orgs[s.orgPath]=1;bys[s.owner]=s.ownerName});
  var h='<div class="vhead"><h2>الخطط العملياتية</h2><p class="note">كل الخطط التي تقع ضمن صلاحيتك، ومن أنشأها وجهته. افتح الخطة أو راجع تقاريره قبل فتحه، أو اسحب تقاريره إلى خطتك أو نزّلها.</p><div class="vtools">'
   +'<label class="fl">بحث<input id="f-q" placeholder="اسم الخطة أو المنشئ أو الجهة" value="'+esc(scf.q)+'"></label>'
   +(CUR.role==='officer'?'':'<label class="fl">الجهة<select id="f-org"><option value="">كل الجهات</option>'+Object.keys(orgs).sort().map(function(k){return '<option'+(scf.org===k?' selected':'')+'>'+esc(k)+'</option>'}).join('')+'</select></label>'
   +'<label class="fl">المنشئ<select id="f-by"><option value="">الكل</option>'+Object.keys(bys).map(function(k){return '<option value="'+k+'"'+(scf.by===k?' selected':'')+'>'+esc(bys[k])+'</option>'}).join('')+'</select></label>')
   +'<label class="fl">الترتيب<select id="f-sort">'+[['new','الأحدث تعديلاً'],['old','الأقدم'],['name','الاسم'],['org','الجهة']].map(function(x){return '<option value="'+x[0]+'"'+(scf.sort===x[0]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></label></div>'
   +'<div class="vtools">'+(canMake()?'<button class="tbtn primary" data-act="scnew">'+lineIcon('<path d="M12 5v14M5 12h14"/>')+'<span>خطة جديدة</span></button><label class="tbtn"><span>فتح ملف خطة</span><input type="file" accept=".json,application/json" id="planfile" hidden></label>':'')+'<button class="tbtn" data-act="scpickall">تحديد كل الظاهر</button><button class="tbtn" data-act="scsel-csv">'+lineIcon('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>')+'<span>تنزيل تقارير المحدد (CSV)</span></button></div></div><div class="sgrid" id="sgrid"></div>';
  el.innerHTML=h;renderScenGrid()}
function scVisible(){var q=scf.q.trim().toLowerCase(),l=SCL.filter(function(s){return(!scf.org||s.orgPath===scf.org)&&(!scf.by||s.owner===scf.by)&&(!q||(s.name+' '+s.ownerName+' '+s.orgPath).toLowerCase().indexOf(q)>=0)});
  l.sort(function(a,b){return scf.sort==='old'?a.updated-b.updated:scf.sort==='name'?a.name.localeCompare(b.name,'ar'):scf.sort==='org'?a.orgPath.localeCompare(b.orgPath,'ar'):b.updated-a.updated});return l}
function renderScenGrid(){var g=$('#sgrid');if(!g)return;var l=scVisible();
  if(!l.length){g.innerHTML='<div class="empty">'+(SCL.length?'ما فيه خطة يطابق البحث.':'ما فيه خطط بعد.'+(canMake()?' اضغط «خطة جديدة» لتبدأ.':''))+'</div>';return}
  g.innerHTML=l.map(function(s){var m=s.meta||{},can=s.canEdit,cur=s.id===SITE.id;
    return '<article class="sc'+(cur?' cur':'')+'"><div class="top"><label><input type="checkbox" data-pick="'+s.id+'"'+(scPick[s.id]?' checked':'')+' aria-label="تحديد"></label><h3>'+esc(s.name)+(cur?' <span class="tag">مفتوحة الآن</span>':'')+'</h3></div>'
     +'<div class="by"><b>أنشأه:</b> '+esc(s.ownerName)+(s.ownerTitle?' <span class="note">('+esc(s.ownerTitle)+')</span>':'')+'<span class="org">'+esc(s.orgPath)+'</span></div>'
     +'<div class="chips"><span><b>'+(m.units||0)+'</b> وحدة</span><span><b>'+(m.reports||0)+'</b> تقرير'+(m.hi?' · <b style="color:var(--bad)">'+m.hi+'</b> عاجل':'')+'</span>'+(m.perim?'<span>تغطية <b>'+(m.cov==null?'—':m.cov+'%')+'</b></span>':'')+(m.tot?'<span>فحص <b>'+m.ok+'/'+m.tot+'</b></span>':'')+'</div>'
     +'<div class="dates">أُنشئ: '+fdate(s.created)+'<br>آخر تعديل: '+fdate(s.updated)+' بواسطة '+esc(s.updatedBy||s.ownerName)+'</div>'
     +'<div class="acts"><button class="btn primary" data-act="scopen" data-id="'+s.id+'">'+(can?'فتح وتعديل':'فتح للعرض')+'</button><button class="btn" data-act="scrp" data-id="'+s.id+'">'+(scRp[s.id]?'إخفاء التقارير':'التقارير')+'</button>'+(canMake()?'<button class="btn" data-act="scdup" data-id="'+s.id+'">نسخ</button>':'')+(can?(scDel===s.id?'<button class="btn danger" data-act="scdel2" data-id="'+s.id+'">تأكيد الحذف</button>':'<button class="btn danger" data-act="scdel1" data-id="'+s.id+'">حذف</button>'):'')+'</div>'
     +(scRp[s.id]?'<div class="rp" id="rp-'+s.id+'">'+(scRp[s.id]==='load'?'<span class="note">جارٍ التحميل…</span>':rpHtml(scRp[s.id],s))+'</div>':'')+'</article>'}).join('')}
function rpHtml(sc,meta){var rs=((sc.data||{}).plan||{}).reports||[];if(!rs.length)return '<span class="note">لا توجد تقارير في هذه الخطة.</span>';
  var h=rs.map(function(r,i){return '<div class="it"><span class="pill '+r.prio+'">'+PRIO[r.prio]+'</span><div><b>'+(i+1)+'. '+esc(r.title)+'</b><small>'+esc(RKIND[r.kind]||'')+' · '+esc(r.time)+' · <span dir="ltr">'+mgrs(r.lat,r.lon,4)+'</span></small><small>كتبه: '+esc(byLine(Object.assign({by:{n:meta.ownerName,o:meta.orgPath}},r)))+'</small>'+(r.text?'<small>'+esc(r.text.slice(0,160))+(r.text.length>160?'…':'')+'</small>':'')+'</div></div>'}).join('');
  return h+'<div class="acts"><button class="btn" data-act="rpcsv" data-id="'+meta.id+'">تنزيل (CSV)</button>'+(SITE.canEdit&&SITE.id!==meta.id?'<button class="btn primary" data-act="rppull" data-id="'+meta.id+'">سحب التقارير إلى خطتي الحالية</button>':'')+'</div>'}
function repRows(sc){var rs=((sc.data||{}).plan||{}).reports||[];return rs.map(function(r,i){return [sc.name,sc.ownerName,sc.orgPath,i+1,r.title,RKIND[r.kind]||r.kind,PRIO[r.prio]||r.prio,r.time,mgrs(r.lat,r.lon,5),r.lat,r.lon,(r.by&&r.by.n)||sc.ownerName,(r.by&&r.by.o)||sc.orgPath,r.text||'']})}
function csvOf(rows){var H=['الخطة','منشئ الخطة','جهة الخطة','#','عنوان التقرير','النوع','الأهمية','الوقت','MGRS','خط العرض','خط الطول','كاتب التقرير','جهة كاتب التقرير','التفاصيل'];return '﻿'+[H].concat(rows).map(function(r){return r.map(function(c){c=String(c==null?'':c);return /[",\n\r]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(',')}).join('\r\n')}
function dlCsv(ids){if(!ids.length){toast('حدّد خطة واحدة على الأقل.');return}
  Promise.all(ids.map(function(id){return api('GET','/scenarios/'+id)})).then(function(rs){var rows=[];rs.forEach(function(r){if(r.ok)rows=rows.concat(repRows(r.data))});if(!rows.length){toast('لا توجد تقارير في المحدد.');return}saveFile('تقارير-'+fdate(Date.now()).slice(0,10)+'.csv',new Blob([csvOf(rows)],{type:'text/csv;charset=utf-8'}),'تم تنزيل '+rows.length+' تقرير.')})}
function pullReports(id){api('GET','/scenarios/'+id).then(function(r){if(!r.ok){toast('تعذّر التحميل.');return}var rs=((r.data.data||{}).plan||{}).reports||[];if(!rs.length){toast('لا توجد تقارير.');return}snap();
  rs.forEach(function(x){var c=JSON.parse(JSON.stringify(x));c.id=uid();c.by=x.by||{n:r.data.ownerName,o:r.data.orgPath};c.src=r.data.name;SITE.plan.reports.push(c)});save();toast('تم سحب '+rs.length+' تقرير إلى «'+SITE.name+'» مع بقاء اسم كاتب كل تقرير.')})}

/* ---------- المستخدمون والجهات ---------- */
function loadUsers(){var ps=[api('GET','/users'),api('GET','/orgs')];Promise.all(ps).then(function(rs){USL=rs[0].ok?rs[0].data:[];ORGS=rs[1].ok?rs[1].data:ORGS;AUD=rs[2]&&rs[2].ok?rs[2].data:[];renderUsers()})}
function orgOpts(sel){function walk(pid,d){return ORGS.filter(function(o){return (o.parent||'')===pid}).map(function(o){return '<option value="'+o.id+'"'+(o.id===sel?' selected':'')+'>'+'  '.repeat(d)+(d?'↳ ':'')+esc(o.name)+'</option>'+walk(o.id,d+1)}).join('')}return walk('',0)}
function orgTree(){function walk(pid,d){return ORGS.filter(function(o){return (o.parent||'')===pid}).map(function(o){var n=USL.filter(function(u){return u.org===o.id}).length,ed=oedit===o.id;
  return '<div class="onode" style="margin-inline-start:'+(d*18)+'px">'+(ed?'<input id="o-ren" value="'+esc(o.name)+'" maxlength="100" style="flex:1;min-width:120px;padding:5px 8px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink)"><button class="btn mini-btn primary" data-act="orensave" data-id="'+o.id+'">حفظ</button><button class="btn mini-btn" data-act="orenx">إلغاء</button>':'<span class="n">'+esc(o.name)+'</span>'+(o.kind&&o.kind!=='root'?'<span class="k">'+esc(o.kind)+'</span>':'')+'<span class="k">'+n+' مستخدم</span><span class="sp"></span>'+(isAdmin()?'<button class="btn mini-btn" data-act="oren" data-id="'+o.id+'">تسمية</button>'+(o.parent?(oDel===o.id?'<button class="btn mini-btn danger" data-act="odel2" data-id="'+o.id+'">تأكيد الحذف</button>':'<button class="btn mini-btn danger" data-act="odel1" data-id="'+o.id+'">حذف</button>'):''):''))+'</div>'+walk(o.id,d+1)}).join('')}
  return '<div class="otree">'+(walk('',0)||'<span class="note">لا توجد جهات.</span>')+'</div>'}
function renderUsers(){var el=$('#vUsers');if(!el)return;
  var h='<div class="vhead"><h2>المستخدمون والجهات</h2><p class="note">الحسابات والجهات. كل خطة وتقرير يُسجَّل باسم صاحب الحساب وجهته.</p><div class="vtools"><button class="tbtn primary" data-act="uaddm">'+lineIcon('<path d="M12 5v14M5 12h14"/>')+'<span>إضافة مستخدم</span></button><button class="tbtn" data-act="oaddm">'+lineIcon('<path d="M12 5v14M5 12h14"/>')+'<span>إضافة جهة</span></button></div></div><div class="ugrid">';
  h+='<div class="box wide"><h3>الحسابات ('+USL.length+')</h3><div class="tblw"><table class="tbl"><thead><tr><th>الاسم</th><th>المستخدم</th><th>المنصب</th><th>الجهة</th><th>الصلاحية</th><th></th></tr></thead><tbody>'+USL.map(function(u){return '<tr><td><b>'+esc(u.name)+'</b></td><td dir="ltr" style="text-align:start">'+esc(u.username)+'</td><td>'+esc(u.title||'—')+'</td><td>'+esc(u.orgPath)+'</td><td><span class="role'+(u.active?'':' off')+'">'+(u.active?ROLE_AR[u.role]:'معطّل')+'</span></td><td><div class="acts"><button class="btn mini-btn" data-act="uedit" data-id="'+u.id+'">تعديل</button>'+(u.id!==CUR.id?'<button class="btn mini-btn" data-act="utog" data-id="'+u.id+'">'+(u.active?'تعطيل':'تفعيل')+'</button>'+(uDel===u.id?'<button class="btn mini-btn danger" data-act="udel2" data-id="'+u.id+'">تأكيد الحذف</button>':'<button class="btn mini-btn danger" data-act="udel1" data-id="'+u.id+'">حذف</button>'):'')+'</div></td></tr>'}).join('')+'</tbody></table></div></div>';
  h+='<div class="box wide"><h3>هيكل الجهات</h3>'+orgTree()+'</div></div>';
  el.innerHTML=h}
function userModal(e){var adm=e&&e.role==='admin';
  showModal('<h3>'+(e?'تعديل حساب «'+esc(e.username)+'»':'إضافة مستخدم')+'</h3><div class="frm"><label class="fld">الاسم الكامل<input id="u-name" maxlength="80" value="'+esc(e?e.name:'')+'"></label><label class="fld">اسم المستخدم (إنجليزي)<input id="u-user" dir="ltr" autocapitalize="off" maxlength="40" value="'+esc(e?e.username:'')+'"'+(e?' disabled':'')+'></label><label class="fld">المنصب / الرتبة<input id="u-title" maxlength="60" value="'+esc(e?e.title:'')+'"></label><label class="fld">الجهة<select id="u-org">'+orgOpts(e?e.org:'')+'</select></label>'
   +(adm?'<div class="fld">الصلاحية<span class="role">مدير المنصة</span></div>':'<label class="fld">الصلاحية<select id="u-role"><option value="officer"'+(e&&e.role==='officer'?' selected':'')+'>مُدخل بيانات</option><option value="commander"'+(e&&e.role==='commander'?' selected':'')+'>مشرف</option></select></label>')
   +'<label class="fld">'+(e?'كلمة سر جديدة (اتركها فارغة للإبقاء)':'كلمة السر (8 أحرف أو أكثر)')+'<input id="u-pass" type="password" autocomplete="new-password"></label></div>'
   +(adm?'':'<p class="note"><b>مُدخل بيانات:</b> ينشئ خططه ويعدّلها ولا يرى غيرها.<br><b>مشرف:</b> يشوف ويراجع ويعدّل كل خطط جهته وما تحتها.</p>')
   +'<p class="err" id="mErr"></p><div class="row"><button class="btn primary" data-act="usave">حفظ</button><button class="btn" data-act="mclose">إلغاء</button></div>')}
function orgModal(){showModal('<h3>إضافة جهة</h3><div class="frm"><label class="fld">اسم الجهة<input id="o-name" maxlength="100"></label><label class="fld">تتبع<select id="o-par">'+orgOpts('')+'</select></label><label class="fld">النوع<select id="o-kind">'+KINDS.map(function(k){return '<option>'+k+'</option>'}).join('')+'</select></label></div><p class="err" id="mErr"></p><div class="row"><button class="btn primary" data-act="oadd">إضافة</button><button class="btn" data-act="mclose">إلغاء</button></div>')}
function mErr(r){var m=$('#mErr');if(m)m.textContent=(r.data&&r.data.error)||'تعذّر التنفيذ'}
function apiDo(m,p,b,okMsg,after){return api(m,p,b).then(function(r){if(r.ok){if(okMsg)toast(okMsg);if(after)after(r)}else{ufErr=(r.data&&r.data.error)||'تعذّر التنفيذ';toast(ufErr);renderUsers()}return r})}

/* ---------- الأوامر ---------- */
var _act0=act;
act=function(a,d){switch(a){
 case 'go':goView(d.v);return;
 case 'logout':doLogout();return;
 case 'dologin':doGate();return;
 case 'localreset':api('POST','/local-reset').then(function(r){gErr=r.ok?'تمت استعادة الحساب: admin / Admin@1234':'تعذّرت الاستعادة';showGate()});return;
 case 'scnew':newScenModal();return;
 case 'scnewok':newScenCreate();return;
 case 'mclose':closeModal();return;
 case 'sccopycur':copyCurrent();return;
 case 'screload':if(SITE.id)openScenario(SITE.id);return;
 case 'scopen':openScenario(d.id).then(function(ok){if(ok)goView('map')});return;
 case 'scrp':if(scRp[d.id]){delete scRp[d.id];renderScenGrid()}else{scRp[d.id]='load';renderScenGrid();api('GET','/scenarios/'+d.id).then(function(r){scRp[d.id]=r.ok?r.data:null;if(!r.ok)delete scRp[d.id];renderScenGrid()})}return;
 case 'rpcsv':dlCsv([d.id]);return;
 case 'rppull':pullReports(d.id);return;
 case 'scsel-csv':dlCsv(Object.keys(scPick).filter(function(k){return scPick[k]}));return;
 case 'scpickall':scVisible().forEach(function(s){scPick[s.id]=true});renderScenGrid();return;
 case 'scdup':api('GET','/scenarios/'+d.id).then(function(r){if(!r.ok){toast('تعذّر النسخ.');return}var o=r.data;return mkScenario(o.name+' (نسخة)',Object.assign(newPlan(),o.data.plan),o.data.view,o.data.custom).then(function(r2){if(r2.ok){toast('تم النسخ باسمك. تقدر تفتحه وتعدّل عليه.');loadScen()}else toast((r2.data&&r2.data.error)||'تعذّر النسخ.')})});return;
 case 'scdel1':scDel=d.id;renderScenGrid();return;
 case 'scdel2':scDel='';api('DELETE','/scenarios/'+d.id).then(function(r){if(!r.ok){toast((r.data&&r.data.error)||'تعذّر الحذف.');return}delete scPick[d.id];delete scRp[d.id];var wasCur=d.id===SITE.id;return refreshList().then(function(){if(wasCur){SITE.id='';var nx=SCL[0];if(nx)return openScenario(nx.id);if(canMake())return createFromSample();noScenario()}}).then(function(){renderScen();toast('تم حذف الخطة.')})});return;
 case 'oaddm':orgModal();return;
 case 'oadd':api('POST','/orgs',{name:gv('o-name'),parent:gv('o-par'),kind:gv('o-kind')}).then(function(r){if(!r.ok){mErr(r);return}closeModal();toast('تمت إضافة الجهة.');loadUsers()});return;
 case 'oren':oedit=d.id;renderUsers();return;
 case 'orenx':oedit='';renderUsers();return;
 case 'orensave':apiDo('PATCH','/orgs/'+d.id,{name:gv('o-ren')},'تم.',function(){oedit='';loadUsers()});return;
 case 'odel1':oDel=d.id;renderUsers();return;
 case 'odel2':oDel='';apiDo('DELETE','/orgs/'+d.id,null,'تم حذف الجهة.',loadUsers);return;
 case 'uaddm':uedit=null;userModal(null);return;
 case 'uedit':uedit=USL.filter(function(u){return u.id===d.id})[0]||null;if(uedit)userModal(uedit);return;
 case 'usave':var ub={name:gv('u-name'),title:gv('u-title'),org:gv('u-org')},rl=$('#u-role'),pw=gv('u-pass');if(rl)ub.role=rl.value;
  if(uedit){if(pw)ub.password=pw;api('PATCH','/users/'+uedit.id,ub).then(function(r){if(!r.ok){mErr(r);return}closeModal();toast('تم حفظ التعديل.');uedit=null;loadUsers()})}
  else{ub.username=gv('u-user');ub.password=pw;api('POST','/users',ub).then(function(r){if(!r.ok){mErr(r);return}closeModal();toast('تمت إضافة المستخدم.');loadUsers()})}return;
 case 'utog':var tu=USL.filter(function(u){return u.id===d.id})[0];if(tu)apiDo('PATCH','/users/'+tu.id,{active:!tu.active},'تم.',loadUsers);return;
 case 'udel1':uDel=d.id;renderUsers();return;
 case 'udel2':uDel='';apiDo('DELETE','/users/'+d.id,null,'تم حذف الحساب.',loadUsers);return;
 }
 _act0(a,d)};

document.addEventListener('input',function(e){var t=e.target;
 if(t.id==='f-q'){scf.q=t.value;renderScenGrid()}
 else if(t.id==='scname'){if(SITE.canEdit){SITE.name=t.value;renderStrip();save()}}});
document.addEventListener('change',function(e){var t=e.target;
 if(t.id==='f-org'){scf.org=t.value;renderScenGrid()}else if(t.id==='f-by'){scf.by=t.value;renderScenGrid()}else if(t.id==='f-sort'){scf.sort=t.value;renderScenGrid()}
 else if(t.dataset&&t.dataset.pick){scPick[t.dataset.pick]=t.checked}
 else if(t.id==='cfglogo'&&t.files&&t.files[0]){readImage(t.files[0],256,'png',function(u){api('PUT','/cfg',{logo:u}).then(function(r){if(r.ok){CFG.logo=u;renderBrand();renderUsers()}else toast((r.data&&r.data.error)||'تعذّر رفع الشعار.')})})}});
