/* ===== v5: استيراد ملفات المواقع (GeoJSON / KML / KMZ / GPX / CSV) وإحداثيات ملصوقة وصور مرجعية ===== */
var LAYC=['#d9480f','#1971c2','#2f9e44','#9c36b5','#e8590c','#0c8599','#c2255c','#5c940d'],impMsg='',MAXF=4000,MAXV=80000;
function fq(a,b){return {lon:+a.toFixed(6),lat:+b.toFixed(6)}}
function okLL(lon,lat){return isFinite(lon)&&isFinite(lat)&&Math.abs(lat)<=90&&Math.abs(lon)<=180}
function thin(c,n){if(c.length<=n)return c;var st=c.length/n,o=[];for(var i=0;i<n;i++)o.push(c[Math.floor(i*st)]);o.push(c[c.length-1]);return o}
function ring(c){return thin(c.filter(function(p){return okLL(p[0],p[1])}).map(function(p){return [+(+p[0]).toFixed(6),+(+p[1]).toFixed(6)]}),500)}
/* GeoJSON */
function gjFeats(o,out,nm){if(!o)return;
  if(o.type==='FeatureCollection')(o.features||[]).forEach(function(f){gjFeats(f,out)});
  else if(o.type==='Feature')gjFeats(o.geometry,out,(o.properties&&(o.properties.name||o.properties.Name||o.properties.NAME||o.properties.title))||'');
  else if(o.type==='GeometryCollection')(o.geometries||[]).forEach(function(g){gjFeats(g,out,nm)});
  else if(o.type==='Point'&&okLL(o.coordinates[0],o.coordinates[1]))out.push({k:'p',c:[+(+o.coordinates[0]).toFixed(6),+(+o.coordinates[1]).toFixed(6)],n:nm||''});
  else if(o.type==='MultiPoint')o.coordinates.forEach(function(c){gjFeats({type:'Point',coordinates:c},out,nm)});
  else if(o.type==='LineString'){var r=ring(o.coordinates);if(r.length>1)out.push({k:'l',c:r,n:nm||''})}
  else if(o.type==='MultiLineString')o.coordinates.forEach(function(c){gjFeats({type:'LineString',coordinates:c},out,nm)});
  else if(o.type==='Polygon'){var g=ring(o.coordinates[0]||[]);if(g.length>2)out.push({k:'g',c:g,n:nm||''})}
  else if(o.type==='MultiPolygon')o.coordinates.forEach(function(c){gjFeats({type:'Polygon',coordinates:c},out,nm)})}
/* KML */
function kmlCoords(t){return (t||'').trim().split(/\s+/).map(function(s){var p=s.split(',');return [parseFloat(p[0]),parseFloat(p[1])]}).filter(function(p){return okLL(p[0],p[1])})}
function kmlFeats(xml){var d=new DOMParser().parseFromString(xml,'application/xml'),out=[];if(d.getElementsByTagName('parsererror').length)throw new Error('kml');
  var pms=d.getElementsByTagName('Placemark');for(var i=0;i<pms.length;i++){var pm=pms[i],ne=pm.getElementsByTagName('name')[0],nm=ne?ne.textContent.trim():'';
    Array.prototype.forEach.call(pm.getElementsByTagName('Point'),function(g){var c=g.getElementsByTagName('coordinates')[0],p=c?kmlCoords(c.textContent)[0]:null;if(p)out.push({k:'p',c:[+p[0].toFixed(6),+p[1].toFixed(6)],n:nm})});
    Array.prototype.forEach.call(pm.getElementsByTagName('LineString'),function(g){var c=g.getElementsByTagName('coordinates')[0],r=c?ring(kmlCoords(c.textContent)):[];if(r.length>1)out.push({k:'l',c:r,n:nm})});
    Array.prototype.forEach.call(pm.getElementsByTagName('Polygon'),function(g){var c=g.getElementsByTagName('coordinates')[0],r=c?ring(kmlCoords(c.textContent)):[];if(r.length>2)out.push({k:'g',c:r,n:nm})})}
  return out}
/* GPX */
function gpxFeats(xml){var d=new DOMParser().parseFromString(xml,'application/xml'),out=[];if(d.getElementsByTagName('parsererror').length)throw new Error('gpx');
  function pt(e){return [parseFloat(e.getAttribute('lon')),parseFloat(e.getAttribute('lat'))]}
  Array.prototype.forEach.call(d.getElementsByTagName('wpt'),function(w){var p=pt(w),n=w.getElementsByTagName('name')[0];if(okLL(p[0],p[1]))out.push({k:'p',c:[+p[0].toFixed(6),+p[1].toFixed(6)],n:n?n.textContent.trim():''})});
  Array.prototype.forEach.call(d.getElementsByTagName('trkseg'),function(s){var r=ring(Array.prototype.map.call(s.getElementsByTagName('trkpt'),pt));if(r.length>1)out.push({k:'l',c:r,n:''})});
  Array.prototype.forEach.call(d.getElementsByTagName('rte'),function(s){var r=ring(Array.prototype.map.call(s.getElementsByTagName('rtept'),pt));if(r.length>1)out.push({k:'l',c:r,n:''})});return out}
/* نص: سطر لكل نقطة (اسم، عرض، طول) أو MGRS */
function lineLL(line){var toks=line.split(/[,،;\t]+/).map(function(x){return x.trim()}).filter(Boolean),nums=[],name=[];
  for(var i=0;i<toks.length;i++){var t=toks[i].replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632}),n=/^-?\d+(?:\.\d+)?$/.test(t)?parseFloat(t):NaN;if(!isNaN(n)&&nums.length<2)nums.push(n);else name.push(toks[i])}
  if(nums.length===2){var a=nums[0],b=nums[1],lat,lon;if(Math.abs(a)>90){lon=a;lat=b}else if(a>=38&&a<=49&&b>=28&&b<=38){lon=a;lat=b}else{lat=a;lon=b}if(okLL(lon,lat))return {lon:lon,lat:lat,n:name.join(' ')}}
  var whole=parseGoto(line);if(whole)return {lon:whole.lon,lat:whole.lat,n:''};
  for(var j=0;j<toks.length;j++){var g=parseGoto(toks[j]);if(g)return {lon:g.lon,lat:g.lat,n:toks.filter(function(_,k){return k!==j}).join(' ')}}return null}
function txtFeats(txt){var out=[];txt.split(/\r?\n/).forEach(function(l){l=l.trim();if(!l)return;var p=lineLL(l);if(p)out.push({k:'p',c:[+p.lon.toFixed(6),+p.lat.toFixed(6)],n:p.n})});return out}
/* KMZ = zip: نقرأ الفهرس المركزي ونفكّ أول ملف kml بـ DecompressionStream */
function kmzText(buf){var v=new DataView(buf),u8=new Uint8Array(buf),e=-1;for(var i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-70000);i--){if(v.getUint32(i,true)===0x06054b50){e=i;break}}if(e<0)return Promise.reject(new Error('zip'));
  var n=v.getUint16(e+10,true),off=v.getUint32(e+16,true),best=null;
  for(var k=0;k<n;k++){if(v.getUint32(off,true)!==0x02014b50)break;var meth=v.getUint16(off+10,true),csz=v.getUint32(off+20,true),nl=v.getUint16(off+28,true),el=v.getUint16(off+30,true),cl=v.getUint16(off+32,true),lo=v.getUint32(off+42,true),name=new TextDecoder().decode(u8.subarray(off+46,off+46+nl));
    if(/\.kml$/i.test(name)&&(!best||/doc\.kml$/i.test(name)))best={m:meth,c:csz,o:lo};off+=46+nl+el+cl}
  if(!best)return Promise.reject(new Error('nokml'));var ln=v.getUint16(best.o+26,true),le=v.getUint16(best.o+28,true),ds=best.o+30+ln+le,data=u8.subarray(ds,ds+best.c);
  if(best.m===0)return Promise.resolve(new TextDecoder().decode(data));
  if(typeof DecompressionStream==='undefined')return Promise.reject(new Error('nods'));
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function(b){return new TextDecoder().decode(b)})}
function bboxOf(fs){var b=[1e9,1e9,-1e9,-1e9];fs.forEach(function(f){var pts=f.k==='p'?[f.c]:f.c;pts.forEach(function(p){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])})});return b}
function fitBox(b){var a=proj(b[0],b[1]),c=proj(b[2],b[3]),cx=(a.x+c.x)/2,cy=(a.y+c.y)/2,mpp=Math.max((c.x-a.x)/880,(c.y-a.y)/540,3);var g=unproj(cx,cy);flyTo(g.lon,g.lat,mpp*1.05)}
function addLayer(name,fs){fs=fs.slice(0,MAXF);var tv=0;fs=fs.filter(function(f){tv+=f.k==='p'?1:f.c.length;return tv<=MAXV});
  if(!fs.length){impMsg='ما لقيت مواقع أو خطوط صالحة داخل الملف.';renderPanel();return false}
  snap();P.layers=P.layers||[];P.layers.push({id:uid(),name:name||'طبقة مستوردة',color:LAYC[P.layers.length%LAYC.length],vis:true,f:fs});
  var np=fs.filter(function(f){return f.k==='p'}).length,nl=fs.filter(function(f){return f.k==='l'}).length,ng=fs.filter(function(f){return f.k==='g'}).length;
  impMsg='تم استيراد «'+(name||'طبقة')+'»: '+np+' نقطة'+(nl?'، '+nl+' خط':'')+(ng?'، '+ng+' مضلع':'')+'.';save();renderAll();fitBox(bboxOf(fs));return true}
function importFile(f){impMsg='';var nm=f.name.replace(/\.[^.]+$/,''),ext=(f.name.split('.').pop()||'').toLowerCase();
  if(f.type.indexOf('image')===0||/^(png|jpe?g|webp|gif)$/.test(ext)){setImg(f);return}
  function fail(m){impMsg=m||'تعذّر قراءة الملف. الصيغ المدعومة: GeoJSON وKML وKMZ وGPX وCSV.';renderPanel();toast(impMsg)}
  var fr=new FileReader();
  if(ext==='kmz'){fr.onload=function(){kmzText(fr.result).then(function(t){addLayer(nm,kmlFeats(t))}).catch(function(){fail('تعذّر قراءة ملف KMZ. جرّب حفظه من Google Earth بصيغة KML.')})};fr.readAsArrayBuffer(f);return}
  fr.onload=function(){var t=String(fr.result||'');try{var fs;
    if(ext==='kml'||/<kml[\s>]/i.test(t.slice(0,2000)))fs=kmlFeats(t);else if(ext==='gpx'||/<gpx[\s>]/i.test(t.slice(0,2000)))fs=gpxFeats(t);
    else if(ext==='geojson'||ext==='json'||/^\s*[{\[]/.test(t)){fs=[];gjFeats(JSON.parse(t),fs)}else fs=txtFeats(t);
    addLayer(nm,fs)}catch(e){fail()}};fr.readAsText(f)}
function importTxt(){var t=($('#imptxt')||{}).value||'',fs=txtFeats(t);if(!fs.length){impMsg='ما فهمت أي سطر. اكتب مثل:  نقطة 1، 33.31، 44.37  أو  38SMB4000069000';renderPanel();return}addLayer('إحداثيات مُدخلة',fs)}
function layersSvg(ex){var h='';(P.layers||[]).forEach(function(L){if(L.vis===false)return;h+='<g style="--lc:'+L.color+'">';
  L.f.forEach(function(f){if(f.k==='g')h+='<polygon class="ly-g" points="'+pl(f.c)+'"/>';else if(f.k==='l')h+='<polyline class="ly-l" points="'+pl(f.c)+'"/>'});
  L.f.forEach(function(f){if(f.k!=='p')return;var s=scr(f.c[0],f.c[1]);if(!inView(s,30))return;h+='<circle class="ly-p" cx="'+s[0].toFixed(1)+'" cy="'+s[1].toFixed(1)+'" r="5.5"/>';if(f.n&&(V.mpp<250||ex))h+='<text class="ly-t" x="'+(s[0]+9).toFixed(1)+'" y="'+(s[1]+4).toFixed(1)+'">'+esc(f.n.slice(0,28))+'</text>'});h+='</g>'});return h}
function layerBy(id){return (P.layers||[]).filter(function(l){return l.id===id})[0]}
function impCard(){var h='<div class="card"><h3>استيراد خريطة أو مواقع</h3><p class="note">أسهل طريقة: اسحب الملف وأفلته على الخريطة. تدعم GeoJSON وKML وKMZ (من Google Earth) وGPX وCSV، وكذلك الصور.</p><label class="drop"><span>اختر ملفاً</span><input type="file" id="impfile" accept=".geojson,.json,.kml,.kmz,.gpx,.csv,.txt,image/*" hidden></label>'
  +'<label class="fld">أو الصق إحداثيات (سطر لكل نقطة)<textarea id="imptxt" dir="ltr" style="text-align:start" rows="4" placeholder="Checkpoint 1, 33.3152, 44.3661&#10;38SMB4000069000&#10;المدخل الشرقي، 33.30، 44.40"></textarea></label><button class="btn" data-act="imptxt">إضافة الإحداثيات إلى الخريطة</button>'+(impMsg?'<p class="note">'+esc(impMsg)+'</p>':'');
  (P.layers||[]).forEach(function(L){var np=L.f.filter(function(f){return f.k==='p'}).length,ng=L.f.filter(function(f){return f.k==='g'}).length;
    h+='<div class="ly" style="--c:'+L.color+'"><i></i><span class="n">'+esc(L.name)+' <span class="note">('+L.f.length+')</span></span><button class="btn" data-act="layvis" data-id="'+L.id+'">'+(L.vis===false?'إظهار':'إخفاء')+'</button><button class="btn" data-act="laygo" data-id="'+L.id+'">اذهب</button><button class="btn danger" data-act="laydel" data-id="'+L.id+'">حذف</button>'
     +(np?'<div class="row" style="flex-basis:100%"><select id="conv-'+L.id+'" class="grow">'+LAND.concat(['cp','op','pt','cam','rr','med']).filter(function(t,i,a){return a.indexOf(t)===i&&TYPES[t]}).map(function(t){return '<option value="'+t+'">'+TYPES[t].ar+'</option>'}).join('')+'</select><button class="btn" data-act="layconv" data-id="'+L.id+'">حوّل النقاط إلى عناصر</button></div>':'')
     +(ng?'<div class="row" style="flex-basis:100%"><button class="btn" data-act="layperim" data-id="'+L.id+'">اجعل أول مضلع هو حدود المنطقة</button></div>':'')+'</div>'});
  h+='</div>';
  if(P.img){var im=P.img;h+='<div class="card"><h3>الصورة المرجعية</h3><label class="fld">الشفافية<input type="range" min="0.2" max="1" step="0.05" value="'+(im.op==null?1:im.op)+'" id="imgop"></label><p class="note">لتثبيت الصورة بمكانها الصحيح اكتب إحداثيات زاويتين: العليا اليسرى والسفلى اليمنى (إحداثيات أو MGRS)، أو حرّكها يدوياً.</p><label class="fld">الزاوية العليا اليسرى<input id="img-tl" dir="ltr" placeholder="33.35, 44.30"></label><label class="fld">الزاوية السفلى اليمنى<input id="img-br" dir="ltr" placeholder="33.25, 44.45"></label><div class="row"><button class="btn primary" data-act="imgcorners">ثبّت الصورة</button><button class="btn" data-act="tool" data-k="imgmove" data-t="">تحريك يدوي</button><button class="btn danger" data-act="imgdel">إزالة</button></div></div>'}
  return h}
function imgCorners(){var a=parseGoto(gv('img-tl')),b=parseGoto(gv('img-br'));if(!a||!b||!P.img){impMsg='اكتب إحداثيات الزاويتين بشكل صحيح.';renderPanel();return}
  var pa=proj(a.lon,a.lat),pb=proj(b.lon,b.lat),c=unproj((pa.x+pb.x)/2,(pa.y+pb.y)/2),k=Math.cos(c.lat*R);if(Math.abs(pb.x-pa.x)<1||Math.abs(pb.y-pa.y)<1){impMsg='الزاويتان متطابقتان.';renderPanel();return}
  snap();P.img.lon=c.lon;P.img.lat=c.lat;P.img.w=Math.abs(pb.x-pa.x)*k;P.img.h=Math.abs(pb.y-pa.y)*k;save();renderAll();fitBox([Math.min(a.lon,b.lon),Math.min(a.lat,b.lat),Math.max(a.lon,b.lon),Math.max(a.lat,b.lat)]);impMsg='تم تثبيت الصورة.'}
var _act1=act;
act=function(a,d){switch(a){
 case 'imptxt':importTxt();return;
 case 'layvis':var L=layerBy(d.id);if(L){L.vis=L.vis===false;save();renderBoard();renderPanel()}return;
 case 'laygo':var L2=layerBy(d.id);if(L2)fitBox(bboxOf(L2.f));return;
 case 'laydel':snap();P.layers=(P.layers||[]).filter(function(l){return l.id!==d.id});save();renderAll();return;
 case 'layconv':var L3=layerBy(d.id),ty=($('#conv-'+d.id)||{}).value;if(L3&&TYPES[ty]){snap();var n=0;L3.f.forEach(function(f){if(f.k!=='p')return;var u={id:uid(),type:ty,lon:f.c[0],lat:f.c[1],label:f.n||(TYPES[ty].short+' '+(unitsOf(ty).length+1))};if(TYPES[ty].range)u.range=TYPES[ty].range;P.units.push(u);n++});impMsg='تم تحويل '+n+' نقطة إلى «'+TYPES[ty].ar+'». تقدر تحذف الطبقة الآن.';save();renderAll()}return;
 case 'layperim':var L4=layerBy(d.id),g=L4&&L4.f.filter(function(f){return f.k==='g'})[0];if(g){snap();P.perim=g.c.slice();impMsg='تم تعيين الحدود.';save();renderAll()}return;
 case 'imgcorners':imgCorners();return}
 _act1(a,d)};
document.addEventListener('change',function(e){var t=e.target;if(t.id==='impfile'&&t.files&&t.files[0]){importFile(t.files[0]);t.value=''}});
(function(){var mw=$('#mapwrap');['dragenter','dragover'].forEach(function(ev){mw.addEventListener(ev,function(e){if(e.dataTransfer&&Array.prototype.indexOf.call(e.dataTransfer.types||[],'Files')>=0){e.preventDefault();mw.classList.add('dz')}})});
  mw.addEventListener('dragleave',function(e){if(e.target===mw||!mw.contains(e.relatedTarget))mw.classList.remove('dz')});
  mw.addEventListener('drop',function(e){mw.classList.remove('dz');var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f){e.preventDefault();importFile(f)}})})();
