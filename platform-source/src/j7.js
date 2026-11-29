/* ===== v4: real tiles, smooth navigation, selection, undo/redo, export ===== */
PLACES.forEach(function(p){p[3]=Math.round(p[3]*1.2)});
var HALF=20037508.34,TS0=156543.03392,SVGNS='http://www.w3.org/2000/svg',selRoute=null,selPerim=false,redoStack=[],tileOK={},lastR={x:0,y:0,mpp:1};
var AR='https://server.arcgisonline.com/ArcGIS/rest/services/';
var TILES={streets:{u:AR+'World_Street_Map/MapServer/tile/{z}/{y}/{x}',max:19,at:'© Esri, HERE, Garmin, OpenStreetMap contributors'},
 sat:{u:AR+'World_Imagery/MapServer/tile/{z}/{y}/{x}',max:19,at:'© Esri, Maxar, Earthstar Geographics'},
 estopo:{u:AR+'World_Topo_Map/MapServer/tile/{z}/{y}/{x}',max:19,at:'© Esri, USGS, NOAA, OpenStreetMap contributors'},
 osm:{u:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',max:19,at:'© OpenStreetMap contributors'},
 topo:{u:'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',max:17,at:'© OpenTopoMap (CC-BY-SA), OpenStreetMap contributors'},
 dark:{u:'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',max:19,at:'© CARTO, OpenStreetMap contributors'},
 labels:{u:AR+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',max:19}};
function baseCfg(){var m=S.map;if(m==='offline')return null;if(m.charAt(0)==='g')return TILES[m]&&TILES[m].u?TILES[m]:null;if(m==='military')return TILES.estopo;if(m==='sathyb')return TILES.sat;return TILES[m]||TILES.streets}
function tilesOn(){return tileOK[S.map]===true&&!!baseCfg()}
function mapTheme(){var m=S.map;if(tilesOn())return (m==='sat'||m==='sathyb'||m==='dark'||m==='gsat'||m==='ghyb')?'night':'light';return m==='military'?'military':'political'}
function mkLayer(g){return {gid:g,els:{},key:''}}
var LB=mkLayer('gBase'),LL=mkLayer('gLbl'),cleanT=0;
function tileGeom(z){var ts=2*HALF/Math.pow(2,z);return {ts:ts,n:Math.pow(2,z)}}
function visTiles(z,w,h){w=w||VW;h=h||VH;var G=tileGeom(z),xmin=V.x-w/2*V.mpp,xmax=V.x+w/2*V.mpp,ymin=V.y-h/2*V.mpp,ymax=V.y+h/2*V.mpp;
  return {z:z,ts:G.ts,x0:clamp(Math.floor((xmin+HALF)/G.ts)-1,0,G.n-1),x1:clamp(Math.floor((xmax+HALF)/G.ts)+1,0,G.n-1),y0:clamp(Math.floor((HALF-ymax)/G.ts)-1,0,G.n-1),y1:clamp(Math.floor((HALF-ymin)/G.ts)+1,0,G.n-1)}}
function tileZ(cfg){return clamp(Math.round(Math.log(TS0/V.mpp)/Math.LN2),0,cfg.max)}
Object.keys(TILES).forEach(function(k){TILES[k].k=k});
function tileUrl(cfg,z,x,y){if(typeof MODE!=='undefined'&&MODE==='server'&&cfg.k)return '/api/tile/'+cfg.k+'/'+z+'/'+x+'/'+y;return cfg.u.replace('{z}',z).replace('{x}',x).replace('{y}',y)}
function syncLayer(L,cfg){var g=document.getElementById(L.gid);if(!g)return;
  if(!cfg){if(L.key){g.textContent='';L.els={};L.key=''}return}
  if(L.key!==cfg.u){g.textContent='';L.els={};L.key=cfg.u}
  var z=tileZ(cfg),vt=visTiles(z),need={},cnt=0,done=0,k,el,x,y;
  for(x=vt.x0;x<=vt.x1;x++)for(y=vt.y0;y<=vt.y1;y++){k=z+'/'+x+'/'+y;need[k]=1;cnt++;
    if(!L.els[k]){el=document.createElementNS(SVGNS,'image');el.setAttribute('href',tileUrl(cfg,z,x,y));el.setAttribute('preserveAspectRatio','none');
      el.addEventListener('load',function(){this.setAttribute('data-l','1');clearTimeout(cleanT);cleanT=setTimeout(function(){syncTiles()},120)});el.addEventListener('error',function(){this.setAttribute('data-l','1')});g.appendChild(el);L.els[k]=el}
    if(L.els[k].getAttribute('data-l'))done++}
  Object.keys(L.els).forEach(function(key){var p=key.split('/'),zz=+p[0],tx=+p[1],ty=+p[2],e=L.els[key];
    if(zz===z&&!need[key]||zz!==z&&done>=cnt){g.removeChild(e);delete L.els[key];return}
    var G=tileGeom(zz),sz=G.ts/V.mpp;e.setAttribute('x',(CX+(tx*G.ts-HALF-V.x)/V.mpp).toFixed(2));e.setAttribute('y',(CY-((HALF-ty*G.ts)-V.y)/V.mpp).toFixed(2));e.setAttribute('width',(sz+.7).toFixed(2));e.setAttribute('height',(sz+.7).toFixed(2))})}
function syncTiles(){syncLayer(LB,tilesOn()?baseCfg():null);syncLayer(LL,tilesOn()&&S.map==='sathyb'?TILES.labels:null)}
function renderNote(){var n=$('#mapnote'),a=$('#attr');if(!n)return;
  n.hidden=!(baseCfg()&&tileOK[S.map]===false);a.textContent=tilesOn()?baseCfg().at:'';a.hidden=!tilesOn()}
renderBoard=function(){var sv=$('#svg'),gm=$('#gMap');sv.setAttribute('data-map',mapTheme());gm.setAttribute('transform','');lastR={x:V.x,y:V.y,mpp:V.mpp};gm.innerHTML=mapBody(false);syncTiles();updateReadout();renderNote()};
function panView(){$('#gMap').setAttribute('transform','translate('+((lastR.x-V.x)/lastR.mpp).toFixed(2)+' '+((V.y-lastR.y)/lastR.mpp).toFixed(2)+')');queueSync()}
var sq=0;function queueSync(){if(sq)return;sq=requestAnimationFrame(function(){sq=0;syncTiles();updateReadout()})}
var zanim=null,zraf=0;
function animZoom(sx,sy,f){var base=zanim?zanim.t:V.mpp;zanim={t:clamp(base/f,0.15,12000),sx:sx,sy:sy};if(!zraf)zraf=requestAnimationFrame(stepZ)}
function stepZ(){zraf=0;if(!zanim)return;var cur=V.mpp,lt=Math.log(zanim.t),nx=Math.exp(Math.log(cur)+(lt-Math.log(cur))*.3);if(Math.abs(Math.log(nx)-lt)<.004)nx=zanim.t;
  zoomAt(zanim.sx,zanim.sy,cur/nx);renderBoard();if(nx===zanim.t){zanim=null;save()}else zraf=requestAnimationFrame(stepZ)}
function probeTiles(force){var cfg=baseCfg(),key=S.map;if(!cfg||(tileOK[key]!==undefined&&!force))return;tileOK[key]='p';var im=new Image(),done=false,t=setTimeout(function(){fin(false)},6000);function fin(ok){if(done)return;done=true;clearTimeout(t);tileOK[key]=ok;renderAll()}im.onload=function(){fin(true)};im.onerror=function(){fin(false)};im.src=tileUrl(cfg,2,1,2)}

/* undo / redo */
function stateJSON(){return JSON.stringify({u:P.units,r:P.routes,p:P.perim,rep:P.reports,i:P.incident,l:P.layers||[]})}
snap=function(){undoStack.push(stateJSON());if(undoStack.length>50)undoStack.shift();redoStack=[]};
function applyState(s){var o=JSON.parse(s);P.units=o.u;P.routes=o.r;P.perim=o.p;P.reports=o.rep||[];P.incident=o.i;P.layers=o.l||[];select(null);save();renderAll()}
undo=function(){var s=undoStack.pop();if(!s)return;redoStack.push(stateJSON());applyState(s)};
function redo(){var s=redoStack.pop();if(!s)return;undoStack.push(stateJSON());applyState(s)}

/* selection */
function select(k,id){selId=k==='unit'?id:null;selRep=k==='rep'?id:null;selRoute=k==='route'?id:null;selPerim=k==='perim';renderSelBar()}
function renderSelBar(){var el=$('#selbar');if(!el)return;var u=selUnit(),r=P.reports.filter(function(x){return x.id===selRep})[0],rt=P.routes.filter(function(x){return x.id===selRoute})[0],h='';
  if(u){h='<b>'+TYPES[u.type].ar+'</b><input data-f="label" id="sb-label" aria-label="الاسم" value="'+esc(u.label)+'">'+(TYPES[u.type].range?'<label class="sbl">المدى <input data-f="range" type="number" inputmode="numeric" min="30" max="20000" step="10" value="'+u.range+'" class="sm"> م</label>':'')+'<button class="btn" data-act="dup">تكرار</button><button class="btn danger" data-act="delsel">حذف</button><button class="btn" data-act="desel">إغلاق</button>'}
  else if(r)h='<b>تقرير</b><input data-rf="title" aria-label="العنوان" value="'+esc(r.title)+'"><button class="btn" data-act="tab" data-v="rep">تفاصيل</button><button class="btn danger" data-act="delsel">حذف</button><button class="btn" data-act="desel">إغلاق</button>';
  else if(rt)h='<b>'+(rt.type==='evac'?'مسار إخلاء':'مسار دورية')+'</b><span class="note">اسحب النقاط البيضاء لتعديل المسار</span><button class="btn danger" data-act="delsel">حذف المسار</button><button class="btn" data-act="desel">إغلاق</button>';
  else if(selPerim)h='<b>حدود المنطقة</b><span class="note">اسحب النقاط البيضاء لتعديل الحدود</span><button class="btn danger" data-act="delsel">حذف الحدود</button><button class="btn" data-act="desel">إغلاق</button>';
  el.hidden=!h;el.innerHTML=h}
function delSel(){if(!(selId||selRep||selRoute||selPerim))return;snap();
  if(selId)P.units=P.units.filter(function(u){return u.id!==selId});else if(selRep)P.reports=P.reports.filter(function(x){return x.id!==selRep});else if(selRoute)P.routes=P.routes.filter(function(x){return x.id!==selRoute});else if(selPerim)P.perim=[];
  select(null);save();renderAll()}
function dupSel(){var u=selUnit();if(!u)return;snap();var s=scr(u.lon,u.lat),g=sc2geo(s[0]+34,s[1]+34),n={id:uid(),type:u.type,lon:+g.lon.toFixed(6),lat:+g.lat.toFixed(6),label:u.label+' (نسخة)'};if(u.range)n.range=u.range;P.units.push(n);select('unit',n.id);save();renderAll()}

/* export with real tiles */
function loadTile(url){return new Promise(function(res){var im=new Image();im.crossOrigin='anonymous';im.onload=function(){res(im)};im.onerror=function(){res(null)};im.src=url})}
function finishExport(o,base){
  var FW=1240,FH=1230,useT=tilesOn(),cfgs=useT?[baseCfg()].concat(S.map==='sathyb'?[TILES.labels]:[]):[];
  var blob=new Blob([o],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob),svgImg=new Image();
  function tilesFor(cfg){var z=tileZ(cfg),vt=visTiles(z,1000,640),jobs=[];for(var x=vt.x0;x<=vt.x1;x++)for(var y=vt.y0;y<=vt.y1;y++){(function(x,y){jobs.push(loadTile(tileUrl(cfg,z,x,y)).then(function(im){return im?{im:im,x:2*(120+500+(x*vt.ts-HALF-V.x)/V.mpp),y:2*(170+320-((HALF-y*vt.ts)-V.y)/V.mpp),s:2*vt.ts/V.mpp+1.5}:null}))})(x,y)}return Promise.all(jobs)}
  svgImg.onerror=function(){URL.revokeObjectURL(url);saveFile(base+'.svg',blob,'تم حفظ الخريطة كملف SVG.')};
  svgImg.onload=function(){
    Promise.all(cfgs.map(tilesFor)).then(function(sets){var c=document.createElement('canvas');c.width=FW*2;c.height=FH*2;var x2=c.getContext('2d');x2.fillStyle='#fff';x2.fillRect(0,0,c.width,c.height);
      x2.save();x2.beginPath();x2.rect(240,340,2000,1280);x2.clip();sets.forEach(function(set){set.forEach(function(t){if(t)x2.drawImage(t.im,t.x,t.y,t.s,t.s)})});x2.restore();
      x2.drawImage(svgImg,0,0,c.width,c.height);URL.revokeObjectURL(url);
      try{c.toBlob(function(b){if(b)saveFile(base+'.png',b,'تم حفظ الخريطة مع الخطة.');else toast('تعذّر إنشاء الصورة.')},'image/png')}catch(e){toast('المتصفح منع حفظ الخريطة بصور حقيقية. جرّب نوع الخريطة «مبسّطة» أو احفظ لقطة شاشة.')}})};
  svgImg.src=url}
saveFile=function(name,data,okMsg){
  function dl(){try{var b=data instanceof Blob?data:new Blob([data],{type:'text/plain;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},800);toast(okMsg||'تم حفظ الملف.')}catch(e){toast('تعذّر الحفظ.')}}
  if(window.claude&&window.claude.use){window.claude.use('downloads').then(function(d){if(!d){dl();return}return d.save({filename:name,data:data}).then(function(){toast(okMsg||'تم حفظ الملف.')},function(e){if(e&&e.code==='declined')toast('تم إلغاء الحفظ.');else toast('تعذّر الحفظ: '+((e&&e.message)||''))})}).catch(function(){dl()})}else dl()};
