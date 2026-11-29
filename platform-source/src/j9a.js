/* ===== v5: الدخول، الخطة الحالية، الحفظ التلقائي، الشريط الجانبي ===== */
var curView='map',SCL=[],gErr='',svT=0,svBusy=false,svDirty=false,svLast='',svState='ok',svTime=0,railT=0;
function fdate(t){var d=new Date(t),p=function(n){return String(n).padStart(2,'0')};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes())}
function isAdmin(){return !!CUR&&CUR.role==='admin'}
function canMake(){return !!CUR&&CUR.role!=='viewer'}
function byOf(){return CUR?{n:CUR.name,o:CUR.orgPath}:null}
function byLine(r){return r.by?(r.by.n+(r.by.o?' — '+r.by.o:'')):''}
function shortOrg(p){var a=String(p||'').split(' › ');return a.slice(-2).join(' › ')}

/* ---------- حالة الخطة الحالية (SITE) ---------- */
SITE={id:'',name:'',plan:newPlan(),custom:[],checks:{},canEdit:false,version:0,view:null};P=SITE.plan;
function applySiteView(){var v=S.views[SITE.id]||SITE.view;if(v&&v.mpp){V.x=v.x;V.y=v.y;V.mpp=v.mpp}else{var c=centroid0();if(c)setView(c.lon,c.lat,6);else setView(44,33.2,1560)}}
function scSnap(){return JSON.stringify({n:SITE.name,p:SITE.plan,c:SITE.custom,k:SITE.checks})}
function scenMeta(plan){var keep=P;P=plan||P;var m={units:0,reports:0,perim:false};try{m.units=P.units.filter(function(u){return LAND.indexOf(u.type)<0}).length;m.reports=P.reports.length;m.perim=P.perim.length>=3;var c=centroid0();if(c)m.c=[+c.lon.toFixed(4),+c.lat.toFixed(4)];if(m.perim)m.cov=coverage().pct;var cs=runChecks();m.ok=cs.filter(function(x){return x.s==='ok'}).length;m.tot=cs.length;m.hi=P.reports.filter(function(r){return r.prio==='high'}).length}catch(e){}P=keep;return m}
function persistPrefs(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
save=function(){if(SITE.id){S.last=SITE.id;S.views[SITE.id]={x:V.x,y:V.y,mpp:V.mpp}}persistPrefs();scheduleSave()};
function scheduleSave(){if(!SITE.id||!SITE.canEdit)return;if(scSnap()===svLast)return;clearTimeout(svT);setSaveState('pend');svT=setTimeout(doSave,900)}
function doSave(){if(!SITE.id||!SITE.canEdit)return;if(svBusy){svDirty=true;return}var s=scSnap();if(s===svLast)return;svBusy=true;setSaveState('busy');
  api('PUT','/scenarios/'+SITE.id,{name:SITE.name,version:SITE.version,meta:scenMeta(),data:{plan:SITE.plan,view:{x:V.x,y:V.y,mpp:V.mpp},custom:SITE.custom,checks:SITE.checks}}).then(function(r){svBusy=false;
    if(r.ok){SITE.version=r.data.version;svLast=s;setSaveState('ok',r.data.updated)}else if(r.status===409){SITE.canEdit=false;setSaveState('conflict')}else setSaveState('err',r.data&&r.data.error);
    if(svDirty){svDirty=false;scheduleSave()}})}
function flush(){clearTimeout(svT);var n=0;return new Promise(function(res){(function w(){if(++n>40){res();return}if(svBusy){setTimeout(w,100);return}if(SITE.id&&SITE.canEdit&&scSnap()!==svLast){doSave();setTimeout(w,100)}else res()})()})}
function paintSave(){var el=$('#svst');if(!el)return;var m={pend:'تعديلات غير محفوظة…',busy:'جارٍ الحفظ…',ok:'تم الحفظ '+(svTime?fdate(svTime).slice(11):''),err:'تعذّر الحفظ',conflict:'عدّل غيرك هذه الخطة',ro:'للعرض فقط'};el.className='svst '+svState;el.textContent=m[svState]||''}
function setSaveState(st,t){var ch=(st!==svState)&&(st==='err'||st==='conflict'||st==='ro'||svState==='conflict'||svState==='ro');svState=st;if(t)svTime=t;if(ch)renderScnBar();else paintSave()}
document.addEventListener('visibilitychange',function(){if(document.hidden)doSave()});
function openScenario(id){return flush().then(function(){return api('GET','/scenarios/'+id)}).then(function(r){if(!r.ok){toast((r.data&&r.data.error)||'تعذّر فتح الخطة.');return false}applyScenario(r.data);return true})}
function applyScenario(o){var d=o.data||{};SITE={id:o.id,name:o.name,plan:Object.assign(newPlan(),d.plan||{}),custom:d.custom||[],checks:d.checks||{},canEdit:!!o.canEdit,version:o.version,owner:o.ownerName,ownerTitle:o.ownerTitle,orgPath:o.orgPath,created:o.created,updated:o.updated,view:d.view||null};
  SITE.plan.reports.forEach(function(r){if(!r.by)r.by={n:o.ownerName,o:o.orgPath}});
  P=SITE.plan;svLast=scSnap();applySiteView();resetUi();redoStack=[];S.last=o.id;persistPrefs();renderAll();setSaveState(SITE.canEdit?'ok':'ro',o.updated)}
function noScenario(){SITE={id:'',name:'لا توجد خطة',plan:newPlan(),custom:[],checks:{},canEdit:false,version:0,view:null};P=SITE.plan;svLast='';setView(44,33.2,1560);resetUi();renderAll();setSaveState('ro')}
function refreshList(){return api('GET','/scenarios').then(function(r){SCL=r.ok?r.data:SCL;renderRail();return SCL})}
function mkScenario(name,plan,view,custom){return api('POST','/scenarios',{name:name,meta:scenMeta(plan),data:{plan:plan,view:view,custom:custom||[],checks:{}}})}
function sampleView(){var p=proj(44.52,33.27);return {x:p.x,y:p.y,mpp:4}}
function createFromSample(name){return mkScenario(name||'خطة تجريبية (مثال تدريبي)',samplePlan(),sampleView()).then(function(r){if(!r.ok){toast((r.data&&r.data.error)||'تعذّر إنشاء الخطة.');return false}return refreshList().then(function(){return openScenario(r.data.id)})})}
function migrateLegacy(){try{var raw=localStorage.getItem('police-ops-v3');if(!raw||!canMake())return Promise.resolve();var o=JSON.parse(raw);if(!o||!Array.isArray(o.sites)||!o.sites.length){localStorage.removeItem('police-ops-v3');return Promise.resolve()}
  var seq=Promise.resolve(),n=0;o.sites.forEach(function(s){var pl=Object.assign(newPlan(),s.plan||{});if(!pl.units.length&&!pl.perim.length&&!pl.reports.length)return;seq=seq.then(function(){return mkScenario(s.name||'خطة قديمة',pl,s.view||sampleView(),o.custom||[]).then(function(r){if(r.ok)n++})})});
  return seq.then(function(){localStorage.removeItem('police-ops-v3');if(n){toast('تم نقل '+n+' من خططك القديمة إلى الخطط العملياتية.');return refreshList()}})}catch(e){return Promise.resolve()}}

/* ---------- الدخول والإعداد ---------- */
function boot(){detectMode().then(function(m){MODE=m;return api('GET','/session')}).then(function(r){applySession(r.data||{})})}
function applySession(d){var c=d.cfg||{};CFG={sub:BRAND.sub,logo:c.logo||BRAND.logo,google:!!c.google};applyOv();renderBrand();if(!d.user){CUR=null;showGate();return}CUR=d.user;enter()}
function gateArt(){var g='',k;for(k=1;k<10;k++)g+='<path d="M'+(k*80)+' 0V560M0 '+(k*56)+'H800"/>';
  return '<svg class="gart" viewBox="0 0 800 560" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><g class="gg">'+g+'</g><g class="gr"><circle cx="400" cy="290" r="70"/><circle cx="400" cy="290" r="140"/><circle cx="400" cy="290" r="215"/></g><path class="gp" d="M250 170L520 130 640 270 560 410 330 440 220 320Z"/><path class="grt" d="M40 470C170 430 240 360 330 330S470 300 560 250 700 160 770 110"/><g class="gu"><circle cx="330" cy="440" r="9"/><circle cx="520" cy="130" r="9"/><circle cx="640" cy="270" r="9"/><circle cx="250" cy="170" r="9"/><circle cx="400" cy="290" r="12"/></g><g class="gt"><circle cx="770" cy="110" r="10"/><circle class="gpl" cx="770" cy="110" r="22"/></g></svg>'}
function showGate(){$('#app').hidden=true;$('#rail').hidden=true;var g=$('#login');g.hidden=false;
  var note=MODE==='local'?'':'<p class="note">عند نسيان كلمة السر يطلب المستخدم من مدير المنصة تغييرها. وإذا قُفل حساب المدير فشغّل على الخادم: <b dir="ltr">node server.js --reset-admin</b></p>';
  var lg=CFG.logo||'';
  var marks=lg?'<div class="gmarks"><img class="glg" src="'+lg+'" alt="شعار الجهة"></div>':'';
  var feats=['اقتراح توزيع ذكي للقوة','محاكاة تحرك الخصم','تضاريس وعرض ثلاثي الأبعاد','تقارير تلقائية من الخريطة'].map(function(t){return '<li>'+t+'</li>'}).join('');
  g.innerHTML='<div class="ghero">'+gateArt()+'<div class="iraq-flag" aria-hidden="true"><span>الله أكبر</span></div><div class="ghtx">'+(CFG.sub?'<p class="gsub">'+esc(CFG.sub)+'</p>':'')+'<h1>منصة عمليات الشرطة</h1><p class="gtag">تخطيط ومحاكاة وتقارير للعمليات الأمنية على خريطة واحدة</p><ul class="gfeat">'+feats+'</ul></div></div>'
   +'<div class="gcard"><div class="gband"><i></i><i></i><i></i></div>'+marks+'<h2>تسجيل الدخول</h2><label class="fld">اسم المستخدم<input id="g-user" dir="ltr" autocapitalize="off" autocomplete="off"></label><label class="fld">كلمة السر<span class="pw"><input id="g-pass" type="password" autocomplete="current-password"><button type="button" class="eye" data-act="eye" aria-label="إظهار كلمة السر" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path class="eo" d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle class="eo" cx="12" cy="12" r="3"/><path class="ec" d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.7C3.8 8.5 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg></button></span></label><p class="err" id="gerr">'+esc(gErr)+'</p><button class="btn primary wide" data-act="dologin">دخول</button><p class="note gfoot">كل إجراء يُسجَّل باسم المستخدم وجهته.</p>'+note+'</div>';
  setTimeout(function(){var f=$('#g-user');if(f)f.focus()},50)}
function gv(id){var e=$('#'+id);return e?e.value:''}
function doGate(){gErr='';api('POST','/login',{username:gv('g-user'),password:gv('g-pass')}).then(function(r){if(!r.ok){gErr=(r.data&&r.data.error)||'تعذّر الدخول';showGate();return}gErr='';applySession(r.data)})}
function enter(){var h=(location.hash||'').replace('#','');$('#login').hidden=true;$('#app').hidden=false;$('#rail').hidden=false;gInit();
  return Promise.all([api('GET','/orgs'),api('GET','/scenarios')]).then(function(rs){ORGS=rs[0].data||[];SCL=rs[1].data||[];return migrateLegacy()}).then(function(){
    var cur=SCL.filter(function(s){return s.id===S.last})[0]||SCL[0];
    if(cur)return openScenario(cur.id);if(canMake())return createFromSample();noScenario()}).then(function(){goView(['map','scenarios','users'].indexOf(h)>=0?h:'map',true)})}
function doLogout(){flush().then(function(){try{history.replaceState(null,'',location.pathname)}catch(e){}return api('POST','/logout')}).then(function(){CUR=null;SITE={id:'',name:'',plan:newPlan(),custom:[],checks:{},canEdit:false,version:0};P=SITE.plan;gErr='';return api('GET','/session')}).then(function(r){applySession(r.data)})}

/* ---------- العلامة والترويسة ---------- */
function applyOv(){try{var o=JSON.parse(localStorage.getItem('pop-brand')||'{}');if(o.logo)CFG.logo=o.logo}catch(e){}}
function renderBrand(){var lw=$('#logoWrap'),ol=$('#orgline');if(lw)lw.innerHTML=CFG.logo?'<div class="logo has"><img src="'+CFG.logo+'" alt="شعار الجهة"></div>':'<div class="logo ph">'+lineIcon('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 9v6M9 12h6"/>')+'</div>';
  if(ol){ol.textContent=BRAND.sub;ol.className='orgline'}
  var gl=$('#login');if(gl&&!gl.hidden&&!CUR){/* الشعار يظهر في بوابة الدخول عند إعادة رسمها */}}
renderHeader=function(){renderBrand()};
function renderWho(){var w=$('#who');if(!w||!CUR)return;w.innerHTML='<span class="av" aria-hidden="true">'+esc(CUR.name.trim().charAt(0))+'</span><div><b>'+esc(CUR.name)+'</b><span class="o">'+esc(ROLE_AR[CUR.role])+' · '+esc(shortOrg(CUR.orgPath))+'</span></div><button class="hbtn" data-act="logout">خروج</button>'}
function renderScnBar(){var el=$('#scnbar');if(!el)return;var h='',own=SITE.id?SITE.owner:'';
  h+='<input class="scname" id="scname" aria-label="اسم الخطة" maxlength="120" value="'+esc(SITE.name)+'"'+(SITE.canEdit?'':' readonly')+'><span class="svst '+svState+'" id="svst"></span>';
  if(canMake())h+='<button class="tbtn primary" data-act="scnew">'+lineIcon('<path d="M12 5v14M5 12h14"/>')+'<span>خطة جديدة</span></button>';
  h+='<button class="tbtn" data-act="go" data-v="scenarios">'+lineIcon('<path d="M4 6h16M4 12h16M4 18h10"/>')+'<span>الخطط العملياتية</span></button>';
  if(SITE.id)h+='<div class="byline">أنشأه: <b>'+esc(SITE.owner||'')+'</b>'+(SITE.ownerTitle?' ('+esc(SITE.ownerTitle)+')':'')+' — '+esc(SITE.orgPath||'')+' · آخر تعديل '+fdate(SITE.updated||Date.now())+'</div>';
  if(SITE.id&&!SITE.canEdit)h+='<div class="robanner"><b>'+(svState==='conflict'?'عدّل غيرك هذه الخطة أثناء عملك.':'عرض فقط.')+'</b> تعديلاتك لن تُحفظ.'+(canMake()?' <button class="btn primary" data-act="sccopycur">انسخها إلى خطة خاصة بي</button>':'')+(svState==='conflict'?' <button class="btn" data-act="screload">أعد التحميل</button>':'')+'</div>';
  if(!SITE.id)h+='<div class="robanner">لا توجد خطة مفتوحة. افتح واحدة من القائمة.</div>';
  el.innerHTML=h;paintSave()}
var _ra=renderAll;renderAll=function(){_ra();renderBrand();renderWho();renderScnBar()};

/* ---------- الشريط الجانبي المخفي ---------- */
function renderRail(){var I={map:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',scenarios:'<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="2"/>',users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><path d="M16 5.5a3 3 0 0 1 0 5.5M18 14.5c2 .7 3 2.6 3 5.5"/>'};
  function it(v,t,n){return '<button class="rl" data-act="go" data-v="'+v+'" aria-current="'+(curView===v?'page':'false')+'">'+lineIcon(I[v])+'<span>'+t+'</span>'+(n!=null?'<em>'+n+'</em>':'')+'</button>'}
  $('#railIn').innerHTML=(CUR?'<div class="railWho"><b>'+esc(CUR.name)+'</b><span>'+esc(ROLE_AR[CUR.role])+'</span></div>':'')+it('map','خريطة العمليات')+it('scenarios','الخطط العملياتية',SCL.length)+(isAdmin()?it('users','المستخدمون والجهات'):'')+'<button class="rl out" data-act="logout">'+lineIcon('<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>')+'<span>تسجيل الخروج</span></button>'}
function railOpen(o){var r=$('#rail');r.classList.toggle('open',o);$('#railH').setAttribute('aria-expanded',o?'true':'false')}
(function(){var r=$('#rail');r.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'){clearTimeout(railT);railOpen(true)}});r.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'){railT=setTimeout(function(){railOpen(false)},350)}});
  $('#railH').addEventListener('click',function(){railOpen(!r.classList.contains('open'))});
  document.addEventListener('click',function(e){if(!e.target.closest('#rail'))railOpen(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')railOpen(false)})})();
function goView(v,quiet){if(v==='users'&&!isAdmin())v='map';flush().then(function(){curView=v;['map','scenarios','users'].forEach(function(k){var el=$(k==='map'?'#vMap':k==='scenarios'?'#vScen':'#vUsers');if(el)el.hidden=(k!==v)});railOpen(false);
  try{if(location.hash!=='#'+v)history.replaceState(null,'','#'+v)}catch(e){}
  if(v==='map'){renderAll();probeTiles();window.scrollTo(0,0)}else if(v==='scenarios'){loadScen()}else loadUsers();renderRail()})}
window.addEventListener('hashchange',function(){var h=(location.hash||'').replace('#','');if(CUR&&['map','scenarios','users'].indexOf(h)>=0&&h!==curView)goView(h)});

/* ---------- نافذة منبثقة ---------- */
function showModal(h){var m=$('#modal');m.innerHTML='<div class="modal" role="dialog" aria-modal="true">'+h+'</div>';m.hidden=false;var f=m.querySelector('input,select');if(f)setTimeout(function(){f.focus()},30)}
function closeModal(){$('#modal').hidden=true;$('#modal').innerHTML=''}
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('#modal').hidden)closeModal();if(e.key==='Enter'&&e.target.closest&&e.target.closest('#login')){e.preventDefault();var b=$('#login [data-act^=do]');if(b)b.click()}});
function newScenModal(){var inc='<option value="">بدون</option>'+SCEN.map(function(s){return '<option value="'+s.id+'">'+esc(s.title)+'</option>'}).join('');
  showModal('<h3>خطة جديدة</h3><label class="fld">اسم الخطة<input id="m-name" maxlength="120" placeholder="مثال: حماية مقر المنطقة الشرقية"></label><div class="radios"><label><input type="radio" name="mfrom" value="blank" checked><div>فارغ<span>يبدأ من الموقع الظاهر الآن على الخريطة. تنتقل للمكان ثم ترسم حدوده وتضيف العناصر.</span></div></label><label><input type="radio" name="mfrom" value="sample"><div>مثال تدريبي جاهز<span>منطقة فيها مداخل ومنشآت وتوزيع مبدئي، للتجربة والتدرّب.</span></div></label>'+(SITE.id?'<label><input type="radio" name="mfrom" value="copy"><div>نسخة من الخطة الحالية<span>تنسخ العناصر والحدود والمسارات والتقارير وتكمل عليها باسمك.</span></div></label>':'')+'</div><label class="fld">فرضية جاهزة للتدرّب عليها (اختياري)<select id="m-inc">'+inc+'</select></label><div class="row"><button class="btn primary" data-act="scnewok">إنشاء وفتح</button><button class="btn" data-act="mclose">إلغاء</button></div>')}
function newScenCreate(){var nm=($('#m-name').value||'').trim()||'خطة جديدة',from=(document.querySelector('input[name=mfrom]:checked')||{}).value||'blank',inc=$('#m-inc').value,plan,view,custom=[];
  if(from==='sample'){plan=samplePlan();view=sampleView()}else if(from==='copy'){plan=JSON.parse(JSON.stringify(SITE.plan));view={x:V.x,y:V.y,mpp:V.mpp};custom=JSON.parse(JSON.stringify(SITE.custom))}else{plan=newPlan();view={x:V.x,y:V.y,mpp:V.mpp}}
  closeModal();flush().then(function(){return mkScenario(nm,plan,view,custom)}).then(function(r){if(!r.ok){toast((r.data&&r.data.error)||'تعذّر الإنشاء.');return}return refreshList().then(function(){return openScenario(r.data.id)}).then(function(){goView('map');if(inc)startScen(inc);toast('تم إنشاء الخطة باسمك.')})})}
function copyCurrent(){var plan=JSON.parse(JSON.stringify(SITE.plan));flush().then(function(){return mkScenario(SITE.name+' (نسخة)',plan,{x:V.x,y:V.y,mpp:V.mpp},JSON.parse(JSON.stringify(SITE.custom)))}).then(function(r){if(!r.ok){toast((r.data&&r.data.error)||'تعذّر النسخ.');return}return refreshList().then(function(){return openScenario(r.data.id)}).then(function(){toast('تم إنشاء نسخة خاصة بك.')})})}

/* ---------- خرائط Google (اختيارية بمفتاح) ---------- */
function gOK(m){return !!(TILES[m]&&TILES[m].u)}
function gInit(){if(MODE==='server'){if(CFG.google){TILES.groad={u:'/api/gtile/road/{z}/{x}/{y}',max:20,at:'© Google'};TILES.gsat={u:'/api/gtile/sat/{z}/{x}/{y}',max:20,at:'© Google'};TILES.ghyb={u:'/api/gtile/hyb/{z}/{x}/{y}',max:20,at:'© Google'}}}
  else if(S.gkey){['road','sat','hyb'].forEach(gLocal)}renderMapBar()}
function gLocal(kind){var o={language:'ar',region:'IQ',mapType:kind==='road'?'roadmap':'satellite'};if(kind==='hyb')o.layerTypes=['layerRoadmap'];
  fetch('https://tile.googleapis.com/v1/createSession?key='+encodeURIComponent(S.gkey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)}).then(function(r){return r.json()}).then(function(j){if(!j.session)throw 0;TILES['g'+kind]={u:'https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session='+j.session+'&key='+encodeURIComponent(S.gkey),max:20,at:'© Google'};renderMapBar()}).catch(function(){if(kind==='road')toast('تعذّر الاتصال بـ Google. تأكد من المفتاح وتفعيل Map Tiles API وأن الاتصال بالإنترنت مفتوح.')})}
