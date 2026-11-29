/* ===== v5: API layer — نفس الواجهة على الخادم الحقيقي وعلى الوضع المحلي التجريبي ===== */
var MODE='local',CUR=null,BRAND={logo:'',sub:'وزارة الداخلية - دائرة عمليات الوزارة'},/*BRAND_MARK*/CFG={sub:BRAND.sub,logo:BRAND.logo,google:false},ORGS=[],ROLE_AR={admin:'مدير المنصة',commander:'مشرف',officer:'مُدخل بيانات',viewer:'اطلاع فقط'};
function api(m,p,b){
  if(MODE==='server')return fetch('/api'+p,{method:m,credentials:'same-origin',headers:{'Content-Type':'application/json','X-Requested-With':'pop'},body:b?JSON.stringify(b):undefined}).then(function(r){return r.json().catch(function(){return {}}).then(function(d){return {status:r.status,ok:r.ok,data:d}})},function(){return {status:0,ok:false,data:{error:'تعذّر الاتصال بالخادم'}}});
  return localCall(m,p,b||{}).then(function(r){r.ok=r.status>=200&&r.status<300;return r})}

/* ---------- الوضع المحلي: قاعدة بيانات داخل المتصفح (للتجربة فقط) ---------- */
var LK='pop-local-db',LS='pop-local-sess';
function ldb(){try{var o=JSON.parse(localStorage.getItem(LK)||'null');if(o&&o.users)return o}catch(e){}return {users:[],orgs:[],sc:[],audit:[],meta:{}}}
function lput(d){try{localStorage.setItem(LK,JSON.stringify(d));return true}catch(e){return false}}
function lid(){return Math.random().toString(16).slice(2,14).padEnd(12,'0')}
function hx(buf){return Array.prototype.map.call(new Uint8Array(buf),function(x){return ('0'+x.toString(16)).slice(-2)}).join('')}
function unhx(h){var a=new Uint8Array(h.length/2);for(var i=0;i<a.length;i++)a[i]=parseInt(h.substr(i*2,2),16);return a}
function pbk(pw,salt){if(!(window.crypto&&crypto.subtle)){var h=5381;for(var i=0;i<pw.length;i++)h=((h<<5)+h+pw.charCodeAt(i)+salt.length)|0;return Promise.resolve(String(h))}
  return crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']).then(function(k){return crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:salt,iterations:120000},k,256)}).then(hx)}
function lhash(pw){var s=crypto.getRandomValues(new Uint8Array(16));return pbk(pw,s).then(function(h){return hx(s)+':'+h})}
function lcheck(pw,st){var p=String(st).split(':');if(p.length<2)return Promise.resolve(false);return pbk(pw,unhx(p[0])).then(function(h){return h===p[1]})}
function oPath(id,orgs){var m={};orgs.forEach(function(o){m[o.id]=o});var out=[],c=m[id],n=0;while(c&&n++<20){out.unshift(c.name);c=m[c.parent]}return out.join(' › ')}
function oIn(root,id,orgs){var m={};orgs.forEach(function(o){m[o.id]=o});var c=m[id],n=0;while(c&&n++<20){if(c.id===root)return true;c=m[c.parent]}return false}
function uPub(u,orgs){return {id:u.id,username:u.username,name:u.name,title:u.title||'',org:u.org,orgPath:oPath(u.org,orgs),role:u.role,active:!!u.active}}
function lView(u,s,orgs){return u.role==='admin'||s.owner===u.id||((u.role==='commander'||u.role==='viewer')&&oIn(u.org,s.org,orgs))}
function lEdit(u,s,orgs){return u.role!=='viewer'&&(u.role==='admin'||s.owner===u.id||(u.role==='commander'&&oIn(u.org,s.org,orgs)))}
function lMeta(s,u,orgs){return {id:s.id,name:s.name,owner:s.owner,ownerName:s.ownerName,ownerTitle:s.ownerTitle||'',org:s.org,orgPath:oPath(s.org,orgs),created:s.created,updated:s.updated,updatedBy:s.updatedBy||'',version:s.version,meta:s.meta||{},canEdit:lEdit(u,s,orgs)}}
function lAud(d,u,act,info){d.audit.unshift({t:Date.now(),uname:u?u.name:'',act:act,info:String(info||'').slice(0,300)});if(d.audit.length>300)d.audit.length=300}
function Rs(c,d){return {status:c,data:d}}
function Er(c,m){return Rs(c,{error:m})}
function jc(o){return JSON.parse(JSON.stringify(o))}
function lInfo(d,u){return {setup:!d.users.length,user:u?uPub(u,d.orgs):null,cfg:{sub:d.meta.sub||'',logo:d.meta.logo||'',google:!!(S&&S.gkey)}}}
function lSess(d){try{var s=JSON.parse(localStorage.getItem(LS)||'null');if(!s||s.exp<Date.now())return null;var u=d.users.filter(function(x){return x.id===s.uid&&x.active})[0];return u&&String(u.tv)===String(s.tv)?u:null}catch(e){return null}}
function lStart(u){localStorage.setItem(LS,JSON.stringify({uid:u.id,tv:u.tv,exp:Date.now()+12*3600e3}))}
var seeding=null,DEF_PW='Admin@1234';
function lseed(){if(ldb().users.length)return Promise.resolve();if(seeding)return seeding;seeding=lhash(DEF_PW).then(function(h){var d2=ldb();if(d2.users.length)return;var o={id:lid(),parent:'',name:BRAND.sub||'الجهة الرئيسية',kind:'root'};d2.orgs.push(o);d2.users.push({id:lid(),username:'admin',name:'مدير المنصة',title:'',org:o.id,role:'admin',pass:h,active:1,tv:1,created:Date.now()});d2.meta.sub=BRAND.sub||'';lput(d2)});return seeding}
function localCall(m,p,b){if(p==='/local-reset'){return lhash(DEF_PW).then(function(h){var d=ldb(),u=d.users.filter(function(x){return x.username==='admin'})[0];if(!u)return Er(404,'لا يوجد حساب admin');u.pass=h;u.active=1;u.role='admin';u.tv++;lput(d);localStorage.removeItem(LS);return Rs(200,{ok:1})})}return lseed().then(function(){return localCall2(m,p,b)})}
function localCall2(m,p,b){
  var d=ldb(),u=lSess(d),mm,orgs=d.orgs;
  function done(r){return Promise.resolve(r)}
  function pers(r){return lput(d)?r:Er(507,'مساحة التخزين في المتصفح ممتلئة. احذف خطط قديمة أو انقل المنصة إلى الخادم.')}
  if(p==='/session'&&m==='GET')return done(Rs(200,lInfo(d,u)));
  if(p==='/setup'&&m==='POST'){if(d.users.length)return done(Er(403,'المنصة مُعدّة مسبقاً'));var un=String(b.username||'').trim().toLowerCase(),pw=String(b.password||''),nm=String(b.name||'').trim();
    if(!/^[a-z0-9._-]{3,40}$/.test(un))return done(Er(400,'اسم المستخدم: حروف إنجليزية وأرقام فقط (3 أحرف على الأقل)'));if(pw.length<8)return done(Er(400,'كلمة السر أقل من 8 أحرف'));if(!nm)return done(Er(400,'اكتب الاسم'));
    return lhash(pw).then(function(h){var o={id:lid(),parent:'',name:String(b.sub||'').trim()||'الجهة الرئيسية',kind:'root'},nu={id:lid(),username:un,name:nm,title:String(b.title||'').slice(0,60),org:o.id,role:'admin',pass:h,active:1,tv:1,created:Date.now()};d.orgs.push(o);d.users.push(nu);d.meta.sub=String(b.sub||'').trim();lAud(d,nu,'setup','إعداد أول مرة');lStart(nu);return pers(Rs(200,lInfo(d,nu)))})}
  if(p==='/login'&&m==='POST'){var un2=String(b.username||'').trim().toLowerCase(),r=d.users.filter(function(x){return x.username===un2})[0];
    if(!r||!r.active)return done(Er(401,'اسم المستخدم أو كلمة السر غير صحيحة'));
    return lcheck(String(b.password||''),r.pass).then(function(ok){if(!ok)return Er(401,'اسم المستخدم أو كلمة السر غير صحيحة');lAud(d,r,'login','');lStart(r);return pers(Rs(200,lInfo(d,r)))})}
  if(p==='/logout'&&m==='POST'){localStorage.removeItem(LS);return done(Rs(200,{ok:1}))}
  if(!u)return done(Er(401,'سجّل الدخول أولاً'));
  if(p==='/password'&&m==='POST'){if(String(b.new||'').length<8)return done(Er(400,'كلمة السر الجديدة أقل من 8 أحرف'));
    return lcheck(String(b.old||''),u.pass).then(function(ok){if(!ok)return Er(400,'كلمة السر الحالية غير صحيحة');return lhash(String(b.new)).then(function(h){u.pass=h;u.tv++;lStart(u);lAud(d,u,'password','');return pers(Rs(200,{ok:1}))})})}
  if(p==='/cfg'&&m==='PUT'){if(u.role!=='admin')return done(Er(403,'للمدير فقط'));if(b.sub!=null)d.meta.sub=String(b.sub).trim().slice(0,120);if(b.logo!=null){var l=String(b.logo);if(l.length>400000)return done(Er(400,'الشعار كبير'));if(l&&!/^data:image\/(png|jpeg|webp|svg\+xml);base64,/.test(l))return done(Er(400,'صيغة الشعار غير مدعومة'));d.meta.logo=l}lAud(d,u,'cfg','إعدادات المنصة');return done(pers(Rs(200,lInfo(d,u).cfg)))}
  if(p==='/orgs'&&m==='GET')return done(Rs(200,orgs.map(function(o){return Object.assign({},o,{path:oPath(o.id,orgs)})})));
  if(p==='/orgs'&&m==='POST'){if(u.role!=='admin')return done(Er(403,'للمدير فقط'));var on=String(b.name||'').trim().slice(0,100);if(!on)return done(Er(400,'اكتب اسم الجهة'));if(!orgs.some(function(o){return o.id===b.parent}))return done(Er(400,'الجهة الأم غير موجودة'));var no={id:lid(),parent:b.parent,name:on,kind:String(b.kind||'').slice(0,30)};d.orgs.push(no);lAud(d,u,'org-add',on);return done(pers(Rs(200,{id:no.id})))}
  if((mm=/^\/orgs\/(\w+)$/.exec(p))){if(u.role!=='admin')return done(Er(403,'للمدير فقط'));var o2=orgs.filter(function(o){return o.id===mm[1]})[0];if(!o2)return done(Er(404,'غير موجودة'));
    if(m==='PATCH'){o2.name=String(b.name||'').trim().slice(0,100)||o2.name;if(b.kind!=null)o2.kind=String(b.kind).slice(0,30);lAud(d,u,'org-edit',o2.name);return done(pers(Rs(200,{ok:1})))}
    if(m==='DELETE'){if(!o2.parent)return done(Er(400,'لا يمكن حذف الجهة الرئيسية'));if(orgs.some(function(o){return o.parent===o2.id})||d.users.some(function(x){return x.org===o2.id})||d.sc.some(function(x){return x.org===o2.id}))return done(Er(400,'الجهة فيها جهات فرعية أو مستخدمون أو خطط'));d.orgs=orgs.filter(function(o){return o.id!==o2.id});lAud(d,u,'org-del',o2.name);return done(pers(Rs(200,{ok:1})))}}
  if(p==='/users'&&m==='GET')return done(Rs(200,d.users.filter(function(x){return u.role==='admin'||x.id===u.id||(u.role==='commander'&&oIn(u.org,x.org,orgs))}).map(function(x){return uPub(x,orgs)})));
  if(p==='/users'&&m==='POST'){if(u.role!=='admin')return done(Er(403,'للمدير فقط'));var un3=String(b.username||'').trim().toLowerCase(),nm3=String(b.name||'').trim().slice(0,80),pw3=String(b.password||'');
    if(!/^[a-z0-9._-]{3,40}$/.test(un3))return done(Er(400,'اسم المستخدم: حروف إنجليزية وأرقام فقط'));if(!nm3)return done(Er(400,'اكتب الاسم'));if(pw3.length<8)return done(Er(400,'كلمة السر أقل من 8 أحرف'));if(['commander','officer'].indexOf(b.role)<0)return done(Er(400,'اختر مشرف أو مُدخل بيانات. مدير المنصة واحد فقط.'));if(!orgs.some(function(o){return o.id===b.org}))return done(Er(400,'اختر الجهة'));if(d.users.some(function(x){return x.username===un3}))return done(Er(400,'اسم المستخدم مستعمل'));
    return lhash(pw3).then(function(h){var nu={id:lid(),username:un3,name:nm3,title:String(b.title||'').slice(0,60),org:b.org,role:b.role,pass:h,active:1,tv:1,created:Date.now()};d.users.push(nu);lAud(d,u,'user-add',un3);return pers(Rs(200,{id:nu.id}))})}
  if((mm=/^\/users\/(\w+)$/.exec(p))){if(u.role!=='admin')return done(Er(403,'للمدير فقط'));var t=d.users.filter(function(x){return x.id===mm[1]})[0];if(!t)return done(Er(404,'غير موجود'));
    if(m==='PATCH'){var role=t.role==='admin'?'admin':(b.role!=null?b.role:t.role),act=b.active!=null?(b.active?1:0):t.active;if(role!==t.role&&['commander','officer'].indexOf(role)<0)return done(Er(400,'اختر مشرف أو مُدخل بيانات. مدير المنصة واحد فقط.'));if(t.id===u.id&&(role!=='admin'||!act))return done(Er(400,'لا تغيّر صلاحية حسابك أو تعطّله'));var org=b.org!=null?b.org:t.org;if(!orgs.some(function(o){return o.id===org}))return done(Er(400,'الجهة غير موجودة'));
      function apply(pass){if(act!==t.active)t.tv++;t.name=String(b.name||'').trim().slice(0,80)||t.name;if(b.title!=null)t.title=String(b.title).slice(0,60);t.org=org;t.role=role;t.active=act;if(pass){t.pass=pass;t.tv++}if(t.id===u.id)lStart(t);lAud(d,u,'user-edit',t.username);return pers(Rs(200,{ok:1}))}
      if(b.password){if(String(b.password).length<8)return done(Er(400,'كلمة السر أقل من 8 أحرف'));return lhash(String(b.password)).then(apply)}return done(apply(null))}
    if(m==='DELETE'){if(t.id===u.id)return done(Er(400,'لا تحذف حسابك'));d.users=d.users.filter(function(x){return x.id!==t.id});lAud(d,u,'user-del',t.username);return done(pers(Rs(200,{ok:1})))}}
  if(p==='/audit'&&m==='GET'){if(u.role!=='admin')return done(Er(403,'للمدير فقط'));return done(Rs(200,d.audit.slice(0,200)))}
  if(p==='/scenarios'&&m==='GET')return done(Rs(200,d.sc.filter(function(s){return lView(u,s,orgs)}).sort(function(a,b){return b.updated-a.updated}).map(function(s){return lMeta(s,u,orgs)})));
  if(p==='/scenarios'&&m==='POST'){if(u.role==='viewer')return done(Er(403,'حسابك للعرض فقط'));var now=Date.now(),s={id:lid(),name:String(b.name||'').trim().slice(0,120)||'خطة بدون اسم',owner:u.id,ownerName:u.name,ownerTitle:u.title||'',org:u.org,created:now,updated:now,updatedBy:u.name,version:1,meta:b.meta||{},data:b.data||{}};d.sc.push(s);lAud(d,u,'sc-add',s.name);return done(pers(Rs(200,{id:s.id,version:1})))}
  if((mm=/^\/scenarios\/(\w+)$/.exec(p))){var sc=d.sc.filter(function(x){return x.id===mm[1]})[0];if(!sc||!lView(u,sc,orgs))return done(Er(404,'الخطة غير موجود'));
    if(m==='GET')return done(Rs(200,Object.assign(lMeta(sc,u,orgs),{data:jc(sc.data)})));
    if(!lEdit(u,sc,orgs))return done(Er(403,'لا تملك صلاحية تعديل هذه الخطة'));
    if(m==='PUT'){if(b.version!==sc.version)return done(Rs(409,{error:'عدّل غيرك هذه الخطة',version:sc.version}));sc.name=String(b.name||'').trim().slice(0,120)||sc.name;sc.updated=Date.now();sc.updatedBy=u.name;sc.version++;sc.meta=b.meta||{};sc.data=b.data||{};return done(pers(Rs(200,{version:sc.version,updated:sc.updated})))}
    if(m==='DELETE'){d.sc=d.sc.filter(function(x){return x.id!==sc.id});lAud(d,u,'sc-del',sc.name);return done(pers(Rs(200,{ok:1})))}}
  return done(Er(404,'غير موجود'))}

/* اكتشاف الوضع: إن وُجد خادم يردّ على /api/session نستعمله، وإلا الوضع المحلي */
function detectMode(){return new Promise(function(res){
  if(!/^https?:$/.test(location.protocol)){res('local');return}
  var done=false,t=setTimeout(function(){fin('local')},2500);function fin(m){if(done)return;done=true;clearTimeout(t);res(m)}
  try{fetch('/api/session',{credentials:'same-origin',headers:{'X-Requested-With':'pop'}}).then(function(r){var ct=r.headers.get('content-type')||'';if(!/json/.test(ct))return fin('local');return r.json().then(function(j){fin(j&&typeof j.setup==='boolean'?'server':'local')})}).catch(function(){fin('local')})}catch(e){fin('local')}})}
