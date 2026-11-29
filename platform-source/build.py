import os
B='src/'
def rd(f): return open(B+f,encoding='utf8').read()
order=['j2.js','v2_block.js','j3.js','j4.js','j5.js','j7.js','j6top.js','j8_api.js','j9a.js','j9b.js','j10_import.js','j11_force.js','j12_sim.js','j13_terrain.js','j14_ui.js','j15_report.js','j16_smart.js','j6b.js']
js='\n'.join(rd(f) for f in order)
layout=rd('v2_base.css')+'\n'+rd('new_layout.css')+'\n'+rd('v5.css')+'\n'+rd('v6.css')
mapcss=rd('v2_map.css')+'\n'+rd('new_map.css')
body=rd('body.html')
head_link='<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Noto+Kufi+Arabic:wght@600;700&display=swap">\n'
core='<style>\n'+layout+'\n</style>\n<style id="mapcss">\n'+mapcss+'\n</style>\n'+body+'\n<script>\n(function(){\n"use strict";\ndocument.documentElement.dir="rtl";document.documentElement.lang="ar";\n'+js+'\n})();\n</script>\n'
import os as _o
BR=open('brand_logo.b64').read()
core=core.replace("BRAND={logo:'',sub:'وزارة الداخلية - دائرة عمليات الوزارة'}","BRAND={logo:'"+BR+"',sub:'وزارة الداخلية - دائرة عمليات الوزارة'}")
art='<title>منصة عمليات الشرطة</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'+head_link+core
open('security-board-v5.html','w',encoding='utf8').write(art)
std='<!doctype html>\n<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light}body{margin:0;font-family:system-ui,sans-serif;font-size:14px}img{max-width:100%}[hidden]{display:none!important}</style>\n<title>منصة عمليات الشرطة</title>\n'+head_link+'</head><body>\n'+core+'</body></html>\n'
open('police-ops-platform.html','w',encoding='utf8').write(std)
os.makedirs('server/public',exist_ok=True)
open('server/public/index.html','w',encoding='utf8').write(std)
print(len(art),len(std))
