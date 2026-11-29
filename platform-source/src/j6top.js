/* ===== v3: actions, events, export ===== */
var _ur=updateReadout;
updateReadout=function(){_ur();var c=sc2geo(CX,CY),z=zoomLvl(c.lat),a=$('#lnkG'),b=$('#lnkO');
  if(a)a.href='https://www.google.com/maps/@'+c.lat.toFixed(5)+','+c.lon.toFixed(5)+','+z+'z/data=!3m1!1e3';if(b)b.href='https://www.openstreetmap.org/#map='+z+'/'+c.lat.toFixed(5)+'/'+c.lon.toFixed(5)};
function toast(m){var t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(function(){t.hidden=true},4200)}
var rq=0;function queueBoard(){if(rq)return;rq=requestAnimationFrame(function(){rq=0;renderBoard()})}
function zoomAt(sx,sy,f){var px=V.x+(sx-CX)*V.mpp,py=V.y-(sy-CY)*V.mpp,m=clamp(V.mpp/f,0.15,3000);V.x=px-(sx-CX)*m;V.y=py+(sy-CY)*m;V.mpp=m}
function flyTo(lon,lat,mpp){setView(lon,lat,mpp);save();renderBoard();renderStrip()}
function saveFile(name,data,okMsg){
  if(!(window.claude&&window.claude.use)){toast('التنزيل غير متاح بهذا العرض.');return}
  window.claude.use('downloads').then(function(d){if(!d){toast('التنزيل غير متاح بهذا العرض. افتح الصفحة من claude.ai.');return}
    return d.save({filename:name,data:data}).then(function(){toast(okMsg||'تم حفظ الملف.')},function(e){if(e&&e.code==='declined')toast('تم إلغاء الحفظ.');else toast('تعذّر الحفظ: '+((e&&e.message)||''))})})
  .catch(function(){toast('تعذّر الحفظ.')})}
function gratStep(){var st=10;GSTEPS.forEach(function(s){if(s*KX/V.mpp>=90)st=s});return st}
function exportMap(){var sv0=[VW,VH,CX,CY];VW=1000;VH=640;CX=500;CY=320;try{exportMap1()}finally{VW=sv0[0];VH=sv0[1];CX=sv0[2];CY=sv0[3]}}
function exportMap1(){var g0=sc2geo(0,640),g1=sc2geo(1000,0),FW=1240,FH=1230,css=$('#mapcss').textContent,B='#0d2a44';
  var F='font-family:"Noto Kufi Arabic","IBM Plex Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif';
  var mapName=(MAPS.filter(function(m){return m[0]===S.map})[0]||['',''])[1],o='<svg xmlns="http://www.w3.org/2000/svg" width="'+FW+'" height="'+FH+'" viewBox="0 0 '+FW+' '+FH+'"><style>'+css+' text{'+F+'}</style><rect width="'+FW+'" height="112" fill="'+B+'"/>';
  function T(x,y,s,sz,col,anc,wt){return '<text x="'+x+'" y="'+y+'" font-size="'+sz+'" fill="'+col+'" text-anchor="'+(anc||'middle')+'"'+(wt?' font-weight="'+wt+'"':'')+'>'+esc(s)+'</text>'}
  if(CFG.logo)o+='<rect x="1096" y="16" width="84" height="84" rx="14" fill="#fff"/><image href="'+CFG.logo+'" x="1100" y="20" width="76" height="76" preserveAspectRatio="xMidYMid meet"/>';
  o+=T(620,46,'منصة عمليات الشرطة',28,'#fff','middle',700)+T(620,78,(CFG.sub?CFG.sub+' — ':'')+SITE.name,17,'#cfe3ee')+T(620,100,'نوع الخريطة: '+mapName+' · '+nowStr()+(SITE.owner?' · إعداد: '+SITE.owner+(SITE.orgPath?' — '+shortOrg(SITE.orgPath):''):''),13,'#9fbccc');
  o+='<rect x="90" y="150" width="1040" height="680" fill="none" stroke="#17212b" stroke-width="1"/>';
  var st=gratStep(),dec=st>=1?0:st>=.1?1:st>=.01?2:st>=.001?3:4,x,y;
  for(var lo=Math.ceil(g0.lon/st)*st;lo<=g1.lon;lo+=st){x=120+scr(lo,0)[0];o+='<path d="M'+x.toFixed(1)+' 170v-8M'+x.toFixed(1)+' 810v8" stroke="#17212b" stroke-width="1.4"/>'+T(x.toFixed(1),158,lo.toFixed(dec)+'°E',11,'#17212b')+T(x.toFixed(1),826,lo.toFixed(dec)+'°E',11,'#17212b')}
  for(var la=Math.ceil(g0.lat/st)*st;la<=g1.lat;la+=st){y=170+scr(0,la)[1];o+='<path d="M120 '+y.toFixed(1)+'h-8M1120 '+y.toFixed(1)+'h8" stroke="#17212b" stroke-width="1.4"/><text transform="translate(108 '+y.toFixed(1)+') rotate(-90)" font-size="11" fill="#17212b" text-anchor="middle">'+la.toFixed(dec)+'°N</text><text transform="translate(1132 '+y.toFixed(1)+') rotate(90)" font-size="11" fill="#17212b" text-anchor="middle">'+la.toFixed(dec)+'°N</text>'}
  o+='<svg class="mapsvg" data-map="'+S.map+'" x="120" y="170" width="1000" height="640" viewBox="0 0 1000 640" overflow="hidden">'+mapBody(true)+'</svg><rect x="120" y="170" width="1000" height="640" fill="none" stroke="#17212b" stroke-width="2"/>';
  var types=Object.keys(TYPES).filter(function(t){return unitsOf(t).length}),yy=872;
  o+=T(1180,yy,'مفتاح الرموز',16,B,'end',700);types.forEach(function(t,i){var cx=1160-(i%3)*178,cy=yy+30+Math.floor(i/3)*30;o+='<svg class="mapsvg" x="'+(cx-14)+'" y="'+(cy-14)+'" width="28" height="28" viewBox="-16 -16 32 32">'+glyph(t)+'</svg>'+T(cx-20,cy+5,TYPES[t].ar+' ('+unitsOf(t).length+')',12,'#17212b','end')});
  var ly=yy+40+Math.ceil(types.length/3)*30;o+=T(1180,ly,'نتيجة الفحص',16,B,'end',700);
  runChecks().slice(0,7).forEach(function(c,i){o+=T(1180,ly+24+i*22,(c.s==='ok'?'✓ ':c.s==='warn'?'! ':'✗ ')+c.t,12.5,c.s==='ok'?'#1f7a4d':c.s==='warn'?'#a86300':'#c0392b','end')});
  o+=T(600,yy,'التقارير على الخريطة',16,B,'end',700);
  if(!P.reports.length)o+=T(600,yy+26,'لا توجد تقارير.',12.5,'#566676','end');
  P.reports.slice(0,9).forEach(function(r,i){var t=r.title.length>34?r.title.slice(0,33)+'…':r.title;o+=T(600,yy+26+i*34,(i+1)+'. '+t+' ['+PRIO[r.prio]+']',13,'#17212b','end',600)+T(600,yy+42+i*34,r.time+' · '+mgrs(r.lat,r.lon,4)+(r.by?' · '+r.by.n:''),11,'#566676','end')});
  o+=T(620,FH-18,'الإحداثيات: MGRS على إسقاط UTM وإطار WGS84 · وثيقة تخطيط وتدريب'+(tilesOn()?' · '+baseCfg().at:' · الحدود المرسومة مبسّطة وللعرض فقط'),11,'#566676')+'</svg>';
  finishExport(o,'خريطة-'+SITE.name.replace(/[^\u0600-\u06FFA-Za-z0-9]+/g,'-').replace(/^-|-$/g,''))}
function exportPlan(){saveFile('خطة-'+SITE.name.replace(/[^\u0600-\u06FFA-Za-z0-9]+/g,'-')+'.json',JSON.stringify({v:5,name:SITE.name,by:{n:SITE.owner,o:SITE.orgPath},plan:P,view:{x:V.x,y:V.y,mpp:V.mpp},custom:SITE.custom}),'تم حفظ ملف الخطة.')}
function importPlan(f){var fr=new FileReader();fr.onload=function(){try{var o=JSON.parse(fr.result);if(!o||!o.plan)throw 0;if(!canMake()){toast('حسابك للعرض فقط.');return}var pl=Object.assign(newPlan(),o.plan);mkScenario(o.name||'خطة مستوردة',pl,o.view||{x:V.x,y:V.y,mpp:V.mpp},o.custom||[]).then(function(r){if(r.ok){toast('تم استيراد الخطة كخطة جديدة باسمك.');refreshList().then(function(){if(curView==='scenarios')loadScen()})}else toast((r.data&&r.data.error)||'تعذّر الاستيراد.')})}catch(e){toast('الملف غير صالح كخطة.')}};fr.readAsText(f)}
function readImage(file,max,type,cb){var fr=new FileReader();fr.onload=function(){var im=new Image();im.onload=function(){var sc=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);cb(type==='png'?c.toDataURL('image/png'):c.toDataURL('image/jpeg',.85),c.width,c.height)};im.src=fr.result};fr.readAsDataURL(file)}
function setImg(f){readImage(f,1800,'jpg',function(u,w,h){var c=sc2geo(CX,CY),tw=mppTrue()*900;P.img={href:u,lon:c.lon,lat:c.lat,w:tw,h:tw*h/w,op:1};save();renderAll();toast('تمت إضافة الصورة. ثبّتها بإحداثيات زاويتين من تبويب «التوزيع».')})}
function resetUi(){select(null);scenOpen=null;edit=null;undoStack=[];rationale=[];showGaps=false;confirmDel=false;confirmReset=false;tool={k:'select',t:''};draft=[]}
function startScen(id){scenOpen=id;var sc=getScen(id),p=null,c0=centroid0();
  if(sc.kind==='entrance'){var e=unitsOf('ent')[0];if(e)p=e}else if(sc.kind==='asset'){var a=unitsOf('ast')[0];if(a)p=a}else if(sc.kind==='perimeter'){var pp=perimPoints(Math.max(50,perimLenM()/10));if(pp.length)p=pp[Math.min(2,pp.length-1)]}else if(sc.kind==='border')p=nearestBorder(c0||sc2geo(CX,CY));
  if(!p)p=c0||sc2geo(CX,CY);P.incident={lon:p.lon,lat:p.lat};tab='scen';edit=null;setView(p.lon,p.lat,V.mpp>400?250:V.mpp);save();renderAll()}
function finishDraft(){if(tool.k==='perim'){if(draft.length>=3){snap();P.perim=draft.slice()}}else if(tool.k==='route'){if(draft.length>=2){snap();P.routes.push({id:uid(),type:tool.t,pts:draft.slice()})}}else if(tool.k==='obst'){if(draft.length>=3){snap();(P.obst=P.obst||[]).push({id:uid(),k:tool.t,pts:draft.slice(),name:OB[tool.t].ar})}}draft=[];tool={k:'select',t:''};save();renderAll()}
function parseSteps(txt){var ph=[],cur=null;txt.split('\n').forEach(function(l){l=l.trim();if(!l)return;if(l.charAt(0)==='#'){cur={t:l.replace(/^#+\s*/,'')||'مرحلة',s:[]};ph.push(cur)}else{if(!cur){cur={t:'الخطوات',s:[]};ph.push(cur)}cur.s.push(l.replace(/^[-•*]\s*/,''))}});return ph.filter(function(p){return p.s.length})}
function stepsText(ph){return ph.map(function(p){return '# '+p.t+'\n'+p.s.join('\n')}).join('\n')}
function act(a,d){switch(a){
 case 'ddtoggle':ddOpen=!ddOpen;renderTools();break;
 case 'tool':setTool(d.k,d.t);break;
 case 'tab':tab=d.v;renderPanel();break;
 case 'finish':finishDraft();break;
 case 'cancel':draft=[];tool={k:'select',t:''};renderTools();renderStatus();renderBoard();break;
 case 'zin':animZoom(CX,CY,1.7);break;
 case 'zout':animZoom(CX,CY,1/1.7);break;
 case 'zfit':flyTo(44,33.2,1560);break;
 case 'undo':undo();break;
 case 'suggest':suggest();break;
 case 'del':case 'delsel':delSel();break;
 case 'redo':redo();break;
 case 'dup':dupSel();break;
 case 'desel':select(null);renderBoard();renderPanel();break;
 case 'delroute':snap();P.routes=P.routes.filter(function(r){return r.id!==d.id});save();renderAll();break;
 case 'clear':snap();P.units=P.units.filter(function(u){return LAND.indexOf(u.type)>=0});P.routes=[];rationale=[];select(null);save();renderAll();break;
 case 'reset1':confirmReset=true;renderPanel();break;
 case 'reset2':SITE.plan=samplePlan();P=SITE.plan;resetUi();applySiteView();save();renderAll();break;
 case 'imgdel':P.img=null;save();renderAll();break;
 case 'gaps':showGaps=!showGaps;renderBoard();renderPanel();break;
 case 'goto':var g=parseGoto(gotoQ);if(g){gotoErr='';flyTo(g.lon,g.lat,V.mpp>3?3:V.mpp);renderMapBar()}else{gotoErr='ما فهمت الإحداثيات. اكتب مثل 33.31, 44.37 أو 38SMB4000069000.';renderMapBar()}break;
 case 'export':exportMap();break;
 case 'exportplan':exportPlan();break;
 case 'sumdl':saveFile('ملخص-الخطة.txt',summaryText(),'تم حفظ الملخص.');break;
 case 'calapply':var dv=parseFloat(($('#calm')||{}).value);
  if(draft.length===2&&dv>0&&P.img){var a1=pt(draft[0]),a2=pt(draft[1]),cur=dm(a1,a2);if(cur>0){var ra=dv/cur,p1=proj(a1.lon,a1.lat),pc=proj(P.img.lon,P.img.lat),nc=unproj(p1.x+(pc.x-p1.x)*ra,p1.y+(pc.y-p1.y)*ra);P.img.lon=nc.lon;P.img.lat=nc.lat;P.img.w*=ra;P.img.h*=ra;draft=[];tool={k:'select',t:''};save();renderAll()}}break;
 case 'addrec':var r=recCache[parseInt(d.i,10)];if(r&&r.add){snap();var u={id:uid(),type:r.add.type,lon:r.add.lon,lat:r.add.lat,label:TYPES[r.add.type].short+' '+(unitsOf(r.add.type).length+1)};if(TYPES[r.add.type].range)u.range=TYPES[r.add.type].range;P.units.push(u);save();renderAll()}break;
 case 'scen':startScen(d.id);break;
 case 'scenback':scenOpen=null;P.incident=null;save();renderAll();break;
 case 'pickinc':tool={k:'incident',t:''};draft=[];renderTools();renderStatus();break;
 case 'goinc':if(P.incident)flyTo(P.incident.lon,P.incident.lat,V.mpp);break;
 case 'newscen':edit={id:null,title:'',summary:'',kind:'any',respond:{pt:1,rr:1,med:1},steps:'',review:'',err:''};scenOpen=null;P.incident=null;renderAll();break;
 case 'editscen':var s0=getScen(d.id);if(!s0)break;edit={id:s0.id,title:s0.title,summary:s0.summary||'',kind:s0.kind,respond:JSON.parse(JSON.stringify(s0.respond)),steps:stepsText(s0.phases),review:(s0.review||[]).join('\n'),err:''};scenOpen=null;P.incident=null;renderAll();break;
 case 'tpl':edit.steps=TPL;renderPanel();break;
 case 'cancelscen':edit=null;renderPanel();break;
 case 'savescen':var ph=parseSteps(edit.steps);if(!ph.length){edit.err='اكتب خطوة واحدة على الأقل.';renderPanel();break}
  var resp={};Object.keys(edit.respond).forEach(function(k){var n=parseInt(edit.respond[k],10);if(n>0)resp[k]=n});if(!Object.keys(resp).length)resp={rr:1,pt:1};
  var sc={id:edit.id||('c'+uid()),title:edit.title.trim()||'خطة بدون اسم',summary:edit.summary.trim(),kind:edit.kind,respond:resp,phases:ph,review:edit.review.split('\n').map(function(x){return x.trim()}).filter(Boolean),custom:true},i=SITE.custom.map(function(x){return x.id}).indexOf(sc.id);
  if(i>=0)SITE.custom[i]=sc;else SITE.custom.push(sc);edit=null;save();startScen(sc.id);break;
 case 'delscen':SITE.custom=SITE.custom.filter(function(x){return x.id!==d.id});if(scenOpen===d.id){scenOpen=null;P.incident=null}save();renderAll();break;
 case 'endscen':scenOpen=null;P.incident=null;SITE.checks={};save();renderAll();break;
 case 'selrep':select('rep',d.id);tab='rep';renderBoard();renderPanel();break;
 case 'gorep':var r2=P.reports.filter(function(x){return x.id===d.id})[0];if(r2)flyTo(r2.lon,r2.lat,V.mpp);break;
 case 'delrep':snap();P.reports=P.reports.filter(function(x){return x.id!==d.id});selRep=null;save();renderAll();break;
 case 'copyrep':var r3=P.reports.filter(function(x){return x.id===d.id})[0];if(r3){var tx=RKIND[r3.kind]+' ['+PRIO[r3.prio]+']\n'+r3.title+'\n'+r3.time+'\n'+mgrs(r3.lat,r3.lon,5)+' ('+fmtLL(r3)+')\n\n'+r3.text;try{navigator.clipboard.writeText(tx).then(function(){toast('تم نسخ التقرير.')},function(){toast('تعذّر النسخ.')})}catch(e){toast('تعذّر النسخ.')}}break;
 case 'copy':var ta=$('#sumtxt');try{navigator.clipboard.writeText(ta.value).then(function(){$('#copyBtn').textContent='تم النسخ'},function(){ta.select()})}catch(e){ta.select()}break}}
function setTool(k,t){tool={k:k,t:t||''};draft=[];ddOpen=false;if(k!=='select')select(null);if(k==='calib'&&!P.img){tool={k:'select',t:''};toast('ارفع صورة أول من تبويب «التوزيع».')}renderAll()}
document.addEventListener('click',function(e){if(ddOpen&&!e.target.closest('.dd')){ddOpen=false;renderTools()}var b=e.target.closest('[data-act]');if(!b||b.disabled)return;if(b.dataset.act!=='reset1'&&confirmReset)confirmReset=false;act(b.dataset.act,b.dataset)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&ddOpen){ddOpen=false;renderTools()}});
function applyField(el){var d=el.dataset||{};
 if(el.id==='gotoq'){gotoQ=el.value;return true}
 if(el.id==='imgop'){if(P.img){P.img.op=parseFloat(el.value);save();renderBoard()}return true}
 if(d.sf&&edit){edit[d.sf]=el.value;return true}
 if(d.sr&&edit){edit.respond[d.sr]=el.value;return true}
 if(d.rf){var r=P.reports.filter(function(x){return x.id===selRep})[0];if(r){r[d.rf]=el.value;save();renderBoard();renderStrip()}return true}
 if(d.f){if(d.f==='label'){var u=selUnit();if(u)u.label=el.value}else if(d.f==='range'){var u2=selUnit(),v=parseFloat(el.value);if(u2&&v>0)u2.range=clamp(v,30,20000)}else if(d.f==='siteName'){SITE.name=el.value;renderStrip()}else if(d.f==='imgW'){var w=parseFloat(el.value);if(P.img&&w>=20){var k=w/P.img.w;P.img.w=w;P.img.h*=k}}save();renderBoard();return true}
 return false}
document.addEventListener('input',function(e){applyField(e.target)});
document.addEventListener('change',function(e){var t=e.target;
 if(t.dataset&&t.dataset.c){SITE.checks[t.dataset.c]=t.checked;save();return}
 if(t.id==='mapType'){S.map=t.value;if(t.value==='military')S.grid='mgrs';save();probeTiles();renderAll();return}
 if(t.id==='placeSel'){var p=PLACES[parseInt(t.value,10)];if(p){flyTo(p[1],p[2],p[3]);toast('الانتقال إلى: '+p[0])}return}
 if(t.id==='gridSel'){S.grid=t.value;save();renderBoard();return}
 if(t.id==='planfile'&&t.files&&t.files[0]){importPlan(t.files[0]);t.value='';return}
 if(t.id==='impfile2'&&t.files&&t.files[0]){importFile(t.files[0]);t.value='';return}
 if(t.id==='bgfile'&&t.files&&t.files[0]){setImg(t.files[0]);return}
 if(t.dataset&&(t.dataset.f||t.dataset.rf)&&t.tagName==='SELECT'){applyField(t);renderPanel();renderStrip();return}
 if(applyField(t)&&t.dataset&&(t.dataset.f||t.dataset.rf)&&['n','v','rd'].indexOf(t.dataset.f)<0){renderPanel()}});
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.id==='gotoq'){e.preventDefault();act('goto',{})}});
document.addEventListener('paste',function(e){var it=(e.clipboardData&&e.clipboardData.items)||[];for(var i=0;i<it.length;i++){if(it[i].type.indexOf('image')===0){var f=it[i].getAsFile();if(f){e.preventDefault();setImg(f);return}}}});

