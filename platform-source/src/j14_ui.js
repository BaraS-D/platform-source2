/* ===== v6: map-first layout, floating tools, explicit save, coordinates ===== */
var mmOpen=false;
function fitSvg(){var b=$('#board');if(!b||!b.clientWidth)return;var w=Math.round(b.clientWidth),h=Math.round(b.clientHeight);if(w<60||h<60||(w===VW&&h===VH))return;VW=w;VH=h;CX=w/2;CY=h/2;$('#svg').setAttribute('viewBox','0 0 '+w+' '+h);renderBoard()}
function layoutSync(){var a=$('#app');if(!a)return;a.classList.toggle('mv',curView==='map');var sb=$('#scnbar');if(sb)sb.hidden=(curView!=='map');fitSvg()}
(function(){var b=$('#board');if(window.ResizeObserver&&b){var t=0;new ResizeObserver(function(){cancelAnimationFrame(t);t=requestAnimationFrame(fitSvg)}).observe(b)}window.addEventListener('resize',function(){fitSvg()})})();
var _gv1=goView;goView=function(v,q){var r=_gv1(v,q);return Promise.resolve(r).then(function(x){layoutSync();return x})};
var _ra3=renderAll;renderAll=function(){_ra3();layoutSync()};

renderMapBar=function(){var h='<select id="mapType" aria-label="نوع الخريطة">'+MAPS.filter(function(m){return !m[2]||gOK(m[0])}).map(function(m){return '<option value="'+m[0]+'"'+(S.map===m[0]?' selected':'')+'>'+m[1]+'</option>'}).join('')+'</select>';
 h+='<select id="placeSel" aria-label="الانتقال إلى مكان"><option value="">الانتقال إلى…</option>'+PLACES.map(function(p,i){return (i===1?'<optgroup label="المحافظات">':'')+(i===19?'</optgroup><optgroup label="الحدود">':'')+'<option value="'+i+'">'+p[0]+'</option>'+(i===PLACES.length-1?'</optgroup>':'')}).join('')+'</select>';
 h+='<div class="gq"><input id="gotoq" dir="ltr" aria-label="إحداثيات أو MGRS" placeholder="33.31, 44.37  أو  38SMB4000069000" value="'+esc(gotoQ)+'"><button class="btn primary" data-act="goto">اذهب</button></div>';
 h+='<div class="dd mm"><button class="tbtn" data-act="mmtog" aria-expanded="'+mmOpen+'">'+lineIcon('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>')+'<span>المزيد</span></button><div class="dd-menu mmenu"'+(mmOpen?'':' hidden')+'>';
 h+='<label class="fld">الشبكة<select id="gridSel"><option value="none"'+(S.grid==='none'?' selected':'')+'>بدون</option><option value="ll"'+(S.grid==='ll'?' selected':'')+'>خطوط الطول والعرض</option><option value="mgrs"'+(S.grid==='mgrs'?' selected':'')+'>شبكة MGRS العسكرية</option></select></label>';
 h+='<label class="tbtn wide">'+lineIcon('<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>')+'<span>استيراد خريطة أو مواقع</span><input type="file" id="impfile2" accept=".geojson,.json,.kml,.kmz,.gpx,.csv,.txt,image/*" hidden></label>';
 h+='<button class="tbtn wide primary" data-act="export">'+lineIcon('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>')+'<span>تنزيل الخريطة مع الخطة</span></button>';
 h+='<button class="tbtn wide" data-act="exportplan">'+lineIcon('<path d="M6 3h9l4 4v14H6zM14 3v5h5"/>')+'<span>حفظ ملف الخطة</span></button><label class="tbtn wide">'+lineIcon('<path d="M4 7h6l2 2h8v10H4z"/>')+'<span>فتح ملف خطة</span><input type="file" accept=".json,application/json" id="planfile" hidden></label>';
 h+='<div class="links"><a id="lnkG" target="_blank" rel="noopener" href="#">فتح المكان في خرائط غوغل</a><a id="lnkO" target="_blank" rel="noopener" href="#">OpenStreetMap</a></div></div></div>';
 if(gotoErr)h+='<p class="err">'+esc(gotoErr)+'</p>';$('#mapbar').innerHTML=h};
renderTools=function(){var pl_=tool.k==='place',h='<div class="dd"><button class="tbtn primary" data-act="ddtoggle" aria-haspopup="true" aria-expanded="'+ddOpen+'">'+lineIcon('<path d="M12 5v14M5 12h14"/>')+'<span>'+(pl_?TYPES[tool.t].ar:'إضافة')+'</span></button><div class="dd-menu" role="menu"'+(ddOpen?'':' hidden')+'>';
 GROUPS.forEach(function(g){h+='<div class="dd-g">'+g[0]+'</div>';g[1].forEach(function(t){h+='<button class="dd-item" role="menuitem" data-act="tool" data-k="place" data-t="'+t+'">'+miniIcon(glyph(t))+'<div><b>'+TYPES[t].ar+'</b><span>'+TYPES[t].desc+'</span></div></button>'})});h+='</div></div>';
 function btn(k,t,name,icon){var on=tool.k===k&&(tool.t||'')===(t||'');h+='<button class="tbtn" data-act="tool" data-k="'+k+'" data-t="'+(t||'')+'" aria-pressed="'+on+'">'+miniIcon(icon)+'<span>'+name+'</span></button>'}
 h+='<button class="tbtn smart" data-act="suggest">'+lineIcon('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>')+'<span>اقترح توزيعاً</span></button>';
 btn('select','','تحريك','<path d="M-8 -10L8 2L1 3L4 11L0 12L-3 4L-8 8Z" fill="currentColor"/>');
 btn('perim','','الحدود','<polygon points="-11,-6 8,-11 12,6 -6,11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-dasharray="4 3"/>');
 btn('route','evac','إخلاء','<path d="M-12 9L8 -7" stroke="var(--rr)" stroke-width="3" stroke-dasharray="5 3" fill="none"/><path d="M13 -11L4 -10L10 -2Z" fill="var(--rr)"/>');
 btn('route','pat','دورية','<path d="M-12 -6H6Q12 -6 12 0Q12 6 6 6H-12" stroke="var(--pt)" stroke-width="3" stroke-dasharray="5 3" fill="none"/>');
 btn('erase','','ممحاة','<path d="M-4 11L-12 3L2 -11L12 -1L4 7H12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M-8 -1L6 -4" stroke="currentColor" stroke-width="2"/>');
 h+='<button class="tbtn" data-act="undo" title="تراجع (Ctrl+Z)">'+lineIcon('<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>')+'<span>تراجع</span></button><button class="tbtn" data-act="redo" title="إعادة (Ctrl+Y)">'+lineIcon('<path d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3"/>')+'<span>إعادة</span></button>';
 h+='<button class="tbtn" data-act="mkreport" title="إنشاء تقرير من معلومات الخريطة">'+lineIcon('<path d="M7 3h8l4 4v14H7zM14 3v5h5M10 13h6M10 17h6"/>')+'<span>تقرير</span></button>';$('#toolbar').innerHTML=h};
var _rs0=renderStrip;renderStrip=function(){_rs0();var s=$('#strip');if(!s)return;Array.prototype.slice.call(s.querySelectorAll('.chip')).forEach(function(c){if(/تقارير/.test(c.textContent))c.remove()});s.insertAdjacentHTML('beforeend',SITE.id?'<div class="chip"><span class="dot"></span>أنشأه <b>'+esc(SITE.owner||'')+'</b>'+(SITE.orgPath?' — '+esc(shortOrg(SITE.orgPath)):'')+'</div>':'')};
renderScnBar=function(){var el=$('#scnbar');if(!el)return;var h='';
 h+='<input class="scname" id="scname" aria-label="اسم الخطة" maxlength="120" value="'+esc(SITE.name)+'"'+(SITE.canEdit?'':' readonly')+'><span class="svst '+svState+'" id="svst"></span>';
 if(SITE.id&&SITE.canEdit)h+='<button class="tbtn save" data-act="savenow" title="حفظ الخطة الآن">'+lineIcon('<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>')+'<span>حفظ</span></button>';
 if(canMake())h+='<button class="tbtn" data-act="scnew">'+lineIcon('<path d="M12 5v14M5 12h14"/>')+'<span>خطة جديدة</span></button>';
 h+='<button class="tbtn" data-act="go" data-v="scenarios">'+lineIcon('<path d="M4 6h16M4 12h16M4 18h10"/>')+'<span>الخطط</span></button>';
 if(SITE.id&&!SITE.canEdit)h+='<div class="robanner"><b>'+(svState==='conflict'?'عدّل غيرك هذه الخطة أثناء عملك.':'عرض فقط.')+'</b> لن تُحفظ تعديلاتك.'+(canMake()?' <button class="btn primary" data-act="sccopycur">انسخها إلى خطة خاصة بك</button>':'')+(svState==='conflict'?' <button class="btn" data-act="screload">إعادة التحميل</button>':'')+'</div>';
 if(!SITE.id)h+='<div class="robanner">لا توجد خطة مفتوحة. افتح خطة من القائمة.</div>';
 el.innerHTML=h;paintSave()};
/* selected element bar with coordinates */
var _sb0=renderSelBar;renderSelBar=function(){_sb0();var u=selUnit(),el=$('#selbar');if(!u||!el)return;var c=el.querySelector('[data-act=dup]');
 var f='<label class="sbl crd">الموقع <input id="sb-coord" dir="ltr" data-xcoord="1" aria-label="إحداثيات العنصر" value="'+u.lat.toFixed(6)+', '+u.lon.toFixed(6)+'" title="خط العرض، خط الطول (أو MGRS)"></label><span class="note mg" dir="ltr">'+mgrs(u.lat,u.lon,4)+'</span>';
 if(c)c.insertAdjacentHTML('beforebegin',f);el.insertAdjacentHTML('beforeend','<button class="btn" data-act="tab" data-v="force">التفاصيل</button>')};
function applyCoord(el){var u=selUnit();if(!u)return;var g=parseGoto(el.value);if(!g||!isFinite(g.lat)||!isFinite(g.lon)){toast('صيغة الإحداثيات غير صحيحة. اكتب: خط العرض، خط الطول. أو رمز MGRS.');renderSelBar();return}snap();u.lat=+g.lat.toFixed(6);u.lon=+g.lon.toFixed(6);save();renderAll()}
document.addEventListener('change',function(e){if(e.target.id==='sb-coord'||e.target.id==='pn-coord')applyCoord(e.target)});
var _act5=act;act=function(a,d){switch(a){
 case 'eye':var pi=$('#g-pass'),eb=document.querySelector('.eye');if(pi){var show=pi.type==='password';pi.type=show?'text':'password';if(eb){eb.setAttribute('aria-pressed',show?'true':'false');eb.setAttribute('aria-label',show?'إخفاء كلمة السر':'إظهار كلمة السر')}}return;
 case 'mmtog':mmOpen=!mmOpen;renderMapBar();return;
 case 'ptog':var pn=$('#panel');pn.classList.toggle('open');return;
 case 'savenow':flush().then(function(){if(svState==='ok'||svState==='pend'&&!SITE.canEdit)toast('تم حفظ الخطة.');else if(svState==='ok'||scSnap()===svLast)toast('تم حفظ الخطة.');else toast('تعذّر حفظ الخطة، حاول مرة أخرى.')});return;
 default:_act5(a,d)}};
document.addEventListener('click',function(e){if(mmOpen&&!e.target.closest('.mm')){mmOpen=false;renderMapBar()}});

var _rss=renderStatus;renderStatus=function(){_rss();var e=$('#status');if(e&&tool.k==='select'&&!selId&&!selRoute&&!selPerim&&!selRep)e.innerHTML=''};
