/* ===== v4: pointer, keyboard, init ===== */
var svg=$('#svg'),ptrs={},pinch=null;
function svgPt(e){var m=svg.getScreenCTM();if(!m)return {x:500,y:320};var p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());return {x:p.x,y:p.y}}
svg.addEventListener('wheel',function(e){e.preventDefault();var s=svgPt(e),f=Math.pow(1.0018,-e.deltaY*(e.deltaMode===1?33:1));animZoom(s.x,s.y,clamp(f,.5,2))},{passive:false});
svg.addEventListener('dblclick',function(e){if(tool.k!=='select'||e.target.closest('[data-id],[data-rep],[data-vtx],[data-rv]'))return;var s=svgPt(e);animZoom(s.x,s.y,2)});
function startDrag(e,o,s,keys){drag={o:o,s:s,lon:o.lon!==undefined?o.lon:o[0],lat:o.lat!==undefined?o.lat:o[1],moved:false};svg.setPointerCapture(e.pointerId)}
svg.addEventListener('pointerdown',function(e){var s=svgPt(e),g=sc2geo(s.x,s.y);ptrs[e.pointerId]=s;
 if(Object.keys(ptrs).length===2){var k=Object.keys(ptrs),a=ptrs[k[0]],b=ptrs[k[1]];pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,m:V.mpp,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2};drag=null;pan=null;return}
 var ll=[+g.lon.toFixed(6),+g.lat.toFixed(6)];
 if(tool.k==='place'){snap();var u={id:uid(),type:tool.t,lon:ll[0],lat:ll[1],label:TYPES[tool.t].short+' '+(unitsOf(tool.t).length+1)};if(TYPES[tool.t].range)u.range=TYPES[tool.t].range;P.units.push(u);select('unit',u.id);save();renderBoard();renderPanel();renderStrip();return}
 if(tool.k==='erase'){var ee=e.target.closest('[data-id],[data-rep],[data-route],[data-perim],[data-obst]');if(ee){var dd=ee.dataset;snap();if(dd.rep)P.reports=P.reports.filter(function(x){return x.id!==dd.rep});else if(dd.id==='incident')P.incident=null;else if(dd.id)P.units=P.units.filter(function(x){return x.id!==dd.id});else if(dd.obst)P.obst=(P.obst||[]).filter(function(x){return x.id!==dd.obst});else if(dd.route)P.routes=P.routes.filter(function(x){return x.id!==dd.route});else P.perim=[];select(null);save();renderAll()}delete ptrs[e.pointerId];return}
 if(tool.k==='report'){snap();var r={id:uid(),title:'تقرير جديد',kind:'incident',prio:'mid',time:nowStr(),text:'',by:byOf(),lon:ll[0],lat:ll[1]};P.reports.push(r);select('rep',r.id);tab='rep';tool={k:'select',t:''};save();renderAll();return}
 if(tool.k==='perim'||tool.k==='route'||tool.k==='obst'){draft.push(ll);renderBoard();renderStatus();return}
 if(tool.k==='calib'){if(draft.length>=2)draft=[];draft.push(ll);renderBoard();renderStatus();return}
 if(tool.k==='incident'){P.incident={lon:g.lon,lat:g.lat};tool={k:'select',t:''};save();renderAll();return}
 if(tool.k==='imgmove'&&P.img){drag={img:true,s:s,lon:P.img.lon,lat:P.img.lat,moved:false};svg.setPointerCapture(e.pointerId);return}
 var el=e.target.closest('[data-id],[data-rep],[data-vtx],[data-rv],[data-route],[data-perim]'),d=el?el.dataset:{};
 if(el&&d.vtx!==undefined){var a1=P.perim[+d.vtx];if(a1){drag={arr:a1,s:s,lon:a1[0],lat:a1[1],moved:false};svg.setPointerCapture(e.pointerId);return}}
 if(el&&d.rv!==undefined){var rt=P.routes.filter(function(x){return x.id===selRoute})[0],a2=rt&&rt.pts[+d.rv];if(a2){drag={arr:a2,s:s,lon:a2[0],lat:a2[1],moved:false};svg.setPointerCapture(e.pointerId);return}}
 if(el&&(d.id||d.rep)){var o=d.rep?P.reports.filter(function(x){return x.id===d.rep})[0]:(d.id==='incident'?P.incident:P.units.filter(function(u){return u.id===d.id})[0]);
  if(o){drag={o:o,s:s,lon:o.lon,lat:o.lat,moved:false};if(d.rep){select('rep',d.rep);tab='rep'}else if(d.id!=='incident'){select('unit',d.id);if(tab==='rep')tab='deploy'}renderPanel();svg.setPointerCapture(e.pointerId);renderBoard();return}}
 if(el&&d.route){select('route',d.route);renderPanel()}else if(el&&d.perim){select('perim');renderPanel()}
 pan={s:s,x:V.x,y:V.y,moved:false,sel:!!el};svg.setPointerCapture(e.pointerId);if(el)renderBoard()});
svg.addEventListener('pointermove',function(e){var s=svgPt(e);if(ptrs[e.pointerId])ptrs[e.pointerId]=s;
 if(pinch&&Object.keys(ptrs).length>=2){var k=Object.keys(ptrs),a=ptrs[k[0]],b=ptrs[k[1]],d=Math.hypot(a.x-b.x,a.y-b.y)||1;zoomAt(pinch.cx,pinch.cy,pinch.m/V.mpp*d/pinch.d);queueBoard();return}
 lastPtr=sc2geo(s.x,s.y);
 if(drag){if(!drag.moved){if(Math.hypot(s.x-drag.s.x,s.y-drag.s.y)<3)return;drag.moved=true;if(!drag.img)snap()}
   var dx=(s.x-drag.s.x)*V.mpp,dy=(s.y-drag.s.y)*V.mpp,p0=proj(drag.lon,drag.lat),ng=unproj(p0.x+dx,p0.y-dy);
   if(drag.img){P.img.lon=ng.lon;P.img.lat=ng.lat}else if(drag.arr){drag.arr[0]=+ng.lon.toFixed(6);drag.arr[1]=+ng.lat.toFixed(6)}else{drag.o.lon=+ng.lon.toFixed(6);drag.o.lat=+ng.lat.toFixed(6)}queueBoard();return}
 if(pan){if(!pan.moved&&Math.hypot(s.x-pan.s.x,s.y-pan.s.y)<3)return;pan.moved=true;V.x=pan.x-(s.x-pan.s.x)*V.mpp;V.y=pan.y+(s.y-pan.s.y)*V.mpp;panView();return}
 updateReadout()});
function endPtr(e){delete ptrs[e.pointerId];if(Object.keys(ptrs).length<2)pinch=null;
 if(drag){var m=drag.moved;drag=null;if(m){save();renderBoard();renderPanel();renderStrip()}}
 if(pan){var pm=pan.moved,ps=pan.sel;pan=null;if(pm){save();renderBoard()}else if(!ps&&(selId||selRep||selRoute||selPerim)){select(null);renderBoard();renderPanel()}}}
svg.addEventListener('pointerup',endPtr);svg.addEventListener('pointercancel',endPtr);
svg.addEventListener('pointerleave',function(){lastPtr=null;updateReadout()});
document.addEventListener('keydown',function(e){
 if(e.key==='Escape'){if(!ddOpen){if(tool.k!=='select'){draft=[];tool={k:'select',t:''};renderTools();renderStatus();renderBoard()}else if(selId||selRep||selRoute||selPerim){select(null);renderBoard();renderPanel()}}return}
 if(curView!=='map')return;var tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT')return;
 var k=e.key.toLowerCase();
 if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();if(e.shiftKey)redo();else undo()}
 else if((e.ctrlKey||e.metaKey)&&k==='y'){e.preventDefault();redo()}
 else if(e.key==='Delete'||e.key==='Backspace'){if(selId||selRep||selRoute||selPerim){e.preventDefault();delSel()}}
 else if(e.key==='+'||e.key==='='){animZoom(CX,CY,1.5)}else if(e.key==='-'){animZoom(CX,CY,1/1.5)}});
renderRail();boot();
