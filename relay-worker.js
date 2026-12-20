const HTML = "<!doctype html><html lang=\"zh-Hant\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\"><meta name=\"apple-mobile-web-app-capable\" content=\"yes\"><meta name=\"robots\" content=\"noindex\"><title>皮皮中控</title><style>html,body{margin:0;background:#0b0f14;color:#e8edf3;font:15px/1.6 \"PingFang TC\",\"Microsoft JhengHei\",sans-serif}#boot{padding:calc(24px + env(safe-area-inset-top,0px)) 16px}</style></head><body><div id=\"boot\">連線中…</div><script>\n(async()=>{\n const boot=document.getElementById('boot');\n const key=(location.hash.match(/[a-f0-9]{32}/)||[])[0]||localStorage.getItem('pipiKey');\n if(!key){boot.textContent='網址少了密鑰，請從電腦中控的「📱 手機中控」複製完整網址。';return}\n localStorage.setItem('pipiKey',key);\n if(!/pipiConsole=1/.test(location.search)){location.replace('/?pipiConsole=1#'+key);return}\n const CORE='https://raw.githubusercontent.com/xsos32-design/pipi-script/main/pipi-core.js';\n const verOf=t=>((t||'').match(/CORE_VERSION = '([\\d.]+)'/)||[])[1]||'0.0.0';\n const cmp=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)-(y[i]||0)}return 0};\n let C=null;try{C=await caches.open('pipi')}catch(e){}\n const cget=async k=>{try{const r=C&&await C.match('/_c/'+k);return r?await r.text():null}catch(e){return null}};\n const cput=(k,t)=>{try{C&&C.put('/_c/'+k,new Response(t))}catch(e){}};\n const coreNet=fetch(CORE+'?t='+Math.floor(Date.now()/60000)).then(r=>r.ok?r.text():null).then(t=>t&&/CORE_VERSION/.test(t)?t:null).catch(()=>null);\n const store={};let ver=0;\n const pull=async()=>{const r=await fetch('/ph/'+key+'?since='+ver,{cache:'no-store'}).then(r=>r.json());if(r.err)throw new Error(r.err);Object.assign(store,r.set);ver=r.ver;return Object.keys(r.set).length};\n window.GM_getValue=(k,d)=>(k in store&&store[k]!==null)?JSON.parse(JSON.stringify(store[k])):d;\n window.GM_setValue=(k,v)=>{store[k]=v;fetch('/ph/'+key,{method:'POST',body:JSON.stringify({k,v})}).catch(()=>{})};\n window.GM_registerMenuCommand=()=>{};window.GM_info={script:{version:'phone'}};\n window.GM_xmlhttpRequest=o=>{fetch(o.url,{method:o.method||'GET',headers:o.headers,body:o.data}).then(r=>r.text().then(t=>o.onload&&o.onload({status:r.status,responseText:t}))).catch(e=>o.onerror&&o.onerror(e))};\n const [snap,coreC]=await Promise.all([cget('snap'),cget('core')]);\n let fromSnap=false;if(snap){try{const o=JSON.parse(snap);if(o&&o.set&&o.set.st1){Object.assign(store,o.set);ver=o.ver||0;fromSnap=true}}catch(e){}}\n const save=()=>{try{cput('snap',JSON.stringify({ver,set:store}))}catch(e){}};\n if(fromSnap){boot.textContent='讀取中…';pull().then(n=>{if(n)save()}).catch(()=>{})}\n else{\n  boot.textContent='第一次開啟，下載資料中…';\n  try{await pull();for(let i=0;i<30&&!('st1' in store);i++){boot.textContent='等電腦把資料傳上來…（電腦的遊戲視窗要開著，約 10 秒）';await new Promise(r=>setTimeout(r,2000));await pull();}}\n  catch(e){boot.textContent='連不上（'+e.message+'）。請先在電腦中控按一次「📱 手機中控」。';return}\n  if(!('st1' in store)){boot.textContent='電腦那邊沒有回應：請確認電腦開著、遊戲視窗開著，再重新整理這一頁。';return}\n  save();\n }\n setInterval(()=>pull().catch(()=>{}),1500);\n setInterval(save,60000);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});\n let code=coreC&&/CORE_VERSION/.test(coreC)?coreC:null;\n if(!code){boot.textContent='下載中控程式…';code=await coreNet;if(!code){boot.textContent='下載中控程式失敗，請重新整理。';return}cput('core',code)}\n else coreNet.then(t=>{if(t&&cmp(verOf(t),verOf(code))>0){cput('core',t);if(cmp(verOf(t),String(store.latestVer||'0.0.0'))>0)store.latestVer=verOf(t)}});\n boot.remove();(0,eval)(code);\n})();\n</script></body></html>\n";
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...CORS } });
const DENY = /^(pw|acc|coreCache|relayKey|relayLead|lastSlot)/;
const UP = 'INSERT INTO state(room,k,v,ver) VALUES(?,?,?,?) ON CONFLICT(room,k) DO UPDATE SET v=excluded.v, ver=excluded.ver';
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const w = u.pathname.match(/^\/w\/([a-f0-9]{16})$/);   // 手機主畫面小工具：只讀摘要（5 隻狀態、今天淨賺），不能下指令
    if (w) { const r = await env.DB.prepare('SELECT room FROM state WHERE k=? AND v=?').bind('wid', JSON.stringify(w[1])).first(); if (!r) return J({ err: 'not found' }, 404);
      const x = await env.DB.prepare('SELECT v FROM state WHERE room=? AND k=?').bind(r.room, 'wsum').first(); return J(x ? JSON.parse(x.v) : { err: 'no data' }); }
    const m = u.pathname.match(/^\/(pc|ph)\/([a-f0-9]{32})$/);
    if (!m) return u.pathname === '/' ? new Response(HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } }) : new Response('not found', { status: 404 });
    const who = m[1], room = m[2], db = env.DB, now = Date.now();
    let meta = await db.prepare('SELECT watch FROM meta WHERE room=?').bind(room).first();
    if (who === 'pc') {
      if (req.method !== 'POST') return J({ err: 'method' }, 405);
      const body = await req.json().catch(() => ({}));
      if (!meta) { const c = await db.prepare('SELECT COUNT(*) n FROM meta').first(); if (c.n >= 5) return J({ err: 'full' }, 403); await db.prepare('INSERT INTO meta(room,watch,seen) VALUES(?,0,?)').bind(room, now).run(); meta = { watch: 0 }; }
      const st = [], set = body.set || {};
      for (const k in set) { if (DENY.test(k)) continue; const v = JSON.stringify(set[k] === undefined ? null : set[k]); if (v.length > 900000) continue; st.push(db.prepare(UP).bind(room, k, v, now)); }
      if (st.length) await db.batch(st);
      const cm = await db.prepare('SELECT id,k,v FROM cmds WHERE room=? ORDER BY id').bind(room).all();
      if (cm.results.length) await db.prepare('DELETE FROM cmds WHERE room=? AND id<=?').bind(room, cm.results[cm.results.length - 1].id).run();
      return J({ watch: now - meta.watch < 90000, cmds: cm.results.map(r => ({ k: r.k, v: JSON.parse(r.v) })) });
    }
    if (!meta) return J({ err: '找不到這組密鑰' }, 404);
    if (req.method === 'POST') {
      const b = await req.json().catch(() => null);
      if (!b || typeof b.k !== 'string' || b.k.length > 40 || DENY.test(b.k)) return J({ err: 'key' }, 400);
      const v = JSON.stringify(b.v === undefined ? null : b.v); if (v.length > 200000) return J({ err: 'big' }, 400);
      await db.batch([db.prepare('INSERT INTO cmds(room,k,v) VALUES(?,?,?)').bind(room, b.k, v), db.prepare(UP).bind(room, b.k, v, now)]);
      return J({ ok: 1 });
    }
    if (now - meta.watch > 20000) await db.prepare('UPDATE meta SET watch=? WHERE room=?').bind(now, room).run();
    const since = +u.searchParams.get('since') || 0;
    const rows = await db.prepare('SELECT k,v,ver FROM state WHERE room=? AND ver>=?').bind(room, since).all();
    let ver = since; const set = {};
    for (const r of rows.results) { set[r.k] = JSON.parse(r.v); if (r.ver > ver) ver = r.ver; }
    return J({ ver, set });
  }
};
