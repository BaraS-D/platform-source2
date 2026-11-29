/* ===== v6: natural obstacles, elevation, line of sight, 3D relief ===== */
var TR={elev:false,eo:null,busy:false,failKey:'',vs:null,cov:null,msg:''};
var ELEV={tiles:{},wait:{}};
function elevBase(z,x,y){return (MODE==='server'?'/api/elev/'+z+'/'+x+'/'+y:'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+z+'/'+x+'/'+y+'.png')}
function tkey(z,x,y){return z+'/'+x+'/'+y}
function tileXY(lon,lat,z){var n=Math.pow(2,z),la=lat*Math.PI/180;return {x:(lon+180)/360*n,y:(1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*n}}
function loadTile(z,x,y){var k=tkey(z,x,y);if(k in ELEV.tiles)return Promise.resolve(ELEV.tiles[k]);if(ELEV.wait[k])return ELEV.wait[k];
 ELEV.wait[k]=new Promise(function(res){var im=new Image();im.crossOrigin='anonymous';var to=setTimeout(function(){im.src='';fin(null)},15000);function fin(v){clearTimeout(to);ELEV.tiles[k]=v;delete ELEV.wait[k];res(v)}
  im.onload=function(){try{var c=document.createElement('canvas');c.width=c.height=256;var cx=c.getContext('2d');cx.drawImage(im,0,0);var d=cx.getImageData(0,0,256,256).data,a=new Float32Array(65536);for(var i=0;i<65536;i++)a[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;fin(a)}catch(e){fin(null)}};
  im.onerror=function(){fin(null)};im.src=elevBase(z,x,y)});return ELEV.wait[k]}
function demZoom(mpp,lat){return clamp(Math.round(Math.log(156543*Math.cos(lat*Math.PI/180)/Math.max(.5,mpp))/Math.LN2),5,14)}
function loadArea(g0,g1,z){var a=tileXY(g0.lon,g1.lat,z),b=tileXY(g1.lon,g0.lat,z),x0=Math.floor(a.x),x1=Math.floor(b.x),y0=Math.floor(a.y),y1=Math.floor(b.y);
 while((x1-x0+1)*(y1-y0+1)>36&&z>4){z--;a=tileXY(g0.lon,g1.lat,z);b=tileXY(g1.lon,g0.lat,z);x0=Math.floor(a.x);x1=Math.floor(b.x);y0=Math.floor(a.y);y1=Math.floor(b.y)}
 var ps=[];for(var x=x0;x<=x1;x++)for(var y=y0;y<=y1;y++)ps.push(loadTile(z,x,y));return Promise.all(ps).then(function(r){return {z:z,ok:r.every(function(t){return t})&&r.length>0}})}
function elevAt(lon,lat,z){var t=tileXY(lon,lat,z),tx=Math.floor(t.x),ty=Math.floor(t.y),d=ELEV.tiles[tkey(z,tx,ty)];if(!d)return null;var px=(t.x-tx)*255,py=(t.y-ty)*255,x0=Math.floor(px),y0=Math.floor(py),x1=Math.min(255,x0+1),y1=Math.min(255,y0+1),fx=px-x0,fy=py-y0;
 var a=d[y0*256+x0],b=d[y0*256+x1],c=d[y1*256+x0],e=d[y1*256+x1];return a*(1-fx)*(1-fy)+b*fx*(1-fy)+c*(1-fx)*fy+e*fx*fy}
function boundsOf(c,r){var a=offGeo(c,-r,-r),b=offGeo(c,r,r);return [{lon:a.lon,lat:a.lat},{lon:b.lon,lat:b.lat}]}
var HYP=[[0,[46,125,79]],[.25,[139,184,106]],[.5,[227,210,122]],[.75,[176,138,90]],[1,[244,241,234]]];
function hyp(t){t=clamp(t,0,1);for(var i=1;i<HYP.length;i++)if(t<=HYP[i][0]){var a=HYP[i-1],b=HYP[i],f=(t-a[0])/(b[0]-a[0]);return [0,1,2].map(function(k){return Math.round(a[1][k]+(b[1][k]-a[1][k])*f)})}return HYP[HYP.length-1][1]}
/* ---- obstacles ---- */
function obstSvg(ex){var h='';(P.obst||[]).forEach(function(o){if(!OB[o.k])return;var c=OB[o.k].col,cc=cenOf(o.pts),s=scr(cc[0],cc[1]);
  h+='<polygon points="'+pl(o.pts)+'" style="fill:'+c+';fill-opacity:.32;stroke:'+c+';stroke-width:2;stroke-dasharray:2 4;pointer-events:none"/>';
  if(!ex)h+='<polygon data-obst="'+o.id+'" class="hit" points="'+pl(o.pts)+'"/>';
  if(inView(s,0))h+='<text class="lbl" x="'+s[0].toFixed(1)+'" y="'+s[1].toFixed(1)+'" style="font-size:12px;pointer-events:none">'+esc(o.name||OB[o.k].ar)+'</text>'});
 if(TR.elev&&TR.eo&&!ex){var e=TR.eo,w=e.vw*e.mpp/V.mpp,hh=e.vh*e.mpp/V.mpp,x=CX+(e.x-V.x)/V.mpp-w/2,y=CY-(e.y-V.y)/V.mpp-hh/2;h='<image href="'+e.url+'" x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+hh.toFixed(1)+'" preserveAspectRatio="none" opacity=".62" style="pointer-events:none"/>'+h}
 if(TR.elev&&!ex)elevMaybe();
 if(TR.vs&&!ex)h+=vsSvg();
 return h}
function cenOf(p){var x=0,y=0;p.forEach(function(a){x+=a[0];y+=a[1]});return [x/p.length,y/p.length]}
/* ---- elevation overlay (relief colours + hillshade) ---- */
var eoT=0;
function elevMaybe(){if(TR.busy)return;var e=TR.eo,key=Math.round(V.x/V.mpp/50)+'|'+Math.round(V.y/V.mpp/50)+'|'+V.mpp.toFixed(2);
 var stale=!e||V.mpp/e.mpp>1.45||e.mpp/V.mpp>1.45||Math.abs(e.x-V.x)/V.mpp>VW*.38||Math.abs(e.y-V.y)/V.mpp>VH*.36;if(!stale||TR.failKey===key)return;
 clearTimeout(eoT);eoT=setTimeout(function(){elevBuild(key)},350)}
function elevBuild(key){if(TR.busy||!TR.elev)return;TR.busy=true;var g0=sc2geo(0,VH),g1=sc2geo(VW,0),cx=V.x,cy=V.y,mpp=V.mpp,c=sc2geo(CX,CY),z=demZoom(mpp*4,c.lat);TR.msg='جارٍ تحميل الارتفاعات…';
 loadArea(g0,g1,z).then(function(r){TR.busy=false;if(!r.ok){TR.failKey=key;TR.msg='تعذّر تحميل بيانات الارتفاع (يلزم اتصال بالإنترنت).';renderPanel();return}
  var W=Math.ceil(VW/4),H=Math.ceil(VH/4),hs=[],mn=1e9,mx=-1e9;for(var j=0;j<H;j++)for(var i=0;i<W;i++){var g=sc2geo(i*4+2,j*4+2),h0=elevAt(g.lon,g.lat,r.z);hs.push(h0);if(h0!==null){mn=Math.min(mn,h0);mx=Math.max(mx,h0)}}
  if(mn>=mx){mx=mn+1}var cv=document.createElement('canvas');cv.width=W;cv.height=H;var cx2=cv.getContext('2d'),im=cx2.createImageData(W,H),cell=4*mpp;
  for(var jj=0;jj<H;jj++)for(var ii=0;ii<W;ii++){var h1=hs[jj*W+ii];var o=(jj*W+ii)*4;if(h1===null){im.data[o+3]=0;continue}
   var hl=hs[jj*W+Math.max(0,ii-1)],hr=hs[jj*W+Math.min(W-1,ii+1)],hu=hs[Math.max(0,jj-1)*W+ii],hd=hs[Math.min(H-1,jj+1)*W+ii];if(hl===null)hl=h1;if(hr===null)hr=h1;if(hu===null)hu=h1;if(hd===null)hd=h1;
   var dx=(hr-hl)/(2*cell),dy=(hd-hu)/(2*cell),sh=clamp(.75+(-dx*.7-dy*.7)*3.2,.35,1.25),col=hyp((h1-mn)/(mx-mn));im.data[o]=clamp(col[0]*sh,0,255);im.data[o+1]=clamp(col[1]*sh,0,255);im.data[o+2]=clamp(col[2]*sh,0,255);im.data[o+3]=255}
  cx2.putImageData(im,0,0);TR.eo={x:cx,y:cy,mpp:mpp,vw:W*4,vh:H*4,url:cv.toDataURL('image/png'),mn:Math.round(mn),mx:Math.round(mx)};TR.msg='';renderBoard();renderPanel()})}
/* ---- line of sight ---- */
function obsH(u){return u.type==='cam'?6:2.5}
function visible(u,hO,p,z,n,hT0){var hT=hT0;n=Math.max(6,n);for(var i=1;i<n;i++){var f=i/n,e=elevAt(u.lon+(p.lon-u.lon)*f,u.lat+(p.lat-u.lat)*f,z);if(e===null)return null;if(e>hO+(hT-hO)*f+.5)return false}return true}
function viewshed(u){var r=u.range||300,b=boundsOf(u,r*1.05),z=demZoom(r/40,u.lat);TR.msg='جارٍ تحليل الرؤية…';renderPanel();
 return loadArea(b[0],b[1],z).then(function(res){if(!res.ok){TR.msg='تعذّر تحميل بيانات الارتفاع (يلزم اتصال بالإنترنت).';renderPanel();return}
  var N=36,cs=2*r/N,o0=elevAt(u.lon,u.lat,res.z),cells=[],vis=0,tot=0;if(o0===null){TR.msg='لا توجد بيانات ارتفاع عند هذا العنصر.';renderPanel();return}var hO=o0+obsH(u);
  for(var j=0;j<N;j++)for(var i=0;i<N;i++){var e=-r+(i+.5)*cs,n=-r+(j+.5)*cs;if(Math.hypot(e,n)>r)continue;var g=offGeo(u,e,n),t=elevAt(g.lon,g.lat,res.z);if(t===null)continue;var v=visible(u,hO,g,res.z,Math.round(Math.hypot(e,n)/(r/24)),t+1.7);tot++;if(v)vis++;cells.push([g.lon,g.lat,v?1:0])}
  TR.vs={id:u.id,label:u.label,cells:cells,cs:cs,pct:tot?Math.round(vis/tot*100):0,h:Math.round(o0)};TR.msg='';renderBoard();renderPanel()})}
function vsSvg(){var v=TR.vs,h='',px=Math.max(2,v.cs/mppTrue()*1.04);v.cells.forEach(function(c){var s=scr(c[0],c[1]);if(!inView(s,10))return;h+='<rect x="'+(s[0]-px/2).toFixed(1)+'" y="'+(s[1]-px/2).toFixed(1)+'" width="'+px.toFixed(1)+'" height="'+px.toFixed(1)+'" style="fill:'+(c[2]?'#1a7f4b':'#b42318')+';fill-opacity:'+(c[2]?.18:.42)+';pointer-events:none"/>'});return h}
function covTerrain(){var obs=observers();if(P.perim.length<3||!obs.length){TR.msg='يلزم حدود ومراقب أو كاميرا واحدة على الأقل.';renderPanel();return}
 var mr=Math.max.apply(null,obs.map(function(o){return o.range})),pts=perimPoints(clamp(perimLenM()/150,20,5000)),mnLo=1e9,mxLo=-1e9,mnLa=1e9,mxLa=-1e9;P.perim.forEach(function(a){mnLo=Math.min(mnLo,a[0]);mxLo=Math.max(mxLo,a[0]);mnLa=Math.min(mnLa,a[1]);mxLa=Math.max(mxLa,a[1])});
 var c0={lon:(mnLo+mxLo)/2,lat:(mnLa+mxLa)/2},ext=Math.max(dm({lon:mnLo,lat:c0.lat},{lon:mxLo,lat:c0.lat}),dm({lon:c0.lon,lat:mnLa},{lon:c0.lon,lat:mxLa}))/2+mr*1.1,b=boundsOf(c0,ext),z=demZoom(ext/60,c0.lat);TR.msg='جارٍ فحص التغطية مع التضاريس…';renderPanel();
 loadArea(b[0],b[1],z).then(function(res){if(!res.ok){TR.msg='تعذّر تحميل بيانات الارتفاع (يلزم اتصال بالإنترنت).';renderPanel();return}
  var hid=[],seen=0,tot=pts.length;pts.forEach(function(p){var ok=false,blocked=false;for(var i=0;i<obs.length&&!ok;i++){var o=obs[i];if(dm(o,p)>o.range)continue;var o0=elevAt(o.lon,o.lat,res.z),t=elevAt(p.lon,p.lat,res.z);if(o0===null||t===null){ok=true;break}var v=visible(o,o0+obsH(o),p,res.z,Math.round(dm(o,p)/25),t+1.7);if(v||v===null)ok=true;else blocked=true}
   if(ok)seen++;else hid.push({p:p,blocked:blocked})});
  var flat=coverage().pct,cb=hid.filter(function(h){return h.blocked}).length;TR.cov={pct:tot?Math.round(seen/tot*100):0,flat:flat,blocked:cb,hid:hid.map(function(h){return h.p})};TR.msg='';showGaps=false;TR.hidPts=null;renderBoard();renderPanel()})}
/* ---- 3D relief ---- */
var V3={on:false,yaw:0,pitch:52,zoom:1,ex:2,g:null,N:0};
function open3d(){var m=$('#v3d');if(!m){m=document.createElement('div');m.id='v3d';m.className='v3d';document.body.appendChild(m)}m.hidden=false;
 m.innerHTML='<div class="v3bar"><b>عرض ثلاثي الأبعاد للتضاريس</b><span id="v3msg" class="note">جارٍ تحميل الارتفاعات…</span><span style="flex:1"></span><label>التضخيم الرأسي <select id="v3ex"><option>1</option><option selected>2</option><option>3</option><option>5</option></select></label><button class="btn" data-act="v3reset">إعادة الضبط</button><button class="btn primary" data-act="v3close">إغلاق</button></div><canvas id="v3c"></canvas><div class="v3hint">اسحب للتدوير والإمالة، العجلة للتقريب. الرموز والمسارات تُرسم فوق التضاريس.</div>';
 var g0=sc2geo(0,VH),g1=sc2geo(VW,0),c=sc2geo(CX,CY),z=demZoom(V.mpp*5,c.lat);V3.on=true;V3.yaw=0;V3.pitch=52;V3.zoom=1;V3.g=null;
 loadArea(g0,g1,z).then(function(r){if(!V3.on)return;var msg=$('#v3msg');if(!r.ok){if(msg)msg.textContent='تعذّر تحميل بيانات الارتفاع (يلزم اتصال بالإنترنت).';return}
  var N=100,W=dm({lon:g0.lon,lat:c.lat},{lon:g1.lon,lat:c.lat}),H=dm({lon:c.lon,lat:g0.lat},{lon:c.lon,lat:g1.lat}),hs=[],mn=1e9,mx=-1e9;
  for(var j=0;j<=N;j++)for(var i=0;i<=N;i++){var lon=g0.lon+(g1.lon-g0.lon)*i/N,lat=g1.lat+(g0.lat-g1.lat)*j/N,h=elevAt(lon,lat,r.z);if(h===null)h=NaN;hs.push(h);if(h===h){mn=Math.min(mn,h);mx=Math.max(mx,h)}}
  if(!(mn<=mx)){if(msg)msg.textContent='لا توجد بيانات ارتفاع لهذه المنطقة.';return}hs=hs.map(function(h){return h===h?h:mn});hs=smooth3(hs,N);
  var ob=hs.map(function(h,k){var i=k%(N+1),j=Math.floor(k/(N+1));var g={lon:g0.lon+(g1.lon-g0.lon)*i/N,lat:g1.lat+(g0.lat-g1.lat)*j/N},kk=null;(P.obst||[]).forEach(function(o){if(OB[o.k]&&inPoly(g,o.pts))kk=o.k});return kk});
  V3.g={N:N,W:W,H:H,hs:hs,mn:mn,mx:mx,g0:g0,g1:g1,ob:ob,z:r.z};if(msg)msg.textContent='ارتفاع '+Math.round(mn)+' إلى '+Math.round(mx)+' م — عرض المنطقة '+fmtD(W);draw3d()})}
function p3(lon,lat,h,cx,cy,sc,s,co,hm){var G=V3.g,x=(lon-(G.g0.lon+G.g1.lon)/2)/(G.g1.lon-G.g0.lon)*G.W,y=(lat-(G.g0.lat+G.g1.lat)/2)/(G.g1.lat-G.g0.lat)*G.H*-1*-1,z=(h-G.mn)*V3.ex;
 var xr=x*co-y*s,yr=x*s+y*co,sp=Math.sin(V3.pitch*Math.PI/180),cp=Math.cos(V3.pitch*Math.PI/180);return {x:cx+xr*sc,y:cy-(yr*sp+z*cp)*sc,d:yr*cp-z*sp}}
function smooth3(hs,N){var o=hs.slice(),W=N+1;for(var j=0;j<=N;j++)for(var i=0;i<=N;i++){var t=0,c=0;for(var dj=-1;dj<=1;dj++)for(var di=-1;di<=1;di++){var ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>N||jj>N)continue;var w=(di===0&&dj===0)?4:(di===0||dj===0)?2:1;t+=hs[jj*W+ii]*w;c+=w}o[j*W+i]=t/c}return o}
function hAt(lon,lat){var G=V3.g,N=G.N,fi=clamp((lon-G.g0.lon)/(G.g1.lon-G.g0.lon)*N,0,N),fj=clamp((lat-G.g1.lat)/(G.g0.lat-G.g1.lat)*N,0,N),i0=Math.min(N-1,Math.floor(fi)),j0=Math.min(N-1,Math.floor(fj)),u=fi-i0,v=fj-j0,W=N+1,h=G.hs;return h[j0*W+i0]*(1-u)*(1-v)+h[j0*W+i0+1]*u*(1-v)+h[(j0+1)*W+i0]*(1-u)*v+h[(j0+1)*W+i0+1]*u*v}
function draw3d(){var G=V3.g,cv=$('#v3c');if(!G||!cv)return;var w=cv.clientWidth,hh=cv.clientHeight;if(cv.width!==w)cv.width=w;if(cv.height!==hh)cv.height=hh;var x=cv.getContext('2d');x.fillStyle='#10202b';x.fillRect(0,0,w,hh);
 var yaw=V3.yaw*Math.PI/180,s=Math.sin(yaw),co=Math.cos(yaw),sc=Math.min(w/(G.W*1.25),hh/(G.H*1.0))*V3.zoom,cx=w/2,cy=hh*.58,N=G.N,cells=[];
 var P0=[];for(var j=0;j<=N;j++)for(var i=0;i<=N;i++){var lon=G.g0.lon+(G.g1.lon-G.g0.lon)*i/N,lat=G.g1.lat+(G.g0.lat-G.g1.lat)*j/N;P0.push(p3(lon,lat,G.hs[j*(N+1)+i],cx,cy,sc,s,co))}
 for(var j2=0;j2<N;j2++)for(var i2=0;i2<N;i2++){var a=P0[j2*(N+1)+i2],b=P0[j2*(N+1)+i2+1],c=P0[(j2+1)*(N+1)+i2+1],d=P0[(j2+1)*(N+1)+i2];cells.push([(a.d+b.d+c.d+d.d)/4,i2,j2,a,b,c,d])}
 cells.sort(function(p,q){return q[0]-p[0]});var cell=G.W/N;
 cells.forEach(function(q){var i=q[1],j=q[2],h0=G.hs[j*(N+1)+i],hr=G.hs[j*(N+1)+i+1],hd=G.hs[(j+1)*(N+1)+i],dx=(hr-h0)/cell,dy=(hd-h0)/cell,rot=yaw,lx=Math.cos(rot)*-.7+Math.sin(rot)*.7,ly=Math.sin(rot)*.7+Math.cos(rot)*.7,sh=clamp(.78+(dx*(-lx)+dy*(-ly))*4,.4,1.25),col=hyp((h0-G.mn)/Math.max(1,G.mx-G.mn)),k=G.ob[j*(N+1)+i];
  if(k){var oc=OB[k].col,r=parseInt(oc.slice(1,3),16),g=parseInt(oc.slice(3,5),16),bl=parseInt(oc.slice(5,7),16);col=[col[0]*.45+r*.55,col[1]*.45+g*.55,col[2]*.45+bl*.55]}
  var f='rgb('+Math.round(clamp(col[0]*sh,0,255))+','+Math.round(clamp(col[1]*sh,0,255))+','+Math.round(clamp(col[2]*sh,0,255))+')';x.fillStyle=f;x.strokeStyle=f;x.lineWidth=.7;x.beginPath();x.moveTo(q[3].x,q[3].y);x.lineTo(q[4].x,q[4].y);x.lineTo(q[5].x,q[5].y);x.lineTo(q[6].x,q[6].y);x.closePath();x.fill();x.stroke()});
 function pp(lon,lat,up){return p3(lon,lat,hAt(lon,lat)+(up||0),cx,cy,sc,s,co)}
 function line(pts,col,wd,dash){x.strokeStyle=col;x.lineWidth=wd;x.setLineDash(dash||[]);x.beginPath();pts.forEach(function(a,i){var q=pp(a[0],a[1],3);i?x.lineTo(q.x,q.y):x.moveTo(q.x,q.y)});x.stroke();x.setLineDash([])}
 if(P.perim.length>2)line(P.perim.concat([P.perim[0]]),'#ffd54a',2.5,[8,5]);
 P.routes.forEach(function(r){line(r.pts,r.type==='thr'?'#ff4d4f':r.type==='evac'?'#ff9f43':'#4aa3ff',3,[8,5])});
 var cs=getComputedStyle(document.documentElement);x.font='600 12px sans-serif';x.textAlign='center';var placed=[];function lab(txt,px,py){if(!txt)return;var tw=x.measureText(txt).width+6,y0=py,k=0;while(k<8&&placed.some(function(r){return Math.abs(r.x-px)<(r.w+tw)/2&&Math.abs(r.y-y0)<14}))y0-=14,k++;placed.push({x:px,y:y0,w:tw});x.lineWidth=3;x.strokeStyle='rgba(16,32,43,.85)';x.strokeText(txt,px,y0);x.fillStyle='#fff';x.fillText(txt,px,y0)}
 P.units.forEach(function(u){var b=pp(u.lon,u.lat,0),t=pp(u.lon,u.lat,28/Math.max(.5,sc*3));var col=(cs.getPropertyValue('--'+u.type)||'').trim()||'#4aa3ff';x.strokeStyle='#fff';x.lineWidth=1.5;x.beginPath();x.moveTo(b.x,b.y);x.lineTo(t.x,t.y-14);x.stroke();x.fillStyle=col;x.beginPath();x.arc(t.x,t.y-14,6,0,7);x.fill();x.strokeStyle='#fff';x.stroke();lab(u.label||'',t.x,t.y-24)});
 (P.obst||[]).forEach(function(o){var c=cenOf(o.pts),q=pp(c[0],c[1],6);lab(o.name||OB[o.k].ar,q.x,q.y)});
 x.textAlign='start'}
var v3d=null;window.addEventListener('resize',function(){if(V3.on&&V3.g)draw3d()});
document.addEventListener('pointerdown',function(e){if(e.target.id==='v3c'){v3d={x:e.clientX,y:e.clientY,yaw:V3.yaw,p:V3.pitch};e.target.setPointerCapture(e.pointerId)}});
document.addEventListener('pointermove',function(e){if(v3d&&V3.g){V3.yaw=v3d.yaw+(e.clientX-v3d.x)*.4;V3.pitch=clamp(v3d.p-(e.clientY-v3d.y)*.3,12,88);requestAnimationFrame(draw3d)}});
document.addEventListener('pointerup',function(){v3d=null});
document.addEventListener('wheel',function(e){if(e.target.id==='v3c'){e.preventDefault();V3.zoom=clamp(V3.zoom*(e.deltaY<0?1.12:1/1.12),.4,6);if(V3.g)draw3d()}},{passive:false});
document.addEventListener('change',function(e){if(e.target.id==='v3ex'){V3.ex=parseFloat(e.target.value)||2;if(V3.g)draw3d()}});
window.addEventListener('resize',function(){if(V3.on&&V3.g)draw3d()});
/* ---- pane ---- */
PANES.terr=function(){var h='<div class="card"><h3>العوائق الطبيعية</h3><p class="note">ارسم منطقة العائق على الخريطة بالضغط على نقاطها ثم «إنهاء». تبطّئ تقدّم الخصم بالمحاكاة وتظهر على العرض الثلاثي الأبعاد.</p><div class="obk">';
 Object.keys(OB).forEach(function(k){h+='<button class="btn" data-act="tool" data-k="obst" data-t="'+k+'" style="border-inline-start:6px solid '+OB[k].col+'">'+OB[k].ar+'</button>'});h+='</div>';
 var L=P.obst||[];if(L.length){h+='<table class="tbl">';L.forEach(function(o){h+='<tr><td><input data-xf="ob|'+o.id+'|name" value="'+esc(o.name||OB[o.k].ar)+'"></td><td>'+(OB[o.k]?OB[o.k].ar:'')+'</td><td><button class="btn danger" data-act="obdel" data-id="'+o.id+'">حذف</button></td></tr>'});h+='</table>'}else h+='<p class="note">ما رسمت عوائق بعد.</p>';h+='</div>';
 h+='<div class="card"><h3>الارتفاعات والرؤية</h3><p class="note">تستخدم بيانات ارتفاع عالمية مفتوحة (Terrarium)، وتحتاج اتصالاً بالإنترنت.</p><div class="row"><button class="btn'+(TR.elev?' primary':'')+'" data-act="elevtog">'+(TR.elev?'إخفاء طبقة الارتفاعات':'إظهار طبقة الارتفاعات')+'</button><button class="btn primary" data-act="v3open">عرض ثلاثي الأبعاد</button></div>';
 if(TR.elev&&TR.eo)h+='<p class="note">أخفض نقطة بالشاشة '+TR.eo.mn+' م، وأعلاها '+TR.eo.mx+' م. الألوان نسبية للمنظر الحالي.</p>';
 var u=selUnit(),ob=u&&TYPES[u.type]&&TYPES[u.type].range;
 h+='<div class="row"><button class="btn" data-act="vsrun"'+'>تحليل الرؤية'+(ob?' لـ «'+esc(u.label)+'»':' (حدّد مراقباً أو كاميرا)')+'</button>'+(TR.vs?'<button class="btn" data-act="vsclr">مسح</button>':'')+'</div>';
 if(TR.vs)h+='<p class="note">«'+esc(TR.vs.label)+'» (ارتفاع '+TR.vs.h+' م) يرى '+TR.vs.pct+'% من مداه. الأحمر = أرض ميتة مخفية عن العنصر.</p>';
 h+='<div class="row"><button class="btn" data-act="covt">فحص التغطية مع التضاريس</button></div>';
 if(TR.cov)h+='<div class="card"><b>تغطية الحدود: '+TR.cov.pct+'% مع التضاريس</b><p class="note">بدون التضاريس كانت '+TR.cov.flat+'%. '+(TR.cov.blocked?TR.cov.blocked+' نقطة على الحدود داخل المدى لكن تحجبها التضاريس.':'لا نقاط محجوبة بالتضاريس.')+'</p><div class="row"><button class="btn" data-act="covshow">إظهار النقاط المكشوفة</button></div></div>';
 if(TR.msg)h+='<p class="note"><b>'+esc(TR.msg)+'</b></p>';
 return h+'</div>'};
var _act4=act;
act=function(a,d){switch(a){
 case 'obdel':snap();P.obst=(P.obst||[]).filter(function(x){return x.id!==d.id});save();renderAll();return;
 case 'elevtog':TR.elev=!TR.elev;if(!TR.elev)TR.msg='';TR.failKey='';renderPanel();renderBoard();return;
 case 'vsrun':var u=selUnit();if(!u||!TYPES[u.type].range){toast('حدّد مراقباً أو كاميرا على الخريطة أول (من تبويب «التوزيع»).');return}viewshed(u);return;
 case 'vsclr':TR.vs=null;renderPanel();renderBoard();return;
 case 'covt':covTerrain();return;
 case 'covshow':if(TR.cov){showGaps=false;var gp=TR.cov.hid;TR.vs=null;TR.hidPts=gp;renderBoard()}return;
 case 'v3open':open3d();return;
 case 'v3close':V3.on=false;var m=$('#v3d');if(m)m.hidden=true;return;
 case 'v3reset':V3.yaw=0;V3.pitch=52;V3.zoom=1;if(V3.g)draw3d();return;
 default:_act4(a,d)}};
