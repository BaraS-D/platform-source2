/* ===== v6: obstacles model, adversary simulation, plan comparison ===== */
var OB={riv:{ar:'نهر / قناة',f:.1,col:'#2f80ed'},mar:{ar:'أهوار / مستنقعات',f:.25,col:'#2a9d8f'},mtn:{ar:'جبال / مرتفعات',f:.35,col:'#8d6e63'},rgh:{ar:'أرض وعرة',f:.5,col:'#a1887f'},des:{ar:'رمال / صحراء',f:.6,col:'#d9a441'}};
function inPoly(g,pts){var x=g.lon,y=g.lat,c=false;for(var i=0,j=pts.length-1;i<pts.length;j=i++){var xi=pts[i][0],yi=pts[i][1],xj=pts[j][0],yj=pts[j][1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
function obF(g){var f=1;(P.obst||[]).forEach(function(o){if(OB[o.k]&&inPoly(g,o.pts))f=Math.min(f,OB[o.k].f)});return f}
function obLine(a,b){if(!(P.obst||[]).length)return 1;var s=0,n=8;for(var i=0;i<=n;i++){var t=i/n;s+=obF({lon:a.lon+(b.lon-a.lon)*t,lat:a.lat+(b.lat-a.lat)*t})}return s/(n+1)}
function etaObs(u,p){var e=etaSec(u,p);if(e===null)return null;return e/Math.max(.3,obLine(u,p))}
var SPEEDS=[['مشاة',1.4],['دراجة نارية',9],['عجلة',14]];
var SIM={t:0,max:0,playing:false,res:null,sp:30,last:0,raf:0,lastDraw:0,cmp:null,cmpRes:null};
function simCfg(){var c=P.simCfg||{};return {react:c.react===undefined?30:c.react}}
function threatsOf(){return P.routes.filter(function(r){return r.type==='thr'})}
function polyOf(r){var a=[],c=0;r.pts.forEach(function(p,i){if(i)c+=dm(pt(r.pts[i-1]),pt(p));a.push({lon:p[0],lat:p[1],c:c})});return a}
function posAt(poly,d){var L=poly[poly.length-1].c;if(d<=0)return poly[0];if(d>=L)return poly[poly.length-1];for(var i=1;i<poly.length;i++)if(poly[i].c>=d){var a=poly[i-1],b=poly[i],t=(d-a.c)/((b.c-a.c)||1);return {lon:a.lon+(b.lon-a.lon)*t,lat:a.lat+(b.lat-a.lat)*t}}return poly[poly.length-1]}
function simOne(r,idx){var poly=polyOf(r),L=poly[poly.length-1].c,sp=r.sp||6,t0=r.t0||0,k=K(),react=simCfg().react,obs=observers().concat(unitsOf('cp')),
  resp=unitsOf('pt').concat(unitsOf('rr')).filter(function(u){return TYPES[u.type].speed}),cps=unitsOf('cp'),d=0,t=0,det=null,disp=null,traj=[],out=null,MAX=21600;
 if(L<=0)return {id:r.id,name:r.name||'تهديد '+((idx||0)+1),out:'breach',t:0,traj:[[poly[0].lon,poly[0].lat]],len:0,prog:0,t0:t0,det:null,disp:null,by:''};
 while(t<MAX&&!out){var p=posAt(poly,d);traj.push([p.lon,p.lat]);
  if(t>=t0){
   if(d>=L){out={o:'breach'};break}
   if(!det){for(var i=0;i<obs.length;i++){var o=obs[i],rg=o.range||70*k;if(dm(o,p)<=rg){det={t:t,by:o,pos:p};break}}}
   var cp=cps.filter(function(c){return dm(c,p)<=70*k})[0];
   if(cp){out={o:'int',by:cp,at:p,t:t};disp=null;break}
   if(det){var rs=det.t+react;for(var j=0;j<resp.length;j++){var u=resp[j],e=etaObs(u,p);if(e!==null&&rs+e<=t){out={o:'int',by:u,at:p,t:t};disp={u:u,t0:rs,from:[u.lon,u.lat],to:[p.lon,p.lat],t1:t};break}}}
   d+=sp*obF(p)}
  t++}
 var end=out||{o:'breach'};if(!out){end={o:'breach'}}
 return {id:r.id,name:r.name||'تهديد '+((idx||0)+1),out:end.o,t:t,by:end.by?end.by.label:'',byType:end.by?end.by.type:'',det:det?{t:det.t,by:det.by.label,id:det.by.id}:null,disp:disp?{id:disp.u.id,t0:disp.t0,from:disp.from,to:disp.to,t1:disp.t1,label:disp.u.label}:null,traj:traj,len:L,prog:Math.min(100,Math.round(d/L*100)),t0:t0,at:end.at||null}}
function simAll(){return threatsOf().map(simOne)}
function simSummary(){if(!SIM.res||!SIM.res.length)return '';var L=['نتيجة آخر محاكاة (زمن الاستجابة '+simCfg().react+' ث):'];SIM.res.forEach(function(r){L.push('- '+r.name+': '+(r.out==='int'?'اعتُرض بعد '+fmt(r.t)+' بواسطة '+r.by+' (وصل '+r.prog+'% من مساره)':'اخترق وصل الهدف بعد '+fmt(r.t))+(r.det?'، كُشف عند '+fmt(r.det.t)+' ('+r.det.by+')':'، لم يُكشف'))});return L.join('\n')}
function simRun(play){var th=threatsOf();if(!th.length){toast('ارسم مسار تهديد أول.');return}SIM.res=simAll();SIM.max=Math.max.apply(null,SIM.res.map(function(r){return r.t}))+5;SIM.t=0;SIM.show=true;if(play)simPlay(true);renderPanel();renderBoard()}
function simPlay(on){SIM.playing=on;cancelAnimationFrame(SIM.raf);if(on){if(SIM.t>=SIM.max)SIM.t=0;SIM.last=performance.now();SIM.raf=requestAnimationFrame(simTick)}}
function simTick(ts){if(!SIM.playing)return;var dt=(ts-SIM.last)/1000;SIM.last=ts;SIM.t=Math.min(SIM.max,SIM.t+dt*SIM.sp);simUi();if(ts-SIM.lastDraw>70||SIM.t>=SIM.max){SIM.lastDraw=ts;renderBoard()}
 if(SIM.t>=SIM.max){SIM.playing=false;renderPanel()}else SIM.raf=requestAnimationFrame(simTick)}
function simUi(){var s=$('#simT'),l=$('#simTl');if(s)s.value=SIM.t;if(l)l.textContent=fmt(SIM.t)}
function simSvg(ex){if(ex||!SIM.show||!SIM.res)return '';var h='',t=SIM.t;
 SIM.res.forEach(function(r){var i=Math.min(r.traj.length-1,Math.floor(t)),tp=r.traj.slice(0,i+1);
  if(tp.length>1)h+='<polyline class="simtrail" points="'+pl(tp)+'"/>';
  if(t>=r.t0){var s=scr(r.traj[i][0],r.traj[i][1]);var done=t>=r.t;
   if(!done)h+='<g transform="translate('+s[0].toFixed(1)+' '+s[1].toFixed(1)+')"><circle r="16" class="pulse" style="fill:#d0312d;opacity:.25"/><circle r="9" style="fill:#d0312d;stroke:#fff;stroke-width:2"/><text class="lbl" y="-17" style="font-size:12px">'+esc(r.name)+'</text></g>'}
  if(r.det&&t>=r.det.t){var du=P.units.filter(function(u){return u.id===r.det.id})[0];if(du){var ds=scr(du.lon,du.lat);h+='<circle cx="'+ds[0].toFixed(1)+'" cy="'+ds[1].toFixed(1)+'" r="26" style="fill:none;stroke:#e6a100;stroke-width:3.5"/><text class="lbl" x="'+ds[0].toFixed(1)+'" y="'+(ds[1]-30).toFixed(1)+'" style="font-size:12px">كُشف</text>'}}
  if(r.disp&&t>=r.disp.t0){var f=scr(r.disp.from[0],r.disp.from[1]),tt=scr(r.disp.to[0],r.disp.to[1]),q=clamp((t-r.disp.t0)/Math.max(1,r.disp.t1-r.disp.t0),0,1),cx=f[0]+(tt[0]-f[0])*q,cy=f[1]+(tt[1]-f[1])*q;
   h+='<line x1="'+f[0].toFixed(1)+'" y1="'+f[1].toFixed(1)+'" x2="'+cx.toFixed(1)+'" y2="'+cy.toFixed(1)+'" style="stroke:#1d6fd6;stroke-width:3;stroke-dasharray:6 4"/><circle cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="8" style="fill:#1d6fd6;stroke:#fff;stroke-width:2"/>'}
  if(t>=r.t){var e=r.at?scr(r.at.lon,r.at.lat):scr(r.traj[r.traj.length-1][0],r.traj[r.traj.length-1][1]);
   h+=r.out==='int'?'<g transform="translate('+e[0].toFixed(1)+' '+e[1].toFixed(1)+')"><circle r="15" style="fill:#1a7f4b;stroke:#fff;stroke-width:2.5"/><path d="M-6 0L-2 5L7 -5" style="fill:none;stroke:#fff;stroke-width:3"/></g>':'<g transform="translate('+e[0].toFixed(1)+' '+e[1].toFixed(1)+')"><circle r="15" style="fill:#b42318;stroke:#fff;stroke-width:2.5"/><path d="M-5 -5L5 5M5 -5L-5 5" style="fill:none;stroke:#fff;stroke-width:3"/></g>'}});
 return h}
/* ---- comparison ---- */
function planMetrics(plan,threats){var keep=P,m={};P=plan;try{var ft=forceTotals(),cs=runChecks(),ents=unitsOf('ent'),asts=unitsOf('ast');m.units=forceUnits().length;m.n=ft.n;m.v=ft.v;m.rd=ft.rd;m.cov=P.perim.length>=3?coverage().pct:null;m.ok=cs.filter(function(c){return c.s==='ok'}).length;m.tot=cs.length;
  m.rr=worstEta(['rr'],ents.concat(asts));m.med=worstEta(['med','amb'],asts.length?asts:ents);m.L=layers();m.sim=threats.map(simOne)}catch(e){m.err=String(e)}P=keep;return m}
function cmpPlans(){if(!SIM.cmp)return null;var A=P,thr=threatsOf(),B=Object.assign(newPlan(),JSON.parse(JSON.stringify(SIM.cmp.plan)));B.routes=(B.routes||[]).filter(function(r){return r.type!=='thr'}).concat(JSON.parse(JSON.stringify(thr)));B.obst=JSON.parse(JSON.stringify(A.obst||[]));
 return {a:planMetrics(A,thr),b:planMetrics(B,thr),thr:thr.length}}
function sm(m){var s=m.sim||[],n=s.length,int=s.filter(function(r){return r.out==='int'}).length,dts=s.filter(function(r){return r.det}).map(function(r){return r.det.t-r.t0}),its=s.filter(function(r){return r.out==='int'}).map(function(r){return r.t-r.t0});
 return {n:n,int:int,det:dts.length?Math.round(dts.reduce(function(a,b){return a+b},0)/dts.length):null,ict:its.length?Math.round(its.reduce(function(a,b){return a+b},0)/its.length):null,prog:n?Math.round(s.reduce(function(a,r){return a+r.prog},0)/n):null}}
function cmpRows(c){var a=c.a,b=c.b,sa=sm(a),sb=sm(b),R=[];
 function row(l,x,y,hi,f){f=f||function(v){return v===null||v===undefined?'—':String(v)};var w=null;if(x!==null&&x!==undefined&&y!==null&&y!==undefined&&x!==y)w=(hi?x>y:x<y)?'a':'b';R.push([l,f(x),f(y),w])}
 var tf=function(v){return v===null||v===undefined?'—':fmt(v)},pf=function(v){return v===null||v===undefined?'—':v+'%'};
 R.push(['— الاستجابة للتهديد —','','',null]);
 row('تهديدات تم اعتراضها',sa.int,sb.int,true,function(v){return v+' من '+sa.n});
 row('متوسط زمن الكشف',sa.det,sb.det,false,tf);row('متوسط زمن الاعتراض',sa.ict,sb.ict,false,tf);row('تقدّم التهديد قبل إيقافه',sa.prog,sb.prog,false,pf);
 R.push(['— جودة الخطة —','','',null]);
 row('تغطية الحدود',a.cov,b.cov,true,pf);row('فحوصات سليمة',a.ok,b.ok,true,function(v){return v+'/'+a.tot});row('أبطأ وصول للاحتياط',a.rr,b.rr,false,tf);row('أبطأ وصول للطبية',a.med,b.med,false,tf);
 R.push(['— الموارد —','','',null]);
 row('عدد العناصر',a.units,b.units,false);row('الأفراد',a.n,b.n,false);row('الآليات',a.v,b.v,false);row('متوسط الجاهزية',a.rd,b.rd,true,pf);
 return R}
function cmpHtml(){var c=cmpPlans();if(!c)return '';SIM.cmpRes=c;if(!c.thr)return '<p class="note">ارسم مسار تهديد أول حتى تتم المقارنة بنفس التهديد.</p>';
 var R=cmpRows(c),wa=R.filter(function(r){return r[3]==='a'}).length,wb=R.filter(function(r){return r[3]==='b'}).length;
 var h='<div class="tblw"><table class="tbl"><tr><th>المقياس</th><th>A: الحالية</th><th>B: '+esc(SIM.cmp.name)+'</th></tr>';
 R.forEach(function(r){if(r[3]===null&&!r[1]){h+='<tr><td colspan="3"><b>'+r[0]+'</b></td></tr>';return}h+='<tr><td>'+r[0]+'</td><td class="'+(r[3]==='a'?'win':'')+'">'+r[1]+'</td><td class="'+(r[3]==='b'?'win':'')+'">'+r[2]+'</td></tr>'});
 h+='</table></div><p class="note">الأفضل بكل صف مظلّل. A تفوّقت بـ '+wa+' مقياس، وB بـ '+wb+'. نفس مسار التهديد والعوائق طُبّقا على الخطتين.</p>';return h}
/* ---- pane ---- */
PANES.sim=function(){var th=threatsOf(),cfg=simCfg(),h='<div class="card"><h3>الخصم (التهديد)</h3><p class="note">ارسم مسار تقدّم الخصم أو المتسلل، آخر نقطة هي هدفه. تتحرك المحاكاة على خط زمني: يُكشف بمراقب أو كاميرا أو تفتيش، ثم تتحرك الدوريات والاحتياط للاعتراض.</p><div class="row"><button class="btn primary" data-act="tool" data-k="route" data-t="thr">رسم مسار تهديد</button></div>';
 th.forEach(function(r,i){h+='<div class="card"><label class="fld">الاسم<input data-xf="thr|'+r.id+'|name" value="'+esc(r.name||'تهديد '+(i+1))+'"></label><div class="grid3"><label class="fld">النوع<select data-xf="thr|'+r.id+'|sp">'+SPEEDS.map(function(s){return '<option value="'+s[1]+'"'+((r.sp||6)===s[1]?' selected':'')+'>'+s[0]+'</option>'}).join('')+(SPEEDS.some(function(s){return s[1]===(r.sp||6)})?'':'<option value="'+(r.sp||6)+'" selected>'+(r.sp||6)+' م/ث</option>')+'</select></label><label class="fld">يبدأ بعد (ث)<input type="number" min="0" data-xf="thr|'+r.id+'|t0" value="'+(r.t0||0)+'"></label><div style="align-self:end"><button class="btn danger" data-act="delroute" data-id="'+r.id+'">حذف</button></div></div></div>'});
 h+='<label class="fld">زمن رد فعل غرفة العمليات (ثانية)<input type="number" min="0" data-xf="cfg|x|react" value="'+cfg.react+'"></label></div>';
 h+='<div class="card"><h3>التشغيل</h3><div class="row"><button class="btn primary" data-act="simrun">'+(SIM.res?'إعادة التشغيل':'ابدأ المحاكاة')+'</button>'+(SIM.res?'<button class="btn" data-act="simpp">'+(SIM.playing?'إيقاف مؤقت':'متابعة')+'</button><button class="btn" data-act="simclr">مسح</button>':'')+'</div>';
 if(SIM.res){h+='<label class="fld">سرعة العرض<select id="simSp">'+[[10,'×10'],[30,'×30'],[60,'×60'],[120,'×120']].map(function(s){return '<option value="'+s[0]+'"'+(SIM.sp===s[0]?' selected':'')+'>'+s[1]+'</option>'}).join('')+'</select></label><div class="row sp"><input id="simT" type="range" min="0" max="'+SIM.max+'" step="1" value="'+SIM.t+'" style="flex:1"><b id="simTl">'+fmt(SIM.t)+'</b></div>';
  SIM.res.forEach(function(r){h+='<div class="card sim-'+r.out+'"><b>'+esc(r.name)+': '+(r.out==='int'?'اعتُرض':'اخترق وصل الهدف')+'</b><ul class="list"><li>'+(r.det?'كُشف عند '+fmt(r.det.t)+' بواسطة «'+esc(r.det.by)+'»':'لم يُكشف أبداً')+'</li>'+(r.out==='int'?'<li>الاعتراض عند '+fmt(r.t)+' بواسطة «'+esc(r.by)+'»'+(r.disp?'، وانطلق من '+fmt(r.disp.t0):'')+'</li>':'<li>وصل الهدف بعد '+fmt(r.t)+'</li>')+'<li>قطع '+r.prog+'% من مساره</li></ul></div>'});
  h+='<div class="row"><button class="btn" data-act="aarsim">إضافة النتيجة للدروس المستفادة</button></div>'}
 h+='</div>';
 var cur=SITE.id,opts=(SCL||[]).filter(function(s){return s.id!==cur});
 h+='<div class="card"><h3>مقارنة الخطط</h3><p class="note">اختر خطة بديلة (B) لتُقارن بالحالية (A) أمام نفس التهديد. لإنشاء بديل: انسخ الخطة من قائمة الخطط وعدّل عليها.</p>'+(opts.length?'<label class="fld">الخطة B<select id="cmpSel"><option value="">— اختر —</option>'+opts.map(function(s){return '<option value="'+s.id+'"'+(SIM.cmp&&SIM.cmp.id===s.id?' selected':'')+'>'+esc(s.name)+'</option>'}).join('')+'</select></label>':'<p class="note">لا توجد لديك خطة ثانية. انسخ الخطة الحالية وعدّل عليها.</p><div class="row"><button class="btn" data-act="cmpcopy">نسخ الخطة الحالية</button></div>')+(SIM.cmp?'<div class="row"><button class="btn primary" data-act="cmprun">قارن الآن</button></div>'+(SIM.showCmp?cmpHtml():''):'')+'</div>';
 return h};
PANE_AFTER.sim=function(){};
document.addEventListener('input',function(e){if(e.target.id==='simT'){SIM.t=parseFloat(e.target.value)||0;var l=$('#simTl');if(l)l.textContent=fmt(SIM.t);renderBoard()}});
document.addEventListener('change',function(e){var t=e.target;
 if(t.id==='simSp'){SIM.sp=parseFloat(t.value)||30;return}
 if(t.id==='cmpSel'){if(!t.value){SIM.cmp=null;SIM.showCmp=false;renderPanel();return}api('GET','/scenarios/'+t.value).then(function(r){if(!r.ok){toast('تعذّر فتح الخطة B.');return}var d=r.data;SIM.cmp={id:d.id,name:d.name,plan:(d.data||{}).plan||newPlan()};SIM.showCmp=false;renderPanel()})}});
var _act3=act;
act=function(a,d){switch(a){
 case 'simrun':simRun(true);return;
 case 'simpp':simPlay(!SIM.playing);renderPanel();return;
 case 'simclr':simPlay(false);SIM.res=null;SIM.show=false;SIM.t=0;renderPanel();renderBoard();return;
 case 'cmprun':SIM.showCmp=true;renderPanel();return;
 case 'cmpcopy':copyCurrent();return;
 case 'aarsim':if(!SIM.res){toast('شغّل المحاكاة أول.');return}P.aar=P.aar||{};var ok=[],bad=[];SIM.res.forEach(function(r){if(r.out==='int')ok.push(r.name+': اعتُرض بعد '+fmt(r.t)+' بواسطة '+r.by+(r.det?' (كُشف عند '+fmt(r.det.t)+')':''));else bad.push(r.name+': اخترق وصل الهدف بعد '+fmt(r.t)+(r.det?' (كُشف عند '+fmt(r.det.t)+')':' بلا كشف'))});
  if(ok.length)P.aar.ok=((P.aar.ok?P.aar.ok+'\n':'')+ok.join('\n'));if(bad.length)P.aar.bad=((P.aar.bad?P.aar.bad+'\n':'')+bad.join('\n'));save();tab='force';renderPanel();toast('أُضيفت النتيجة للدروس المستفادة.');return;
 default:_act3(a,d)}};
