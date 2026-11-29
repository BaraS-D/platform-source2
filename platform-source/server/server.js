'use strict';
/* منصة عمليات الشرطة — الخادم. بلا أي حزم خارجية: Node 22+ فقط (http, crypto, node:sqlite). */
const http = require('http'), https = require('https'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT = __dirname;
let cfg = {};
try { cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8')); } catch (e) {}
const PORT = +(process.env.PORT || cfg.port || 8080), HOST = process.env.HOST || cfg.host || '0.0.0.0';
const DATA = path.resolve(ROOT, process.env.DATA_DIR || cfg.dataDir || 'data');
const GKEY = process.env.GOOGLE_MAPS_KEY || cfg.googleKey || '';
const SECURE = !!(cfg.https || process.env.HTTPS_COOKIES);
fs.mkdirSync(DATA, { recursive: true });

/* مفتاح التوقيع: يُولَّد مرة واحدة ويُحفظ بملف داخل مجلد البيانات */
let SECRET; const sf = path.join(DATA, 'secret.key');
try { SECRET = fs.readFileSync(sf); } catch (e) { SECRET = crypto.randomBytes(32); fs.writeFileSync(sf, SECRET, { mode: 0o600 }); }

const db = new DatabaseSync(path.join(DATA, 'police-ops.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=OFF;
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS orgs(id TEXT PRIMARY KEY, parent TEXT, name TEXT NOT NULL, kind TEXT);
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, name TEXT NOT NULL, title TEXT, org TEXT, role TEXT NOT NULL, pass TEXT NOT NULL, active INTEGER DEFAULT 1, tv INTEGER DEFAULT 1, created INTEGER);
CREATE TABLE IF NOT EXISTS scenarios(id TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT, owner_name TEXT, owner_title TEXT, org TEXT, created INTEGER, updated INTEGER, updated_by TEXT, version INTEGER DEFAULT 1, meta TEXT, data TEXT);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, uid TEXT, uname TEXT, act TEXT, info TEXT);
CREATE INDEX IF NOT EXISTS sc_org ON scenarios(org);`);

const rid = () => crypto.randomBytes(6).toString('hex');
const q = (sql, ...a) => db.prepare(sql).all(...a);
const q1 = (sql, ...a) => db.prepare(sql).get(...a);
const run = (sql, ...a) => db.prepare(sql).run(...a);
const getMeta = k => { const r = q1('SELECT v FROM meta WHERE k=?', k); return r ? r.v : ''; };
const setMeta = (k, v) => run('INSERT INTO meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, v);
const audit = (u, act, info) => run('INSERT INTO audit(t,uid,uname,act,info) VALUES(?,?,?,?,?)', Date.now(), u ? u.id : '', u ? u.name : '', act, String(info || '').slice(0, 300));

/* كلمات السر: scrypt مع ملح عشوائي */
function hashPw(pw) { const s = crypto.randomBytes(16); return s.toString('hex') + ':' + crypto.scryptSync(pw, s, 32).toString('hex'); }
function checkPw(pw, st) { const [s, h] = String(st).split(':'); if (!s || !h) return false; const b = crypto.scryptSync(pw, Buffer.from(s, 'hex'), 32), c = Buffer.from(h, 'hex'); return b.length === c.length && crypto.timingSafeEqual(b, c); }

/* الجلسات: كوكي موقّع HMAC */
const SESSION_H = 12;
function mkToken(u) { const body = u.id + '.' + u.tv + '.' + (Date.now() + SESSION_H * 3600e3); return body + '.' + crypto.createHmac('sha256', SECRET).update(body).digest('base64url'); }
function userFromReq(req) {
  const m = /(?:^|;\s*)pop=([^;]+)/.exec(req.headers.cookie || ''); if (!m) return null;
  const p = m[1].split('.'); if (p.length !== 4) return null;
  const body = p.slice(0, 3).join('.'), sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  if (sig.length !== p[3].length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(p[3]))) return null;
  if (+p[2] < Date.now()) return null;
  const u = q1('SELECT * FROM users WHERE id=?', p[0]); if (!u || !u.active || String(u.tv) !== p[1]) return null; return u;
}
const cookie = (v, age) => 'pop=' + v + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age + (SECURE ? '; Secure' : '');

/* الجهات */
function orgs() { return q('SELECT id,parent,name,kind FROM orgs ORDER BY name'); }
function orgPath(id, list) { list = list || orgs(); const m = {}; list.forEach(o => m[o.id] = o); const out = []; let c = m[id], n = 0; while (c && n++ < 20) { out.unshift(c.name); c = m[c.parent]; } return out.join(' › '); }
function inSub(root, id, list) { list = list || orgs(); const m = {}; list.forEach(o => m[o.id] = o); let c = m[id], n = 0; while (c && n++ < 20) { if (c.id === root) return true; c = m[c.parent]; } return false; }
function pubUser(u, list) { return { id: u.id, username: u.username, name: u.name, title: u.title || '', org: u.org, orgPath: orgPath(u.org, list), role: u.role, active: !!u.active }; }
const ROLES = ['commander', 'officer']; /* مشرف، مُدخل بيانات. مدير المنصة واحد فقط (حساب admin) ولا يُنشأ غيره */
function canView(u, s, list) { return u.role === 'admin' || s.owner === u.id || ((u.role === 'commander' || u.role === 'viewer') && inSub(u.org, s.org, list)); }
function canEdit(u, s, list) { return u.role !== 'viewer' && (u.role === 'admin' || s.owner === u.id || (u.role === 'commander' && inSub(u.org, s.org, list))); }
function scMeta(s, u, list) { let meta = {}; try { meta = JSON.parse(s.meta || '{}'); } catch (e) {} return { id: s.id, name: s.name, owner: s.owner, ownerName: s.owner_name, ownerTitle: s.owner_title || '', org: s.org, orgPath: orgPath(s.org, list), created: s.created, updated: s.updated, updatedBy: s.updated_by || '', version: s.version, meta, canEdit: canEdit(u, s, list) }; }

/* حدّ محاولات الدخول */
const fails = new Map();
function tooMany(k) { const f = fails.get(k); return f && f.n >= 8 && Date.now() - f.t < 600e3; }
function addFail(k) { const f = fails.get(k); if (!f || Date.now() - f.t > 600e3) fails.set(k, { n: 1, t: Date.now() }); else { f.n++; f.t = Date.now(); } }

const send = (res, code, obj, hdr) => { const b = JSON.stringify(obj); res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, hdr || {})); res.end(b); };
const err = (res, code, msg) => send(res, code, { error: msg });
function body(req, max) { return new Promise((ok, no) => { let n = 0; const ch = []; req.on('data', c => { n += c.length; if (n > max) { no(new Error('big')); req.destroy(); } else ch.push(c); }); req.on('end', () => { try { ok(ch.length ? JSON.parse(Buffer.concat(ch).toString('utf8')) : {}); } catch (e) { no(new Error('json')); } }); req.on('error', no); }); }
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 200);

function sessionInfo(u) { return { setup: false, user: u ? pubUser(u) : null, cfg: { sub: getMeta('sub'), logo: getMeta('logo'), google: !!GKEY } }; }

/* تيل Google عبر الخادم حتى يبقى المفتاح سرياً */
const gsess = {};
function gReq(method, url, data) { return new Promise((ok, no) => { const u = new URL(url), r = https.request({ method, hostname: u.hostname, path: u.pathname + u.search, headers: data ? { 'Content-Type': 'application/json' } : {} }, rs => { const ch = []; rs.on('data', c => ch.push(c)); rs.on('end', () => ok({ code: rs.statusCode, type: rs.headers['content-type'], buf: Buffer.concat(ch) })); }); r.on('error', no); r.setTimeout(10000, () => r.destroy(new Error('timeout'))); if (data) r.write(data); r.end(); }); }
async function gSession(kind) { const s = gsess[kind]; if (s && s.exp > Date.now()) return s.id; const o = kind === 'sat' ? { mapType: 'satellite', language: 'ar', region: 'IQ' } : kind === 'hyb' ? { mapType: 'satellite', language: 'ar', region: 'IQ', layerTypes: ['layerRoadmap'] } : { mapType: 'roadmap', language: 'ar', region: 'IQ' }; const r = await gReq('POST', 'https://tile.googleapis.com/v1/createSession?key=' + encodeURIComponent(GKEY), JSON.stringify(o)); if (r.code !== 200) throw new Error('google ' + r.code); const j = JSON.parse(r.buf.toString()); gsess[kind] = { id: j.session, exp: Date.now() + 10 * 24 * 3600e3 }; return j.session; }

async function api(req, res, url) {
  const m = req.method, p = url.pathname.replace(/^\/api/, '') || '/', u = userFromReq(req);
  if (m !== 'GET' && m !== 'HEAD' && req.headers['x-requested-with'] !== 'pop') return err(res, 403, 'طلب مرفوض');
  let b = {};
  if (m === 'POST' || m === 'PUT' || m === 'PATCH') { try { b = await body(req, 8e6); } catch (e) { return err(res, 400, 'بيانات غير صالحة'); } }
  let mm;
  if (p === '/session' && m === 'GET') return send(res, 200, sessionInfo(u));

  if (p === '/login' && m === 'POST') {
    const un = str(b.username, 40).toLowerCase(), key = req.socket.remoteAddress + '|' + un;
    if (tooMany(key)) return err(res, 429, 'محاولات كثيرة. انتظر 10 دقائق.');
    const r = q1('SELECT * FROM users WHERE username=?', un);
    if (!r || !r.active || !checkPw(String(b.password || ''), r.pass)) { addFail(key); audit(null, 'login-fail', un); return err(res, 401, 'اسم المستخدم أو كلمة السر غير صحيحة'); }
    fails.delete(key); audit(r, 'login', ''); return send(res, 200, sessionInfo(r), { 'Set-Cookie': cookie(mkToken(r), SESSION_H * 3600) });
  }
  if (p === '/logout' && m === 'POST') { if (u) audit(u, 'logout', ''); return send(res, 200, { ok: 1 }, { 'Set-Cookie': cookie('', 0) }); }
  if (!u) return err(res, 401, 'سجّل الدخول أولاً');

  if (p === '/password' && m === 'POST') {
    if (!checkPw(String(b.old || ''), u.pass)) return err(res, 400, 'كلمة السر الحالية غير صحيحة'); if (String(b.new || '').length < 8) return err(res, 400, 'كلمة السر الجديدة أقل من 8 أحرف');
    run('UPDATE users SET pass=?,tv=tv+1 WHERE id=?', hashPw(String(b.new)), u.id); audit(u, 'password', ''); const nu = q1('SELECT * FROM users WHERE id=?', u.id);
    return send(res, 200, { ok: 1 }, { 'Set-Cookie': cookie(mkToken(nu), SESSION_H * 3600) });
  }
  if (p === '/cfg' && m === 'PUT') { if (u.role !== 'admin') return err(res, 403, 'للمدير فقط'); if (b.sub != null) setMeta('sub', str(b.sub, 120)); if (b.logo != null) { const l = String(b.logo); if (l.length > 400000) return err(res, 400, 'الشعار كبير'); if (l && !/^data:image\/(png|jpeg|webp|svg\+xml);base64,/.test(l)) return err(res, 400, 'صيغة الشعار غير مدعومة'); setMeta('logo', l); } audit(u, 'cfg', 'إعدادات المنصة'); return send(res, 200, sessionInfo(u).cfg); }

  /* الجهات */
  if (p === '/orgs' && m === 'GET') { const l = orgs(); return send(res, 200, l.map(o => Object.assign({}, o, { path: orgPath(o.id, l) }))); }
  if (p === '/orgs' && m === 'POST') {
    if (u.role !== 'admin') return err(res, 403, 'للمدير فقط'); const nm = str(b.name, 100); if (!nm) return err(res, 400, 'اكتب اسم الجهة'); if (!q1('SELECT 1 x FROM orgs WHERE id=?', b.parent)) return err(res, 400, 'الجهة الأم غير موجودة');
    const id = rid(); run('INSERT INTO orgs VALUES(?,?,?,?)', id, b.parent, nm, str(b.kind, 30)); audit(u, 'org-add', nm); return send(res, 200, { id });
  }
  if ((mm = /^\/orgs\/(\w+)$/.exec(p))) {
    if (u.role !== 'admin') return err(res, 403, 'للمدير فقط'); const o = q1('SELECT * FROM orgs WHERE id=?', mm[1]); if (!o) return err(res, 404, 'غير موجودة');
    if (m === 'PATCH') { run('UPDATE orgs SET name=?,kind=? WHERE id=?', str(b.name, 100) || o.name, b.kind != null ? str(b.kind, 30) : o.kind, o.id); audit(u, 'org-edit', o.name); return send(res, 200, { ok: 1 }); }
    if (m === 'DELETE') { if (!o.parent) return err(res, 400, 'لا يمكن حذف الجهة الرئيسية'); if (q1('SELECT 1 x FROM orgs WHERE parent=?', o.id) || q1('SELECT 1 x FROM users WHERE org=?', o.id) || q1('SELECT 1 x FROM scenarios WHERE org=?', o.id)) return err(res, 400, 'الجهة فيها جهات فرعية أو مستخدمون أو خطط'); run('DELETE FROM orgs WHERE id=?', o.id); audit(u, 'org-del', o.name); return send(res, 200, { ok: 1 }); }
  }

  /* المستخدمون */
  if (p === '/users' && m === 'GET') { const l = orgs(); return send(res, 200, q('SELECT * FROM users ORDER BY name').filter(r => u.role === 'admin' || r.id === u.id || (u.role === 'commander' && inSub(u.org, r.org, l))).map(r => pubUser(r, l))); }
  if (p === '/users' && m === 'POST') {
    if (u.role !== 'admin') return err(res, 403, 'للمدير فقط'); const un = str(b.username, 40).toLowerCase(), nm = str(b.name, 80), pw = String(b.password || '');
    if (!/^[a-z0-9._-]{3,40}$/.test(un)) return err(res, 400, 'اسم المستخدم: حروف إنجليزية وأرقام فقط'); if (!nm) return err(res, 400, 'اكتب الاسم'); if (pw.length < 8) return err(res, 400, 'كلمة السر أقل من 8 أحرف');
    if (ROLES.indexOf(b.role) < 0) return err(res, 400, 'اختر مشرف أو مُدخل بيانات. مدير المنصة واحد فقط.'); if (!q1('SELECT 1 x FROM orgs WHERE id=?', b.org)) return err(res, 400, 'اختر الجهة'); if (q1('SELECT 1 x FROM users WHERE username=?', un)) return err(res, 400, 'اسم المستخدم مستعمل');
    const id = rid(); run('INSERT INTO users(id,username,name,title,org,role,pass,created) VALUES(?,?,?,?,?,?,?,?)', id, un, nm, str(b.title, 60), b.org, b.role, hashPw(pw), Date.now()); audit(u, 'user-add', un); return send(res, 200, { id });
  }
  if ((mm = /^\/users\/(\w+)$/.exec(p))) {
    if (u.role !== 'admin') return err(res, 403, 'للمدير فقط'); const t = q1('SELECT * FROM users WHERE id=?', mm[1]); if (!t) return err(res, 404, 'غير موجود');
    if (m === 'PATCH') {
      const role = t.role === 'admin' ? 'admin' : (b.role != null ? b.role : t.role), act = b.active != null ? (b.active ? 1 : 0) : t.active; if (role !== t.role && ROLES.indexOf(role) < 0) return err(res, 400, 'اختر مشرف أو مُدخل بيانات. مدير المنصة واحد فقط.');
      if (t.id === u.id && (role !== 'admin' || !act)) return err(res, 400, 'لا تغيّر صلاحية حسابك أو تعطّله');
      const org = b.org != null ? b.org : t.org; if (!q1('SELECT 1 x FROM orgs WHERE id=?', org)) return err(res, 400, 'الجهة غير موجودة');
      let tv = t.tv + (act !== t.active ? 1 : 0), pass = t.pass; if (b.password) { if (String(b.password).length < 8) return err(res, 400, 'كلمة السر أقل من 8 أحرف'); pass = hashPw(String(b.password)); tv++; }
      run('UPDATE users SET name=?,title=?,org=?,role=?,active=?,pass=?,tv=? WHERE id=?', str(b.name, 80) || t.name, b.title != null ? str(b.title, 60) : t.title, org, role, act, pass, tv, t.id); audit(u, 'user-edit', t.username); return send(res, 200, { ok: 1 });
    }
    if (m === 'DELETE') { if (t.id === u.id) return err(res, 400, 'لا تحذف حسابك'); run('DELETE FROM users WHERE id=?', t.id); audit(u, 'user-del', t.username); return send(res, 200, { ok: 1 }); }
  }
  if (p === '/audit' && m === 'GET') { if (u.role !== 'admin') return err(res, 403, 'للمدير فقط'); return send(res, 200, q('SELECT t,uname,act,info FROM audit ORDER BY id DESC LIMIT 200')); }

  /* الخطط */
  if (p === '/scenarios' && m === 'GET') { const l = orgs(); return send(res, 200, q('SELECT id,name,owner,owner_name,owner_title,org,created,updated,updated_by,version,meta FROM scenarios ORDER BY updated DESC').filter(s => canView(u, s, l)).map(s => scMeta(s, u, l))); }
  if (p === '/scenarios' && m === 'POST') {
    if (u.role === 'viewer') return err(res, 403, 'حسابك للعرض فقط'); const nm = str(b.name, 120) || 'خطة بدون اسم', id = rid(), now = Date.now();
    run('INSERT INTO scenarios VALUES(?,?,?,?,?,?,?,?,?,?,?,?)', id, nm, u.id, u.name, u.title || '', u.org, now, now, u.name, 1, JSON.stringify(b.meta || {}), JSON.stringify(b.data || {})); audit(u, 'sc-add', nm); return send(res, 200, { id, version: 1 });
  }
  if ((mm = /^\/scenarios\/(\w+)$/.exec(p))) {
    const s = q1('SELECT * FROM scenarios WHERE id=?', mm[1]), l = orgs(); if (!s || !canView(u, s, l)) return err(res, 404, 'الخطة غير موجود');
    if (m === 'GET') { let data = {}; try { data = JSON.parse(s.data); } catch (e) {} return send(res, 200, Object.assign(scMeta(s, u, l), { data })); }
    if (!canEdit(u, s, l)) return err(res, 403, 'لا تملك صلاحية تعديل هذه الخطة');
    if (m === 'PUT') {
      if (b.version !== s.version) return send(res, 409, { error: 'عدّل غيرك هذه الخطة', version: s.version });
      const nm = str(b.name, 120) || s.name, now = Date.now(); run('UPDATE scenarios SET name=?,updated=?,updated_by=?,version=version+1,meta=?,data=? WHERE id=?', nm, now, u.name, JSON.stringify(b.meta || {}), JSON.stringify(b.data || {}), s.id); return send(res, 200, { version: s.version + 1, updated: now });
    }
    if (m === 'DELETE') { run('DELETE FROM scenarios WHERE id=?', s.id); audit(u, 'sc-del', s.name); return send(res, 200, { ok: 1 }); }
  }
  if ((mm = /^\/gtile\/(road|sat|hyb)\/(\d+)\/(\d+)\/(\d+)$/.exec(p)) && m === 'GET') {
    if (!GKEY) return err(res, 404, 'غير مفعّل');
    try { const sid = await gSession(mm[1]), r = await gReq('GET', `https://tile.googleapis.com/v1/2dtiles/${mm[2]}/${mm[3]}/${mm[4]}?session=${sid}&key=${encodeURIComponent(GKEY)}`); res.writeHead(r.code, { 'Content-Type': r.type || 'image/png', 'Cache-Control': 'private, max-age=3600' }); return res.end(r.buf); } catch (e) { return err(res, 502, 'تعذّر الاتصال بـ Google'); }
  }
  if (p === '/osm' && m === 'POST') {
    let raw; try { raw = (await body(req, 8000)).toString(); } catch (e) { return err(res, 413, 'الطلب كبير'); }
    const q = (/(?:^|&)data=([^&]*)/.exec(raw) || [])[1];
    if (!q) return err(res, 400, 'طلب غير صالح');
    try {
      const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + q, signal: AbortSignal.timeout(22000) });
      const buf = Buffer.from(await r.arrayBuffer());
      res.writeHead(r.ok ? 200 : 502, { 'Content-Type': 'application/json; charset=utf-8' }); return res.end(buf);
    } catch (e) { return err(res, 502, 'تعذّر جلب بيانات الخريطة'); }
  }
  if ((mm = /^\/elev\/(\d+)\/(\d+)\/(\d+)$/.exec(p)) && m === 'GET') {
    const z = +mm[1], x = +mm[2], y = +mm[3];
    if (z < 3 || z > 14 || x >= 2 ** z || y >= 2 ** z) return err(res, 400, 'إحداثيات غير صالحة');
    const key = z + '/' + x + '/' + y;
    try {
      let buf = ELEV_CACHE.get(key);
      if (!buf) {
        const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${key}.png`, { signal: AbortSignal.timeout(15000) });
        if (!r.ok) return err(res, 502, 'تعذّر جلب بيانات الارتفاع');
        buf = Buffer.from(await r.arrayBuffer());
        ELEV_CACHE.set(key, buf); if (ELEV_CACHE.size > 400) ELEV_CACHE.delete(ELEV_CACHE.keys().next().value);
      }
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=86400' }); return res.end(buf);
    } catch (e) { return err(res, 502, 'تعذّر جلب بيانات الارتفاع'); }
  }
  if ((mm = /^\/tile\/([a-z]+)\/(\d+)\/(\d+)\/(\d+)$/.exec(p)) && m === 'GET') {
    const src = TILE_SRC[mm[1]], z = +mm[2], x = +mm[3], y = +mm[4];
    if (!src || z > 19 || x >= 2 ** z || y >= 2 ** z) return err(res, 400, 'طلب غير صالح');
    const dir = path.join(DATA, 'tiles', mm[1], String(z), String(x)), file = path.join(dir, y + '.img');
    try {
      if (fs.existsSync(file)) { res.writeHead(200, { 'Content-Type': src.type, 'Cache-Control': 'private, max-age=604800' }); return res.end(fs.readFileSync(file)); }
      const r = await fetch(src.u.replace('{z}', z).replace('{x}', x).replace('{y}', y), { headers: { 'User-Agent': 'police-ops-platform/1.0' }, signal: AbortSignal.timeout(12000) });
      if (!r.ok) return err(res, 502, 'تعذّر جلب البلاطة');
      const buf = Buffer.from(await r.arrayBuffer());
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, buf);
      res.writeHead(200, { 'Content-Type': r.headers.get('content-type') || src.type, 'Cache-Control': 'private, max-age=604800' }); return res.end(buf);
    } catch (e) { return err(res, 502, 'تعذّر جلب البلاطة'); }
  }
  return err(res, 404, 'غير موجود');
}
const ELEV_CACHE = new Map();
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
const TILE_SRC = {
  streets: { u: ESRI + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}', type: 'image/jpeg' },
  sat: { u: ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', type: 'image/jpeg' },
  estopo: { u: ESRI + 'World_Topo_Map/MapServer/tile/{z}/{y}/{x}', type: 'image/jpeg' },
  labels: { u: ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', type: 'image/png' },
  osm: { u: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', type: 'image/png' },
  topo: { u: 'https://a.tile.opentopomap.org/{z}/{x}/{y}.png', type: 'image/png' },
  dark: { u: 'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png', type: 'image/png' }
};

/* الحساب القياسي: يُنشأ تلقائياً أول تشغيل، ويمكن استعادته دائماً بالأمر  node server.js --reset-admin */
function ensureAdmin(reset, pw) {
  let u = q1("SELECT * FROM users WHERE username='admin'");
  const pass = pw || process.env.ADMIN_PASSWORD || (!u && cfg.adminPassword) || crypto.randomBytes(9).toString('base64url');
  if (!u) {
    let root = q1("SELECT id FROM orgs WHERE parent='' OR parent IS NULL ORDER BY rowid LIMIT 1");
    if (!root) { const oid = rid(); run('INSERT INTO orgs VALUES(?,?,?,?)', oid, '', cfg.orgName || 'الجهة الرئيسية', 'root'); root = { id: oid }; if (cfg.orgName) setMeta('sub', cfg.orgName); }
    run('INSERT INTO users(id,username,name,title,org,role,pass,created) VALUES(?,?,?,?,?,?,?,?)', rid(), 'admin', 'مدير المنصة', '', root.id, 'admin', hashPw(pass), Date.now());
  } else if (reset) {
    run("UPDATE users SET pass=?, active=1, role='admin', tv=tv+1 WHERE id=?", hashPw(pass), u.id);
  } else return;
  audit(null, reset ? 'admin-reset' : 'admin-seed', 'admin');
  const note = 'اسم المستخدم: admin\nكلمة السر: ' + pass + '\n(غيّرها بعد أول دخول ثم احذف هذا الملف)\n';
  fs.writeFileSync(path.join(DATA, 'admin-initial.txt'), note, { mode: 0o600 });
  console.log('\n=== حساب مدير المنصة ===\n' + note + '=======================\n');
}
const ai = process.argv.indexOf('--reset-admin');
if (ai >= 0) { ensureAdmin(true, process.argv[ai + 1]); process.exit(0); }
ensureAdmin(false);

const INDEX = () => fs.readFileSync(path.join(ROOT, 'public', 'index.html'));
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https://server.arcgisonline.com https://tile.openstreetmap.org https://*.tile.opentopomap.org https://*.basemaps.cartocdn.com; connect-src 'self'; frame-ancestors 'none'";
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (url.pathname === '/' || url.pathname === '/index.html') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-cache' }); return res.end(INDEX()); }
    res.writeHead(404); res.end('404');
  } catch (e) { console.error(e); if (!res.headersSent) err(res, 500, 'خطأ في الخادم'); else res.end(); }
}).listen(PORT, HOST, () => console.log('منصة عمليات الشرطة تعمل على http://' + (HOST === '0.0.0.0' ? 'localhost' : HOST) + ':' + PORT + '  (البيانات: ' + DATA + ')'));
