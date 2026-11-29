/* ===== v3: types, state, analysis ===== */
TYPES.bp={ar:'مخفر حدودي',short:'مخفر',speed:0,desc:'نقطة حدودية متقدمة'};
TYPES.shl={ar:'ملجأ',short:'ملجأ',speed:0,desc:'مكان احتماء للمدنيين'};
TYPES.hos={ar:'مستشفى',short:'مستشفى',speed:0,desc:'استقبال وعلاج الإصابات'};
TYPES.sir={ar:'صافرة إنذار',short:'صافرة',speed:0,desc:'تنبيه السكان بالخطر'};
GROUPS[1][1].push('hos');GROUPS[3][1].push('bp','shl','sir');
LAND=['ent','ast','rally','bp','shl','hos','sir'];
RESP_TYPES.push('bp','shl','hos','sir');
KIND_AR.border='على الحدود الدولية';
var _g0=glyph;
glyph=function(t){
  switch(t){
    case 'bp':return '<path d="M-11 14V-14" class="whs" style="stroke:var(--bp)" stroke-width="3"/><path d="M-10 -13H11L6 -6L11 1H-10Z" class="f-bp"/>';
    case 'shl':return '<path d="M-13 3L0 -13L13 3V13H-13Z" class="f-shl"/><rect x="-4" y="3" width="8" height="10" class="wh"/>';
    case 'hos':return '<rect x="-13" y="-13" width="26" height="26" rx="5" class="f-hos"/><path d="M-5 -7V7M5 -7V7M-5 0H5" class="whs" stroke-width="3" stroke-linecap="round"/>';
    case 'sir':return '<circle r="13" class="f-sir"/><path d="M-6 4A6 6 0 0 1 6 4M-9 7H9M0 -9V-5M-8 -6L-5 -3M8 -6L5 -3" class="whs" stroke-width="2.2" stroke-linecap="round"/>';
    case 'rep':return '<path d="M-10 -14H4L11 -7V14H-10Z" class="f-rep"/><path d="M-5 -3H6M-5 2H6M-5 7H2" class="whs" stroke-width="2.2" stroke-linecap="round"/>';
  }
  return _g0(t);
};
var uidN=100;function uid(){return 'u'+(++uidN)+Math.floor(Math.random()*9999)}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function newPlan(){return {perim:[],units:[],routes:[],reports:[],layers:[],img:null,incident:null}}
function samplePlan(){
  var c={lon:44.52,lat:33.27},p=newPlan();
  function G(e,n){var q=offGeo(c,e,n);return [+q.lon.toFixed(6),+q.lat.toFixed(6)]}
  p.perim=[G(-700,430),G(600,460),G(720,-60),G(560,-470),G(-120,-500),G(-700,-240)];
  function U(type,e,n,label,range){var q=offGeo(c,e,n),u={id:uid(),type:type,lon:+q.lon.toFixed(6),lat:+q.lat.toFixed(6),label:label};if(range)u.range=range;p.units.push(u)}
  U('ent',-690,-20,'المدخل الغربي');U('ent',-50,452,'المدخل الشمالي');U('ent',640,-265,'المدخل الشرقي');
  U('ast',0,0,'المنشأة الرئيسية');U('ast',380,230,'محطة الكهرباء');U('ast',-300,-190,'ساحة التجمع');
  U('cp',-660,-20,'تفتيش 1');U('cp',610,-255,'تفتيش 2');U('op',50,40,'مراقبة 1',150);U('rr',-120,110,'احتياط 1');U('cmd',-250,0,'غرفة العمليات');
  return p;
}
function fresh(){return {map:'streets',grid:'ll',views:{},last:'',gkey:''}}
function load(){try{var r=localStorage.getItem(KEY);if(!r)return null;var o=JSON.parse(r);if(o&&typeof o==='object'){o.views=o.views||{};o.map=o.map||'streets';if(typeof o.grid!=='string')o.grid='ll';return o}}catch(e){}return null}
var S=load()||fresh(),P=newPlan(),SITE={id:'',name:'',plan:P,custom:[],checks:{},canEdit:false,version:0,view:null};
function save(){}
function setView(lon,lat,mpp){var p=proj(lon,lat);V.x=p.x;V.y=p.y;V.mpp=clamp(mpp||V.mpp,0.15,3000)}
function centroid0(){var Q=P.perim;if(Q.length){var x=0,y=0;Q.forEach(function(p){x+=p[0];y+=p[1]});return {lon:x/Q.length,lat:y/Q.length}}return P.units.length?{lon:P.units[0].lon,lat:P.units[0].lat}:null}
var tool={k:'select',t:''},draft=[],selId=null,selRep=null,tab='deploy',showGaps=false,drag=null,pan=null,undoStack=[],rationale=[],scenOpen=null,confirmReset=false,confirmDel=false,ddOpen=false,edit=null,calAsk=false,pins=[];
function allScen(){return SCEN.concat(SITE.custom||[])}
function getScen(id){return allScen().filter(function(x){return x.id===id})[0]}
function snap(){undoStack.push(JSON.stringify({u:P.units,r:P.routes,p:P.perim,rep:P.reports,i:P.incident}));if(undoStack.length>25)undoStack.shift()}
function undo(){var s=undoStack.pop();if(!s)return;var o=JSON.parse(s);P.units=o.u;P.routes=o.r;P.perim=o.p;P.reports=o.rep||[];P.incident=o.i;selId=null;selRep=null;save();renderAll()}

/* ---- geometry helpers ---- */
function pt(a){return {lon:a[0],lat:a[1]}}
function unitsOf(t){return P.units.filter(function(u){return u.type===t})}
function centroid(){return centroid0()||sc2geo(CX,CY)}
function perimSize(){var Q=P.perim;if(Q.length<3)return 1500;var c=centroid(),m=0;Q.forEach(function(a){var r=relM(pt(a),c);m=Math.max(m,Math.abs(r.e),Math.abs(r.n))});return Math.max(200,m*2)}
function perimLenM(){var Q=P.perim,L=0;for(var i=0;i<Q.length;i++)L+=dm(pt(Q[i]),pt(Q[(i+1)%Q.length]));return L}
function K(){return Math.max(1,perimSize()/1500)}
function perimPoints(stepM){var Q=P.perim,out=[];if(Q.length<3)return out;
  for(var i=0;i<Q.length;i++){var a=Q[i],b=Q[(i+1)%Q.length],L=dm(pt(a),pt(b)),n=Math.max(1,Math.round(L/stepM));for(var k=0;k<n;k++){var t=k/n;out.push({lon:a[0]+(b[0]-a[0])*t,lat:a[1]+(b[1]-a[1])*t})}}return out}
function towardG(p,c,d){var r=relM(c,p),L=Math.hypot(r.e,r.n)||1;return offGeo(p,r.e/L*d,r.n/L*d)}
function etaSec(u,p){var sp=TYPES[u.type].speed;return sp?dm(u,p)*1.4/sp:null}
function fmt(s){if(s>=3600){var h=Math.floor(s/3600),m=Math.round((s%3600)/60);if(m===60){h++;m=0}return h+'س '+m+'د'}var m2=Math.floor(s/60),r=Math.round(s%60);if(r===60){m2++;r=0}return m2+':'+(r<10?'0':'')+r+' د'}
function fmtD(m){return m>=1000?(m/1000).toFixed(m>=10000?0:1)+' كم':Math.round(m)+' م'}
function dirName(p,c){var r=relM(p,c),ax=Math.abs(r.e),ay=Math.abs(r.n);if(ax>ay*1.5)return r.e>0?'الشرقية':'الغربية';if(ay>ax*1.5)return r.n>0?'الشمالية':'الجنوبية';return (r.n>0?'الشمالية':'الجنوبية')+' '+(r.e>0?'الشرقية':'الغربية')}
function observers(){return unitsOf('op').concat(unitsOf('cam'))}
function nearestBorder(g){var b=null,bd=Infinity;IRQ.forEach(function(a){var d=dm(g,pt(a));if(d<bd){bd=d;b=a}});return {lon:b[0],lat:b[1]}}

/* ---- analysis ---- */
function coverage(){var step=clamp(perimLenM()/150,20,5000),pts=perimPoints(step),ob=observers(),pt2=unitsOf('pt'),gaps=[],cov=0,k=K();
  pts.forEach(function(p){var c=ob.some(function(o){return dm(o,p)<=o.range})||pt2.some(function(u){return dm(u,p)<=100*k});if(c)cov++;else gaps.push(p)});
  return {pct:pts.length?Math.round(cov/pts.length*100):0,gaps:gaps,total:pts.length}}
function worstEta(types,targets){var pool=[];types.forEach(function(t){pool=pool.concat(unitsOf(t))});if(!pool.length||!targets.length)return null;var w=0;
  targets.forEach(function(t){var best=Infinity;pool.forEach(function(u){var e=etaSec(u,t);if(e!==null&&e<best)best=e});if(best>w)w=best});return w}
function runChecks(){var out=[],ents=unitsOf('ent'),asts=unitsOf('ast'),cps=unitsOf('cp'),ob=observers(),cov=coverage(),k=K();
  if(!ents.length)out.push({s:'warn',t:'ما محدد أي مدخل',d:'ضع علامة «مدخل» على كل بوابة أو طريق يدخل المنطقة.'});
  else{var m=ents.filter(function(e){return !cps.some(function(c){return dm(c,e)<=80*k})});
    out.push(m.length?{s:'bad',t:m.length+' من '+ents.length+' مداخل بلا نقطة تفتيش',d:'بلا تفتيش قريب: '+m.map(function(x){return x.label}).join('، ')}:{s:'ok',t:'كل المداخل عليها نقطة تفتيش',d:''})}
  if(asts.length){var m2=asts.filter(function(a){return !ob.some(function(o){return dm(o,a)<=o.range})});
    out.push(m2.length?{s:'warn',t:m2.length+' من '+asts.length+' منشآت خارج مدى المراقبة',d:'غير مغطاة: '+m2.map(function(x){return x.label}).join('، ')}:{s:'ok',t:'كل المنشآت المحمية تحت المراقبة',d:''})}
  if(P.perim.length>=3)out.push({s:cov.pct>=85?'ok':cov.pct>=60?'warn':'bad',t:'تغطية الحدود: '+cov.pct+'%',d:cov.gaps.length?'فيه '+cov.gaps.length+' نقطة مكشوفة. فعّل «إظهار الثغرات» لتشوفها.':'الحدود كلها تحت المراقبة أو الدوريات.'});
  else out.push({s:'warn',t:'ما مرسومة حدود للمنطقة',d:'استخدم أداة «الحدود» حتى يشتغل فحص التغطية.'});
  var targets=ents.concat(asts),rr=worstEta(['rr'],targets);
  out.push(rr===null?{s:'bad',t:'ما فيه قوة احتياط',d:'ضع قوة احتياط داخل المنطقة.'}:{s:rr<=240?'ok':'warn',t:'أبطأ وصول للاحتياط: '+fmt(rr),d:rr<=240?'ضمن 4 دقائق.':'أكثر من 4 دقائق. قرّب الاحتياط أو أضف قوة.'});
  var md=worstEta(['med','amb'],asts.length?asts:ents);
  out.push(md===null?{s:'warn',t:'ما فيه نقطة طبية',d:'ضع نقطة طبية قريبة من المنشآت وبعيدة عن المداخل.'}:{s:md<=300?'ok':'warn',t:'أبطأ وصول للطبية: '+fmt(md),d:md<=300?'ضمن 5 دقائق.':'أكثر من 5 دقائق.'});
  out.push(unitsOf('cmd').length?{s:'ok',t:'غرفة العمليات موجودة',d:''}:{s:'warn',t:'لا توجد غرفة عمليات',d:'يلزم وجود نقطة قيادة واحدة.'});
  var ev=P.routes.filter(function(r){return r.type==='evac'}).length;
  out.push(ev>=2?{s:'ok',t:ev+' مسارات إخلاء',d:''}:{s:'warn',t:'مسارات الإخلاء أقل من اثنين',d:'ارسم مسارين على الأقل بمخرجين مختلفين.'});
  return out}
function layers(){var o=0,m=0,i=0;P.units.forEach(function(u){if(LAND.indexOf(u.type)>=0)return;if(u.type==='pt'){m++;return}if(['rr','med','amb','cmd','comm','gen','fire','eod','k9'].indexOf(u.type)>=0){i++;return}o++});return {outer:o,mid:m,inner:i}}
function summaryText(){var L=[];if(CFG.sub)L.push(CFG.sub);L.push('منصة عمليات الشرطة — '+SITE.name);if(SITE.owner)L.push('أعدّه: '+SITE.owner+(SITE.orgPath?' — '+SITE.orgPath:''));L.push('مركز الخريطة: '+mgrs(sc2geo(CX,CY).lat,sc2geo(CX,CY).lon,3));L.push('');
  Object.keys(TYPES).forEach(function(t){var n=unitsOf(t).length;if(n)L.push(TYPES[t].ar+': '+n)});
  L.push('مسارات إخلاء: '+P.routes.filter(function(r){return r.type==='evac'}).length);L.push('مسارات دوريات: '+P.routes.filter(function(r){return r.type==='pat'}).length);L.push('تقارير: '+P.reports.length);L.push('');L.push('نتيجة الفحص:');
  runChecks().forEach(function(c){L.push((c.s==='ok'?'[سليم] ':c.s==='warn'?'[انتباه] ':'[ثغرة] ')+c.t)});
  if(P.reports.length){L.push('');L.push('التقارير:');P.reports.forEach(function(r,i){L.push((i+1)+'. ['+PRIO[r.prio]+'] '+r.title+' — '+r.time+' — '+mgrs(r.lat,r.lon,4)+(r.by?' — كتبه: '+byLine(r):''))})}
  return L.join('\n')}
var PRIO={high:'عاجل',mid:'متوسط',low:'عادي'},RKIND={incident:'بلاغ حادث',sitrep:'تقرير موقف',note:'ملاحظة'};

/* ---- recommendations ---- */
function recs(){var out=[],ents=unitsOf('ent'),asts=unitsOf('ast'),cps=unitsOf('cp'),ob=observers(),cov=coverage(),c=centroid(),cams=unitsOf('cam'),k=K(),sz=perimSize();
  function add(p,t,d,a){out.push({p:p,t:t,d:d,add:a||null})}
  function at(base,e,n){var q=offGeo(base,e,n);return {lon:q.lon,lat:q.lat}}
  if(P.perim.length<3)add('high','ارسم حدود المنطقة','بدون حدود ما يشتغل الفحص ولا اقتراح التوزيع. استخدم أداة «الحدود».');
  if(!ents.length)add('high','حدّد المداخل والمنشآت','ضع «مدخل» على كل بوابة و«منشأة محمية» على كل شي مهم، وبعدها اضغط «اقترح توزيعاً».');
  ents.forEach(function(e){if(!cps.some(function(x){return dm(x,e)<=80*k})){var q=towardG(e,c,Math.max(20,sz*.02));add('high','ضع نقطة تفتيش عند «'+e.label+'»','المدخل بلا تفتيش، وهذا أسهل طريق للتسلل.',{type:'cp',lon:q.lon,lat:q.lat})}});
  if(!unitsOf('cmd').length){var q1=at(c,sz*.08,-sz*.08);add('high','أنشئ غرفة عمليات','يلزم أن تتولى جهة واحدة استلام البلاغات وتصدر الأوامر.',{type:'cmd',lon:q1.lon,lat:q1.lat})}
  if(!unitsOf('rr').length)add('high','أضف قوة احتياط بالوسط','الاحتياط ما يرتبط بنقطة ثابتة ويوصل لأي مكان بأقل من 4 دقائق.',{type:'rr',lon:c.lon,lat:c.lat});
  else if(perimLenM()>1500*k&&unitsOf('rr').length<2)add('mid','أضف قوة احتياط ثانية','طول الحدود تقريباً '+fmtD(perimLenM())+'، وقوة واحدة ما تكفي.');
  if(!unitsOf('med').length&&!unitsOf('amb').length){var q3=at(c,0,-sz*.1);add('high','أضف نقطة طبية','الساعة الأولى بعد الإصابة هي الحاسمة. خلّ النقطة بعيدة عن المداخل.',{type:'med',lon:q3.lon,lat:q3.lat})}
  if(P.perim.length>=3&&cov.pct<85&&cov.gaps.length){var best=null,bn=-1;cov.gaps.forEach(function(g){var n=cov.gaps.filter(function(h){return dm(g,h)<=180*k}).length;if(n>bn){bn=n;best=g}});
    var q4=towardG(best,c,sz*.03);add(cov.pct<60?'high':'mid','غطِّ الجهة '+dirName(best,c)+' من الحدود','تغطية الحدود '+cov.pct+'%. أكبر ثغرة بهذه الجهة.',{type:'op',lon:q4.lon,lat:q4.lat})}
  asts.forEach(function(a){if(!ob.some(function(o){return dm(o,a)<=o.range})){var r=relM(a,c),L=Math.hypot(r.e,r.n),d=L<5?{e:0,n:sz*.03}:{e:r.e/L*sz*.03,n:r.n/L*sz*.03},q=at(a,d.e,d.n);add('mid','راقب «'+a.label+'»','المنشأة خارج مدى أي نقطة مراقبة أو كاميرا.',{type:'op',lon:q.lon,lat:q.lat})}
    var near=Infinity,ne=null;ents.forEach(function(e){var d=dm(a,e);if(d<near){near=d;ne=e}});if(ne&&near<100*k)add('mid','ابعد «'+a.label+'» عن حركة «'+ne.label+'»','المسافة بينهما '+fmtD(near)+' فقط. حط عائقاً أو تفتيشاً متقدماً.')});
  if(ents.length&&!cams.length){var e0=ents[0],q5=towardG(e0,c,sz*.06);add('low','ضع كاميرا عند كل مدخل','تسجل الداخلين والخارجين وتساعد التحقيق.',{type:'cam',lon:q5.lon,lat:q5.lat})}
  if(!unitsOf('comm').length){var cm=unitsOf('cmd')[0]||c,q6=at(cm,sz*.03,-sz*.01);add('mid','أضف محطة اتصال بديلة','انقطاع الاتصال أول ما يحدث في الأزمات. يلزم قناة بديلة معروفة للكل.',{type:'comm',lon:q6.lon,lat:q6.lat})}
  if(!unitsOf('gen').length){var cm2=unitsOf('cmd')[0]||c,q7=at(cm2,-sz*.03,-sz*.01);add('low','أضف مولد وإضاءة احتياطية','يبقي غرفة العمليات والمداخل شغالة وقت انقطاع الكهرباء.',{type:'gen',lon:q7.lon,lat:q7.lat})}
  if(!unitsOf('rally').length){var q8=at(c,-sz*.1,sz*.12);add('mid','حدّد نقطة تجمع آمنة','على المدنيين أن يعرفوا وجهتهم عند الإخلاء، وتكون بعيدة عن المداخل.',{type:'rally',lon:q8.lon,lat:q8.lat})}
  if(!unitsOf('shl').length)add('low','حدّد الملاجئ القريبة','عند الإنذار الجوي أو القصف الناس تحتاج مكان احتماء معروف. ضع علامة «ملجأ» على كل مكان مناسب.');
  if(P.routes.filter(function(r){return r.type==='evac'}).length<2)add('mid','ارسم مسارين للإخلاء على الأقل','بمخرجين مختلفين، حتى لو انسد مسار ما يتعطل الإخلاء.');
  if(!unitsOf('eod').length)add('low','سجّل جهة الكشف والمعالجة','ليس من اليجب أن تكون داخل المنطقة، لكن رقمها ووقت وصولها يجب أن يكونوا معروفين.');
  var L=layers();if(P.units.length&&(L.outer===0||L.mid===0||L.inner===0))add('mid','الدفاع ناقص طبقة','الطبقات: خارجية '+L.outer+'، وسطى '+L.mid+'، داخلية '+L.inner+'.');
  var ord={high:0,mid:1,low:2};out.sort(function(a,b){return ord[a.p]-ord[b.p]});return out}

/* ---- suggest deployment ---- */
function suggest(){var ents=unitsOf('ent'),asts=unitsOf('ast'),had=unitsOf('rally').length>0;
  if(P.perim.length<3||!ents.length){rationale=['حدّد الحدود ومدخلاً واحداً على الأقل أول.'];renderPanel();return}
  snap();P.units=P.units.filter(function(u){return LAND.indexOf(u.type)>=0});P.routes=[];
  var c=centroid(),sz=perimSize(),n={cp:0,op:0,pt:0,cam:0};
  function add(type,e,nn,label){var q=offGeo(c,e,nn),u={id:uid(),type:type,lon:+q.lon.toFixed(6),lat:+q.lat.toFixed(6),label:label};if(TYPES[type].range)u.range=TYPES[type].range;P.units.push(u);return u}
  ents.forEach(function(e){var r=relM(e,c),L=Math.hypot(r.e,r.n)||1,ux=-r.e/L,uy=-r.n/L,px=-uy,py=ux,d1=Math.max(15,sz*.02),d2=sz*.08,s=sz*.04;
    add('cp',r.e+ux*d1,r.n+uy*d1,'تفتيش '+(++n.cp));add('op',r.e+ux*d2+px*s,r.n+uy*d2+py*s,'مراقبة '+(++n.op));add('cam',r.e+ux*d2-px*s,r.n+uy*d2-py*s,'كاميرا '+(++n.cam))});
  asts.forEach(function(a){var r=relM(a,c),L=Math.hypot(r.e,r.n),d=L<5?{e:0,n:1}:{e:r.e/L,n:r.n/L};add('op',r.e+d.e*sz*.03,r.n+d.n*sz*.03,'مراقبة '+(++n.op))});
  var Lm=perimLenM(),np=clamp(Math.round(Lm/(sz*.8)),2,6),pp=perimPoints(Math.max(10,Lm/200)),step=Math.max(1,Math.floor(pp.length/np));
  for(var i=0;i<np;i++){var p=pp[Math.min(pp.length-1,i*step+Math.floor(step/2))],q=towardG(p,c,sz*.025),r2=relM(q,c);add('pt',r2.e,r2.n,'دورية '+(++n.pt))}
  var mx=0,my=0;ents.forEach(function(e){var r=relM(e,c);mx+=r.e;my+=r.n});mx/=ents.length;my/=ents.length;var ML=Math.hypot(mx,my),dx=ML<5?0:mx/ML,dy=ML<5?-1:my/ML,cx=-dy*sz*.12,cy=dx*sz*.12;
  add('rr',0,0,'احتياط 1');add('med',-dx*sz*.1,-dy*sz*.1,'طبية 1');add('cmd',cx,cy,'غرفة العمليات');add('comm',cx+sz*.03,cy-sz*.01,'اتصال 1');add('gen',cx-sz*.03,cy-sz*.01,'مولد 1');
  if(!had)add('rally',-dx*sz*.16+dy*sz*.08,-dy*sz*.16-dx*sz*.08,'نقطة تجمع');
  var seen={};(asts.length?asts:[{lon:c.lon,lat:c.lat}]).forEach(function(a){var best=null,bd=Infinity;ents.forEach(function(e){var d=dm(a,e);if(d<bd){bd=d;best=e}});if(best&&!seen[best.id]){seen[best.id]=1;P.routes.push({id:uid(),type:'evac',pts:[[a.lon,a.lat],[best.lon,best.lat]]})}});
  if(P.routes.length<2){var far=ents.slice().sort(function(a,b){return dm(b,c)-dm(a,c)})[0];P.routes.push({id:uid(),type:'evac',pts:[[c.lon,c.lat],[far.lon,far.lat]]})}
  var ring=P.perim.map(function(a){var q=towardG(pt(a),c,sz*.025);return [q.lon,q.lat]});ring.push(ring[0]);P.routes.push({id:uid(),type:'pat',pts:ring});
  rationale=['طبقة خارجية: تفتيش ومراقبة وكاميرا عند كل مدخل، حتى يُكتشف التهديد قبل ما يوصل للداخل.','مراقبة إضافية قرب كل منشأة محمية على جهتها الخارجية.',np+' دوريات موزعة بالتساوي على الحدود (طولها تقريباً '+fmtD(Lm)+')، ومسار دورية يلف الحدود من الداخل.','طبقة داخلية: الاحتياط بالوسط حتى يوصل لأي نقطة بأقل وقت، والطبية والعمليات بجهة بعيدة عن المداخل.','اتصال بديل ومولد بجانب غرفة العمليات، ونقطة تجمع آمنة للمدنيين.','مسارات إخلاء من المنشآت لأقرب مدخل. راجعها وعدّلها حسب الشوارع الحقيقية.'];
  selId=null;save();renderAll()}

/* ---- extra scenarios ---- */
SCEN.push(
 {id:'border',title:'اعتداء على مخفر حدودي',kind:'border',summary:'إطلاق نار أو هجوم من الجهة المقابلة للحدود على مخفر أو نقطة حدودية.',respond:{bp:1,op:1,pt:1,rr:1,med:1,amb:1,cmd:1},
  phases:[{t:'الإنذار والإبلاغ',s:['إنذار المخفر وإبلاغ غرفة العمليات والقيادة بصيغة ثابتة: ماذا حدث، وأين (إحداثيات MGRS)، ومتى، وكم العدد.','تثبيت الموقع والتوقيت ووصف المعتدين إن عُرفوا دون تعريض الأفراد للخطر.','لا تصعيد ولا رد خارج التعليمات: الرد يكون بأمر من القيادة وحسب القانون وقواعد الاشتباك المعتمدة.']},
  {t:'التثبيت وحماية المدنيين',s:['الاحتياط يؤمّن المحور الخلفي للمخفر ويمنع أي تسلل خلف الخط.','إخلاء القرى والمزارع القريبة نحو نقطة تجمع آمنة بعيدة عن الحدود.','النقطة الطبية المتقدمة تتمركز خلف الخط، والإسعاف جاهز لنقل المصابين.','المراقبة والكاميرات تتابع وتوثق من موقع محمي.']},
  {t:'التنسيق والتصعيد الرسمي',s:['القيادة تبلّغ الجهات العليا والدبلوماسية عبر القنوات الرسمية.','توثيق الأدلة (صور، أوقات، إحداثيات، شهادات) وحفظها.','تعزيز النقاط الحدودية المجاورة ورفع درجة الجاهزية بقرار من القيادة.']}],
  review:['كم دقيقة وصل أول إبلاغ للقيادة؟','هل كان الاحتياط قادراً على الوصول للمحور الخلفي في الوقت المناسب؟','هل عرف السكان القريبون أين يروحون؟']},
 {id:'shell',title:'قصف على قرية أو منطقة حدودية',kind:'border',summary:'سقوط قذائف على قرية قرب الحدود مع إصابات محتملة.',respond:{pt:2,amb:1,med:1,shl:1,rr:1,bp:1,cmd:1},
  phases:[{t:'الاحتماء والإخلاء',s:['إنذار السكان والتوجه للملاجئ أو الأماكن المحمية بعيداً عن الزجاج والأسطح.','فتح مسارات إخلاء بعيدة عن اتجاه القصف نحو نقطة تجمع آمنة.','الدوريات تنظم حركة الناس وتمنع التدافع.']},
  {t:'الإنقاذ والإسعاف',s:['الإسعاف والنقطة الطبية يتمركزون خارج مدى القصف ويدخلون عند توقفه.','الابتعاد عن أي أجسام غير منفجرة وإبلاغ الجهة المختصة بدل لمسها.','قطع الكهرباء والغاز عن المباني المتضررة.']},
  {t:'التقييم',s:['حصر الإصابات والمفقودين والأضرار وإرسال تقرير موقف للقيادة.','إيواء المتضررين وتأمين احتياجاتهم الأساسية.']}],
  review:['كم دقيقة مرّت من أول سقوط حتى بدء الإخلاء؟','هل المسارات مفتوحة ومعروفة للسكان؟']},
 {id:'missile',title:'هجوم صاروخي على مدينة أو منشأة',kind:'asset',summary:'إنذار بصواريخ باتجاه منطقة سكنية أو منشأة حيوية، وإدارة الاحتماء والإنقاذ.',respond:{cmd:1,sir:1,shl:1,hos:1,amb:2,fire:2,med:1,eod:1,rr:1,pt:2},
  phases:[{t:'الإنذار المبكر (قبل الوصول)',s:['تفعيل الصافرات والإشعارات الرسمية فور وصول الإنذار من الجهات المختصة.','توجيه الناس للملاجئ والطوابق السفلية بعيداً عن النوافذ، وإيقاف الحركة قرب الأهداف المتوقعة.','نقل الاحتياط والإسعاف والإطفاء لمواقع آمنة ومتفرقة حتى لا تتضرر بضربة واحدة.','غرفة العمليات تثبّت قناة الاتصال البديلة وتتأكد من جاهزية الجميع.']},
  {t:'بعد الارتطام: إنقاذ واحتواء',s:['الابتعاد عن موقع السقوط والتأكد من عدم وجود أجسام غير منفجرة، وإبلاغ الجهة المختصة.','الإسعاف إلى نقطة فرز بعيدة عن الموقع، والإطفاء يتعامل مع الحرائق.','طوق أمني يمنع المتفرجين ويفتح الطريق للإسعاف.','قطع الكهرباء والغاز عن المباني المتضررة والتأكد من سلامة المباني قبل الدخول.']},
  {t:'التقييم والاستمرارية',s:['ما يُرفع الإنذار إلا بأمر رسمي، لاحتمال موجة ثانية.','حصر الإصابات والمفقودين والأضرار وإرسال تقرير موقف.','إيواء المتضررين وإعادة الخدمات الأساسية بالأولوية: ماء، كهرباء، اتصال.']}],
  review:['كم دقيقة بين الإنذار والاحتماء الفعلي؟','هل الملاجئ كافية وقريبة؟','هل تضرر أي مورد حيوي بضربة واحدة؟ (احتياط، طبية، اتصال)']},
 {id:'strike',title:'هجوم صاروخي على منشأة حيوية',kind:'asset',summary:'ضربة على محطة كهرباء أو منشأة حساسة مع توقف خدمات وخطر ثانوي.',respond:{cmd:1,fire:2,amb:1,med:1,eod:1,rr:1,pt:2,gen:1,comm:1},
  phases:[{t:'الاحتواء الأولي',s:['إخلاء العاملين والمحيط وإبعاد الناس عن الدخان والمواد الخطرة.','عزل المنشأة وتحويل الحركة بعيداً عنها.','تفعيل الطاقة الاحتياطية للمرافق الأساسية (مستشفى، اتصال، غرفة العمليات).']},
  {t:'السيطرة على الخطر الثانوي',s:['الإطفاء يتعامل مع الحرائق والتسرب بحسب إجراءاته، وغيرهم يبقى خارج المنطقة الخطرة.','الجهة المختصة تفحص الأجسام غير المنفجرة قبل أي دخول.','الإسعاف في نقطة فرز بعيدة.']},
  {t:'استعادة الخدمة',s:['تقييم الأضرار وترتيب أولويات الإصلاح.','تأمين المنشأة ومنع الدخول غير المصرح.','تقرير موقف للقيادة وتحديث الخطة.']}],
  review:['هل كانت الطاقة البديلة جاهزة للمرافق الحيوية؟','كم وقتاً استغرقت السيطرة على الخطر الثانوي؟']}
);
