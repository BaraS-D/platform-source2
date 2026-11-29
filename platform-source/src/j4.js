/* ===== v3: map rendering ===== */
var $=function(s){return document.querySelector(s)};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
function pl(a){return a.map(function(p){var s=scr(p[0],p[1]);return s[0].toFixed(1)+','+s[1].toFixed(1)}).join(' ')}
function inView(s,m){m=m||0;return s[0]>=-m&&s[0]<=VW+m&&s[1]>=-m&&s[1]<=VH+m}
function crossAt(pts,axis,val){for(var i=1;i<pts.length;i++){var a=pts[i-1][axis],b=pts[i][axis];if((a-val)*(b-val)<=0&&a!==b){var t=(val-a)/(b-a),o=1-axis;return pts[i-1][o]+(pts[i][o]-pts[i-1][o])*t}}return null}
var GSTEPS=[10,5,2,1,.5,.25,.1,.05,.02,.01,.005,.002,.001,.0005];
function graticule(g0,g1){var st=GSTEPS[0];for(var i=0;i<GSTEPS.length;i++){st=GSTEPS[i];if(GSTEPS[i]*KX/V.mpp<90)break;if(i===GSTEPS.length-1)break}
  for(var j=0;j<GSTEPS.length;j++){if(GSTEPS[j]*KX/V.mpp>=90)st=GSTEPS[j]}
  var o='',dec=st>=1?0:st>=.1?1:st>=.01?2:st>=.001?3:4,x,y;
  for(var lo=Math.ceil(g0.lon/st)*st;lo<=g1.lon;lo+=st){x=scr(lo,0)[0];o+='<line class="m-grat" x1="'+x.toFixed(1)+'" y1="0" x2="'+x.toFixed(1)+'" y2="'+VH+'"/><text class="mlb mlb-s" x="'+(x+3).toFixed(1)+'" y="634">'+lo.toFixed(dec)+'°E</text>'}
  for(var la=Math.ceil(g0.lat/st)*st;la<=g1.lat;la+=st){y=scr(0,la)[1];o+='<line class="m-grat" x1="0" y1="'+y.toFixed(1)+'" x2="'+VW+'" y2="'+y.toFixed(1)+'"/><text class="mlb mlb-s" x="4" y="'+(y-3).toFixed(1)+'">'+la.toFixed(dec)+'°N</text>'}
  return o}
function mgrsGrid(g0,g1){var mt=mppTrue(),steps=[100,1000,10000,100000],st=100000,out='';for(var i=0;i<4;i++){if(steps[i]/mt>=70){st=steps[i];break}}
  var z0=Math.floor((g0.lon+180)/6)+1,z1=Math.floor((g1.lon+180)/6)+1;
  for(var z=z0;z<=z1;z++){var zl0=(z-1)*6-180,zl1=zl0+6,a=Math.max(g0.lon,zl0),b=Math.min(g1.lon,zl1);if(a>=b)continue;
    var p0=scr(zl0,g1.lat),p1=scr(zl1,g0.lat),cx0=Math.max(-10,p0[0]),cx1=Math.min(VW+10,p1[0]),id='zc'+z;
    var Emin=1e9,Emax=-1e9,Nmin=1e9,Nmax=-1e9;
    for(var i1=0;i1<=4;i1++)for(var j1=0;j1<=4;j1++){var u=utmFwd(g0.lat+(g1.lat-g0.lat)*j1/4,a+(b-a)*i1/4,z);Emin=Math.min(Emin,u.e);Emax=Math.max(Emax,u.e);Nmin=Math.min(Nmin,u.n);Nmax=Math.max(Nmax,u.n)}
    var e0=Math.floor(Emin/st)*st,e1=Math.ceil(Emax/st)*st,n0=Math.floor(Nmin/st)*st,n1=Math.ceil(Nmax/st)*st,lines='',lab='',e,n,k,pts,g,s;
    for(e=e0;e<=e1;e+=st){pts=[];for(k=0;k<=8;k++){g=utmInv(e,n0+(n1-n0)*k/8,z);pts.push(scr(g.lon,g.lat))}
      lines+='<polyline class="m-mg'+(e%100000===0?' mj':'')+'" points="'+pts.map(function(q){return q[0].toFixed(1)+','+q[1].toFixed(1)}).join(' ')+'"/>';
      if(st<100000){var x12=crossAt(pts,1,14);if(x12!==null&&x12>cx0+6&&x12<cx1-6){var dg=st===10000?1:st===1000?2:3;lab+='<text class="mlb mlb-s" x="'+x12.toFixed(1)+'" y="12" style="text-anchor:middle">'+String(Math.floor((e%100000)/st)).padStart(dg,'0')+'</text>'}}}
    for(n=n0;n<=n1;n+=st){pts=[];for(k=0;k<=8;k++){g=utmInv(e0+(e1-e0)*k/8,n,z);pts.push(scr(g.lon,g.lat))}
      lines+='<polyline class="m-mg'+(n%100000===0?' mj':'')+'" points="'+pts.map(function(q){return q[0].toFixed(1)+','+q[1].toFixed(1)}).join(' ')+'"/>';
      if(st<100000){var y8=crossAt(pts,0,cx0+14);if(y8!==null&&y8>20&&y8<VH-10){var dg2=st===10000?1:st===1000?2:3;lab+='<text class="mlb mlb-s" x="'+(cx0+4).toFixed(1)+'" y="'+(y8-3).toFixed(1)+'">'+String(Math.floor((n%100000)/st)).padStart(dg2,'0')+'</text>'}}}
    if(st===100000){for(e=e0;e<e1;e+=st)for(n=n0;n<n1;n+=st){g=utmInv(e+50000,n+50000,z);s=scr(g.lon,g.lat);if(inView(s,-30)&&s[0]>cx0&&s[0]<cx1)lab+='<text class="mlb mlb-q" x="'+s[0].toFixed(1)+'" y="'+(s[1]+8).toFixed(1)+'">'+sq100(z,e+50000,n+50000)+'</text>'}}
    var zc=(Math.max(cx0,0)+Math.min(cx1,VW))/2,bd=BANDS.charAt(Math.floor((g0.lat+g1.lat)/2+80)/8|0);
    out+='<clipPath id="'+id+'"><rect x="'+cx0.toFixed(1)+'" y="-10" width="'+Math.max(0,cx1-cx0).toFixed(1)+'" height="660"/></clipPath><g clip-path="url(#'+id+')">'+lines+lab+'</g>';
    var zb=scr(zl0,0)[0];if(zb>0&&zb<VW)out+='<line class="m-zone" x1="'+zb.toFixed(1)+'" y1="0" x2="'+zb.toFixed(1)+'" y2="'+VH+'"/>';
    out+='<text class="mlb mlb-z" x="'+zc.toFixed(1)+'" y="30">'+z+bd+'</text>'}
  return out}
function geography(g0,g1){var o='',mt=S.map,i;
  o+='<rect class="m-land" x="-5" y="-5" width="1010" height="650"/>';
  if(V.mpp<4)return o;
  CTRY.forEach(function(c){o+='<polygon class="m-ctry" points="'+pl(c.p)+'"/>'});
  o+='<polygon class="m-ira" points="'+pl(IRQ)+'"/>';
  if(mt==='terrain'){TERR.des.forEach(function(p){o+='<polygon class="t-des" points="'+pl(p)+'"/>'});TERR.mtn.forEach(function(p){o+='<polygon class="t-mtn" points="'+pl(p)+'"/>'});TERR.mar.forEach(function(p){o+='<polygon class="t-mar" points="'+pl(p)+'"/>'})}
  WATERS.forEach(function(p){o+='<polygon class="m-water" points="'+pl(p)+'"/>'});
  RIVERS.forEach(function(r){o+='<polyline class="m-river" points="'+pl(r)+'"/>'});
  CTRY.forEach(function(c){o+='<polygon class="m-bord" points="'+pl(c.p)+'"/>'});
  o+='<polygon class="m-ibord" points="'+pl(IRQ)+'"/>';
  return o}
function labelsGeo(){var o='',m=V.mpp;if(m<4)return o;
  if(m>350){CTRY.forEach(function(c){var s=scr(c.l[0],c.l[1]);if(inView(s,0))o+='<text class="mlb mlb-c" x="'+s[0].toFixed(1)+'" y="'+s[1].toFixed(1)+'">'+c.n+'</text>'});var si=scr(43.4,32.4);o+='<text class="mlb mlb-c mlb-i" x="'+si[0].toFixed(1)+'" y="'+si[1].toFixed(1)+'">العراق</text>'}
  if(m>=3){var maxr=m>900?1:m>350?2:m>40?3:0;CITIES.forEach(function(c){if(c[3]>maxr)return;var s=scr(c[1],c[2]);if(!inView(s,0))return;o+='<circle class="m-city" cx="'+s[0].toFixed(1)+'" cy="'+s[1].toFixed(1)+'" r="'+(c[3]===1?4:3)+'"/><text class="mlb mlb-t" x="'+(s[0]+7).toFixed(1)+'" y="'+(s[1]+4).toFixed(1)+'">'+c[0]+'</text>'})}
  return o}
function niceLen(){var mt=mppTrue(),opts=[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000,100000,200000,500000],t=140*mt,m=opts[0];opts.forEach(function(x){if(x<=t*1.3)m=x});return {m:m,px:m/mt}}
function mapBody(ex){var g0=sc2geo(0,VH),g1=sc2geo(VW,0),h='',mp=mppTrue(),i;
  h+='<defs><marker id="arE" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--rr)"/></marker></defs>';
  if(!tilesOn())h+=geography(g0,g1);
  if(P.img&&P.img.href){var im=P.img,pc=proj(im.lon,im.lat),f=1/Math.cos(im.lat*R),pw=im.w*f/V.mpp,ph=im.h*f/V.mpp,ix=CX+(pc.x-V.x)/V.mpp-pw/2,iy=CY-(pc.y-V.y)/V.mpp-ph/2;h+='<image href="'+im.href+'" x="'+ix.toFixed(1)+'" y="'+iy.toFixed(1)+'" width="'+pw.toFixed(1)+'" height="'+ph.toFixed(1)+'" preserveAspectRatio="none" opacity="'+(im.op==null?1:im.op)+'"/>'}
  h+=layersSvg(ex);h+=obstSvg(ex);
  if(S.grid==='mgrs')h+=mgrsGrid(g0,g1);else if(S.grid==='ll')h+=graticule(g0,g1);
  if(!tilesOn())h+=labelsGeo();
  if(P.perim.length>=3){h+='<polygon class="perim'+(selPerim&&!ex?' selR':'')+'" points="'+pl(P.perim)+'"/>';if(!ex)h+='<polygon data-perim="1" class="hit" points="'+pl(P.perim)+'"/>'}
  P.units.forEach(function(u){if(TYPES[u.type].range){var s=scr(u.lon,u.lat);h+='<circle class="rng'+(u.type==='cam'?' cam':'')+'" cx="'+s[0].toFixed(1)+'" cy="'+s[1].toFixed(1)+'" r="'+(u.range/mp).toFixed(1)+'"/>'}});
  P.routes.forEach(function(r){h+='<polyline class="route '+r.type+(!ex&&r.id===selRoute?' selR':'')+'" points="'+pl(r.pts)+'"'+(r.type==='evac'||r.type==='thr'?' marker-end="url(#arE)"':'')+'/>';if(!ex)h+='<polyline data-route="'+r.id+'" class="hit" points="'+pl(r.pts)+'"/>'});
  if(showGaps&&!ex)coverage().gaps.forEach(function(p){var s=scr(p.lon,p.lat);h+='<circle class="gap" cx="'+s[0].toFixed(1)+'" cy="'+s[1].toFixed(1)+'" r="7"/>'});
  var sc=scenOpen&&getScen(scenOpen);
  if(sc&&P.incident&&!ex){var ic=scr(P.incident.lon,P.incident.lat);responders(sc).forEach(function(r){if(!r.u)return;var s=scr(r.u.lon,r.u.lat);h+='<line class="resp" style="stroke:var(--'+r.t+')" x1="'+s[0].toFixed(1)+'" y1="'+s[1].toFixed(1)+'" x2="'+ic[0].toFixed(1)+'" y2="'+ic[1].toFixed(1)+'"/>';if(r.eta!==null)h+='<text class="etat" x="'+((s[0]+ic[0])/2).toFixed(1)+'" y="'+((s[1]+ic[1])/2-4).toFixed(1)+'">'+fmt(r.eta)+'</text>'})}
  var showL=V.mpp<30;
  P.units.forEach(function(u){var s=scr(u.lon,u.lat);if(!inView(s,40))return;h+='<g class="u" data-id="'+u.id+'" transform="translate('+s[0].toFixed(1)+' '+s[1].toFixed(1)+')"><circle r="22" fill="transparent"/>'+(!ex&&u.id===selId?'<circle r="23" class="sel"/>':'')+glyph(u.type)+((showL||(!ex&&u.id===selId))?'<text y="31" class="lbl">'+esc(u.label)+'</text>':'')+'</g>'});
  P.reports.forEach(function(r,i){var s=scr(r.lon,r.lat);if(!inView(s,40))return;h+='<g class="u" data-rep="'+r.id+'" transform="translate('+s[0].toFixed(1)+' '+s[1].toFixed(1)+')"><circle r="22" fill="transparent"/>'+(!ex&&r.id===selRep?'<circle r="23" class="sel"/>':'')+'<g style="--rep:var(--p-'+r.prio+')">'+glyph('rep')+'</g><text y="-18" class="lbl" style="font-size:12px">'+(i+1)+'</text><text y="31" class="lbl">'+esc(r.title)+'</text></g>'});
  if(P.incident){var ip=scr(P.incident.lon,P.incident.lat);h+='<g class="u" data-id="incident" transform="translate('+ip[0].toFixed(1)+' '+ip[1].toFixed(1)+')">'+(ex?'':'<circle r="24" class="pulse"/>')+'<circle r="12" class="incdot"/><path d="M-4.5 -4.5L4.5 4.5M4.5 -4.5L-4.5 4.5" class="whs" stroke-width="3" stroke-linecap="round"/><text y="36" class="lbl">موقع الحادث</text></g>'}
  if(!ex&&selPerim)P.perim.forEach(function(a,i){var q=scr(a[0],a[1]);h+='<circle class="vtx" data-vtx="'+i+'" cx="'+q[0].toFixed(1)+'" cy="'+q[1].toFixed(1)+'" r="8"/>'});
  if(!ex&&selRoute){var rr0=P.routes.filter(function(x){return x.id===selRoute})[0];if(rr0)rr0.pts.forEach(function(a,i){var q=scr(a[0],a[1]);h+='<circle class="vtx" data-rv="'+i+'" cx="'+q[0].toFixed(1)+'" cy="'+q[1].toFixed(1)+'" r="8"/>'})}
  if(draft.length&&!ex){var ds=draft.map(function(p){return scr(p[0],p[1])});var pts=ds.map(function(s){return s[0].toFixed(1)+','+s[1].toFixed(1)}).join(' ');
    h+=((tool.k==='perim'||tool.k==='obst')&&ds.length>2?'<polygon class="draft" points="'+pts+'" style="fill:var(--warn);fill-opacity:.08"/>':'<polyline class="draft" points="'+pts+'"/>');ds.forEach(function(s){h+='<circle class="dpt" cx="'+s[0].toFixed(1)+'" cy="'+s[1].toFixed(1)+'" r="5"/>'})}
  h+=simSvg(ex);if(TR.hidPts&&!ex)TR.hidPts.forEach(function(p){var s=scr(p.lon,p.lat);h+='<circle class="gap" cx="'+s[0].toFixed(1)+'" cy="'+s[1].toFixed(1)+'" r="7"/>'});
  var sl=niceLen();h+='<g transform="translate(24 616)"><rect x="-8" y="-32" width="'+(sl.px+16).toFixed(1)+'" height="42" rx="6" class="m-sbbg"/><path class="scale" d="M0 -8V0H'+sl.px.toFixed(1)+'V-8"/><text class="lbl" x="'+(sl.px/2).toFixed(1)+'" y="-14" style="font-size:12px">'+fmtD(sl.m)+'</text></g>';
  h+='<g transform="translate(962 52)"><circle r="24" class="m-sbbg"/><path d="M0 -17L7 8L0 3L-7 8Z" class="m-north"/><text class="lbl" y="-20" style="font-size:12px">N</text></g>';
  return h}
function responders(sc){if(!P.incident)return [];var res=[];
  Object.keys(sc.respond).forEach(function(t){if(!TYPES[t])return;var list=unitsOf(t).map(function(u){return {u:u,d:dm(u,P.incident)}}).sort(function(a,b){return a.d-b.d}).slice(0,sc.respond[t]);
    if(!list.length)res.push({t:t,missing:true});list.forEach(function(r){res.push({t:t,u:r.u,d:r.d,eta:etaSec(r.u,P.incident)})})});return res}
function renderBoard(){}
var lastPtr=null;
function updateReadout(){var g=lastPtr||sc2geo(CX,CY),el=$('#readout');if(!el)return;
  el.innerHTML='<span class="ro">'+(lastPtr?'المؤشر':'مركز الخريطة')+'</span><b dir="ltr">'+fmtLL(g)+'</b><span class="ro">MGRS</span><b dir="ltr">'+mgrs(g.lat,g.lon,V.mpp<3?5:V.mpp<30?4:V.mpp<300?3:2)+'</b><span class="ro">عرض الشاشة</span><b>'+fmtD(mppTrue()*1000)+'</b>'}
