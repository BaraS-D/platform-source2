/* ===== v6: smart deployment suggestion (reads the map: roads, facilities, terrain) ===== */
var suggest0=suggest,SMART={busy:false};
var ROADW={motorway:6,trunk:6,primary:5,secondary:4,tertiary:3,unclassified:2,residential:2,service:1};
function segX(a,b,c,d){var r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],den=r[0]*s[1]-r[1]*s[0];if(Math.abs(den)<1e-9)return null;var t=((c[0]-a[0])*s[1]-(c[1]-a[1])*s[0])/den,u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/den;if(t<0||t>1||u<0||u>1)return null;return [a[0]+r[0]*t,a[1]+r[1]*t]}
function perimBox(pad){var a=P.perim.map(function(p){return p[0]}),b=P.perim.map(function(p){return p[1]}),mn={lon:Math.min.apply(null,a),lat:Math.min.apply(null,b)},mx={lon:Math.max.apply(null,a),lat:Math.max.apply(null,b)},lo=offGeo(mn,-pad,-pad),hi=offGeo(mx,pad,pad);return {s:lo.lat,w:lo.lon,n:hi.lat,e:hi.lon}}
function osmFetch(bb){var q='[out:json][timeout:20];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential)$"]('+[bb.s,bb.w,bb.n,bb.e].map(function(x){return x.toFixed(5)}).join(',')+');node["amenity"~"^(hospital|clinic|police|school|place_of_worship|fuel|townhall)$"]('+[bb.s,bb.w,bb.n,bb.e].map(function(x){return x.toFixed(5)}).join(',')+');nwr["power"~"^(plant|substation)$"]('+[bb.s,bb.w,bb.n,bb.e].map(function(x){return x.toFixed(5)}).join(',')+'););out geom tags 700;';
 var ctl=window.AbortController?new AbortController():null,to=setTimeout(function(){if(ctl)ctl.abort()},16000);
 var url=MODE==='server'?'/api/osm':'https://overpass-api.de/api/interpreter',init={method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)};if(MODE==='server'){init.headers['X-Requested-With']='pop';init.credentials='same-origin'}if(ctl)init.signal=ctl.signal;
 return fetch(url,init).then(function(r){clearTimeout(to);if(!r.ok)throw new Error('http');return r.json()}).then(function(j){return j.elements||[]}).catch(function(){clearTimeout(to);return null})}
function inPerim(g){return inPoly(g,P.perim)}
function geoEntrances(c,sz){var Q=P.perim,E=[],k=K();for(var i=0;i<Q.length;i++){var a=pt(Q[i]),b=pt(Q[(i+1)%Q.length]);E.push({m:{lon:(a.lon+b.lon)/2,lat:(a.lat+b.lat)/2},len:dm(a,b)})}
 E.sort(function(x,y){return y.len-x.len});var out=[];E.forEach(function(e){if(out.length>=Math.min(4,Math.max(2,Q.length-1)))return;if(obF(e.m)<=.35)return;if(out.some(function(o){return dm(o,e.m)<sz*.25}))return;out.push({lon:e.m.lon,lat:e.m.lat,name:'',rank:0})});return out}
function roadEntrances(els,c,sz){var cand=[],Q=P.perim,cc=c;
 els.forEach(function(el){if(el.type!=='way'||!el.tags||!el.tags.highway||!el.geometry)return;var w=ROADW[el.tags.highway]||1,g=el.geometry;
  for(var i=1;i<g.length;i++){var a=[g[i-1].lon,g[i-1].lat],b=[g[i].lon,g[i].lat];for(var j=0;j<Q.length;j++){var x=segX(a,b,Q[j],Q[(j+1)%Q.length]);if(x)cand.push({lon:x[0],lat:x[1],rank:w,name:el.tags.name||el.tags['name:ar']||''})}}});
 cand.sort(function(a,b){return b.rank-a.rank});var out=[];cand.forEach(function(x){if(out.length>=6)return;if(out.some(function(o){return dm(o,x)<Math.max(90,sz*.12)}))return;out.push(x)});return out}
function osmAssets(els){var S={hospital:5,clinic:3,townhall:4,school:3,fuel:3,place_of_worship:2,police:0},pw=4,out=[];
 els.forEach(function(el){var t=el.tags||{},p=null;if(el.type==='node')p={lon:el.lon,lat:el.lat};else if(el.geometry&&el.geometry.length){var a=0,b=0;el.geometry.forEach(function(g){a+=g.lon;b+=g.lat});p={lon:a/el.geometry.length,lat:b/el.geometry.length}}if(!p)return;
  var kind=t.amenity||(t.power?'power':null);if(!kind)return;var sc=kind==='power'?pw:S[kind];if(!sc)return;out.push({lon:p.lon,lat:p.lat,kind:kind,score:sc,name:t.name||t['name:ar']||''})});return out}
var KIND_AR={hospital:'مستشفى',clinic:'مركز صحي',townhall:'دائرة حكومية',school:'مدرسة',fuel:'محطة وقود',place_of_worship:'دار عبادة',power:'منشأة كهرباء'};
function smartMsg(a){SMART.msg=a;rationale=a;renderPanel()}
suggest=function(){if(SMART.busy)return;
 if(P.perim.length<3){tab='deploy';rationale=['ارسم حدود المنطقة بأداة «الحدود»، ثم اختر الفرضية من تبويب «فرضيات جاهزة» إن أردت، وبعدها اضغط «اقترح توزيعاً». سيحلل النظام الخريطة ويقترح التوزيع.'];renderPanel();toast('ارسم حدود المنطقة أولاً.');return}
 SMART.busy=true;tab='deploy';rationale=['جارٍ تحليل الخريطة: الطرق التي تعبر الحدود، والمنشآت المهمة، وتضاريس المنطقة…'];renderPanel();
 var sz=perimSize(),bb=perimBox(sz*.1),c=centroid(),sc=scenOpen&&getScen(scenOpen),kind=sc?sc.kind:'entrance',s0=stateJSON(),k=K();
 var dz=demZoom(sz/70,c.lat),b2=boundsOf(c,sz*.7);
 Promise.all([osmFetch(bb),loadArea(b2[0],b2[1],dz).then(function(r){return r.ok?r.z:null}).catch(function(){return null})]).then(function(rs){
  var els=rs[0],dz2=rs[1],notes=[],src=els?'بيانات الطرق والمنشآت من OpenStreetMap':'التحليل الهندسي للحدود (تعذّر الوصول لبيانات الطرق، يلزم إنترنت)';
  var hadE=unitsOf('ent').length,hadA=unitsOf('ast').length,hadH=unitsOf('hos').length;
  /* entrances */
  if(!hadE){var ents=els?roadEntrances(els,c,sz):[];var fromRoads=ents.length;if(!ents.length)ents=geoEntrances(c,sz);
   ents.forEach(function(e,i){P.units.push({id:uid(),type:'ent',lon:+e.lon.toFixed(6),lat:+e.lat.toFixed(6),label:e.name?('مدخل: '+e.name):('مدخل '+(i+1))})});
   notes.push(fromRoads?('تم التعرف على '+ents.length+' مدخل من الطرق التي تعبر حدود المنطقة، ورُتّبت بحسب أهمية الطريق.'):('لم تُحدَّد طرق عابرة للحدود، فاقترحتُ '+ents.length+' مداخل على أطول أضلاع الحدود وبعيداً عن العوائق الطبيعية.'))}
  else notes.push('اعتمدتُ المداخل التي حددتها أنت ('+hadE+').');
  /* assets + facilities */
  var fac=els?osmAssets(els).filter(function(a){return inPerim(a)}):[];
  if(!hadA){var as=fac.filter(function(a){return a.kind!=='police'&&a.kind!=='hospital'&&a.kind!=='clinic'}).sort(function(a,b){return b.score-a.score}),pick=[];as.forEach(function(a){if(pick.length<4&&!pick.some(function(o){return dm(o,a)<Math.max(100,sz*.1)}))pick.push(a)});
   if(!pick.length)pick.push({lon:c.lon,lat:c.lat,kind:'',name:''});
   pick.forEach(function(a,i){P.units.push({id:uid(),type:'ast',lon:+a.lon.toFixed(6),lat:+a.lat.toFixed(6),label:a.name?a.name:(KIND_AR[a.kind]?KIND_AR[a.kind]+' '+(i+1):'المنشأة الرئيسية')})});
   notes.push(pick[0].kind?('حددتُ '+pick.length+' منشأة مهمة داخل المنطقة: '+pick.map(function(a){return KIND_AR[a.kind]}).join('، ')+'.'):'لم أجد منشآت مسجلة داخل الحدود، فوضعتُ «المنشأة الرئيسية» في مركز المنطقة. انقلها إلى موقعها الفعلي.')}
  else notes.push('اعتمدتُ المنشآت المحمية التي حددتها أنت ('+hadA+').');
  if(!hadH){var hs=(els?osmAssets(els).filter(function(a){return a.kind==='hospital'||a.kind==='clinic'}):[]).sort(function(a,b){return dm(a,c)-dm(b,c)}).slice(0,1).filter(function(h){return dm(h,c)<sz*1.6});
   hs.forEach(function(h){P.units.push({id:uid(),type:'hos',lon:+h.lon.toFixed(6),lat:+h.lat.toFixed(6),label:h.name||'أقرب مستشفى'});notes.push('أقرب منشأة صحية: «'+(h.name||KIND_AR[h.kind])+'» على بعد '+fmtD(dm(h,c))+'، وجعلتها وجهة الإخلاء الطبي.')})}
  if(!unitsOf('shl').length&&(kind==='asset'||/missile|shell|strike/.test(scenOpen||''))){var shs=fac.filter(function(a){return a.kind==='school'||a.kind==='place_of_worship'}).slice(0,2);shs.forEach(function(a){P.units.push({id:uid(),type:'shl',lon:+a.lon.toFixed(6),lat:+a.lat.toFixed(6),label:'ملجأ: '+(a.name||KIND_AR[a.kind])})});if(shs.length)notes.push('اعتبرتُ '+shs.length+' مبنى عاماً قريباً مأوى محتملاً للسكان. تأكد من صلاحيته.')}
  /* base layered build */
  suggest0();undoStack.pop();undoStack.push(s0);
  /* scenario tuning */
  var cnt=function(t){return unitsOf(t).length},cc=centroid(),add=function(type,e,n,label){var q=offGeo(cc,e,n);if(obF(q)<=.35){q=offGeo(cc,e*.5,n*.5)}var u={id:uid(),type:type,lon:+q.lon.toFixed(6),lat:+q.lat.toFixed(6),label:label};if(TYPES[type].range)u.range=TYPES[type].range;P.units.push(u);return u};
  if(kind==='perimeter'||kind==='border'){var extra=2,pp=perimPoints(Math.max(10,perimLenM()/120));for(var i=0;i<extra&&pp.length;i++){var p=pp[Math.floor((i+.5)*pp.length/extra)],q2=towardG(p,cc,sz*.02),r2=relM(q2,cc);add('pt',r2.e,r2.n,'دورية '+(cnt('pt')+1))}notes.push('لأن الفرضية على محيط المنطقة أضفتُ دوريتين إضافيتين على الحدود.')}
  if(kind==='asset'){unitsOf('ast').forEach(function(a,i){var r=relM(a,cc),L=Math.hypot(r.e,r.n)||1,ux=r.e/L,uy=r.n/L;add('cp',r.e+ux*sz*.05,r.n+uy*sz*.05,'تفتيش المنشأة '+(i+1))});notes.push('لأن الفرضية على منشأة حيوية أضفتُ تفتيشاً متقدماً عند كل منشأة محمية.')}
  if(kind==='entrance'){unitsOf('ent').slice(0,3).forEach(function(e,i){var r=relM(e,cc),L=Math.hypot(r.e,r.n)||1;add('cp',r.e+r.e/L*sz*.07,r.n+r.n/L*sz*.07,'تفتيش متقدم '+(i+1))});notes.push('لأن الفرضية على المداخل أضفتُ تفتيشاً متقدماً خارج كل مدخل لإبطاء المهاجم وكشفه مبكراً.')}
  if(sc&&sc.respond)Object.keys(sc.respond).forEach(function(t){if(!TYPES[t]||LAND.indexOf(t)>=0)return;var need=sc.respond[t],have=cnt(t),ang=Math.PI*.7;while(have<need){add(t,Math.cos(ang*(have+1))*sz*.12,Math.sin(ang*(have+1))*sz*.12,TYPES[t].ar+' '+(have+1));have++}});
  /* terrain: move observers to higher ground with line of sight to the nearest entrance */
  if(dz2){var moved=0;P.units.forEach(function(u){if(u.type!=='op'&&u.type!=='cam')return;var e0=elevAt(u.lon,u.lat,dz2);if(e0===null)return;var best=u,be=e0,ents2=unitsOf('ent');
    for(var a=0;a<16;a++){var th=a/16*Math.PI*2,rad=sz*.045,q=offGeo(u,Math.cos(th)*rad,Math.sin(th)*rad);if(!inPerim(q)&&dm(q,cc)>sz*.9)continue;if(obF(q)<=.35)continue;var eq=elevAt(q.lon,q.lat,dz2);if(eq!==null&&eq>be+3){be=eq;best=q}}
    if(best!==u){u.lon=+best.lon.toFixed(6);u.lat=+best.lat.toFixed(6);moved++}});
   notes.push(moved?('حسب تضاريس المنطقة نقلتُ '+moved+' من المراقبة والكاميرات إلى أعلى نقطة قريبة لتوسيع مجال الرؤية.'):'لم أجد مرتفعات قريبة تستدعي نقل المراقبة، فبقيت في مواقعها.')}
  else notes.push('بيانات الارتفاع غير متاحة الآن، فلم تُراعَ التضاريس.');
  if((P.obst||[]).length)notes.push('وُضعت العناصر بعيداً عن العوائق الطبيعية المرسومة قدر الإمكان.');
  rationale=['مصدر التحليل: '+src+'.'].concat(notes).concat(rationale);
  SMART.busy=false;selId=null;save();renderAll();toast('تم اقتراح التوزيع. راجعه وعدّل عليه.')}).catch(function(){SMART.busy=false;rationale=['تعذّر إكمال التحليل. حاول مرة أخرى.'];renderPanel()})};
