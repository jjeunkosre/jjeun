/* KOSRE 업무도구 (공유용) — 공유된 건은 페이지에 포함, 내가 작성한 건은 이 브라우저에만 저장 */
window.WS_SHARED = true;
window.WS_SHARED_DATA = {};

/* 접속 코드 확인 */
(function () {
  var H = {"541793983f3b9330a80560b679db2a970c48a9e5592e3aa11b5342a438e3a634": "\uace0\uc544\ub984", "50d49fa0ed15adc9ea908f0856128aa0b3309e02edaa1ec49955d7a30b7e9891": "\uc774\uc131\uc6b0", "f86b98775f360effc473be0bcf96c2db769940c519f595571e56211f323c126c": "\ucd5c\uc601\ubbfc", "ab09a23686a84f960f5ba5dcc816fbdcaf16db321df06f645511c081eb8ded46": "\uc774\ud638\uc900", "13ff051e88d5283344aac5e49835482d4db32484a69d6748d0ba45ae01b0ff4e": "\uc7a5\uc9c0\uc740"};
  var KEY = '__ws_access';
  var hide = document.createElement('style'); hide.id = 'wsGateHide';
  hide.textContent = 'body>*:not(#wsGate){visibility:hidden!important}';
  (document.head || document.documentElement).appendChild(hide);
  function norm(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  async function hash(c) {
    var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('kosre-ws|' + norm(c)));
    return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
  }
  function get() { try { return localStorage.getItem(KEY) || sessionStorage.getItem(KEY); } catch (e) { return null; } }
  function put(c) { try { localStorage.setItem(KEY, c); } catch (e) {} try { sessionStorage.setItem(KEY, c); } catch (e) {} }
  function drop() { try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch (e) {} }
  function open() { var g = document.getElementById('wsGate'); if (g) g.remove(); hide.remove(); }
  function ask(msg) {
    var g = document.createElement('div'); g.id = 'wsGate';
    g.style.cssText = 'position:fixed;inset:0;z-index:200000;background:#ffffff;display:flex;align-items:center;justify-content:center;font-family:"Pretendard","Malgun Gothic",sans-serif';
    g.innerHTML = '<form style="background:#fff;border-radius:16px;box-shadow:0 8px 32px rgba(26,58,92,.12);padding:32px 30px 26px;width:320px;max-width:90vw;text-align:center">' +
      '<div style="font:700 22px Inter,sans-serif;color:#111111"><span style="color:#111111">KOSRE</span> 업무도구</div>' +
      '<p style="margin:10px 0 18px;font-size:13px;color:#64748b">받으신 접속 코드를 입력해 주세요.</p>' +
      '<input id="wsGateIn" autocomplete="off" spellcheck="false" style="width:100%;box-sizing:border-box;font:600 20px Inter,monospace;letter-spacing:4px;text-align:center;text-transform:uppercase;padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;outline:none">' +
      '<div id="wsGateMsg" style="min-height:20px;margin:8px 0 4px;font-size:12.5px;color:#dc2626"></div>' +
      '<button style="width:100%;font:600 15px inherit;font-family:inherit;padding:10px;border:none;border-radius:10px;background:#111111;color:#fff;cursor:pointer">들어가기</button>' +
      '<p style="margin:14px 0 0;font-size:11.5px;color:#94a3b8">코드는 장지은 주임에게 문의 부탁드립니다.</p></form>';
    document.body.appendChild(g);
    var inp = g.querySelector('#wsGateIn'), m = g.querySelector('#wsGateMsg');
    if (msg) m.textContent = msg;
    setTimeout(function () { inp.focus(); }, 0);
    g.querySelector('form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var c = norm(inp.value); if (!c) return;
      if (H[await hash(c)]) { put(c); open(); }
      else { m.textContent = '코드가 맞지 않습니다. 다시 확인해 주세요.'; inp.select(); }
    });
  }
  async function start() {
    var c = get();
    if (c && H[await hash(c)]) { open(); return; }
    if (c) drop();
    ask(c ? '접속 코드가 바뀌었습니다. 새 코드를 입력해 주세요.' : '');
    ownerCheck();
  }
  // 만든 사람(소유자)은 코드 없이 통과
  async function ownerCheck() {
    for (var t = 0; t < 40; t++) {
      if (window.claude && typeof window.claude.use === 'function') break;
      await new Promise(function (r) { setTimeout(r, 250); });
    }
    try {
      if (!window.claude || typeof window.claude.use !== 'function') return;
      var u = await window.claude.use('user');
      if (u && await u.isOwner()) open();
    } catch (e) {}
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
/* JIEUN Workspace 공통 모듈
 * - KVS: localStorage 대신 쓰는 저장소. 이 브라우저(캐시)와 Claude 서버(db)에 같이 저장
 * - uiAlert / uiConfirm / uiPrompt: 아티팩트에서 막힌 alert/confirm/prompt 대체
 * - saveFile: 아티팩트 downloads 기능으로 파일 저장
 */
(function () {
  'use strict';
  try { var hs = document.createElement('style'); hs.textContent = '.share-col,.list div button.shr{display:none!important}'; (document.head || document.documentElement).appendChild(hs); } catch (e) {}
  // Claude 다크 모드에서도 원래(밝은) 디자인 유지 — 체크박스·입력칸이 검게 보이는 문제 방지
  try {
    var cs = document.createElement('style');
    cs.textContent = ':root{color-scheme:light only}';
    (document.head || document.documentElement).appendChild(cs);
  } catch (e) {}
  // ───────── 저장소 ─────────
  var ls = null;
  try { ls = window.localStorage; ls.getItem('__t'); } catch (e) { ls = null; }
  var mem = new Map();
  var DIRTY = '__ws_dirty';
  var dirty = new Set();
  try { JSON.parse((ls && ls.getItem(DIRTY)) || '[]').forEach(function (k) { dirty.add(k); }); } catch (e) {}
  if (ls) {
    try {
      for (var i = 0; i < ls.length; i++) {
        var k = ls.key(i);
        if (k && k !== DIRTY && k.indexOf('__') !== 0) mem.set(k, ls.getItem(k));
      }
    } catch (e) {}
  }
  function lsSet(k, v) { try { ls && ls.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { ls && ls.removeItem(k); } catch (e) {} }
  function saveDirty() { lsSet(DIRTY, JSON.stringify(Array.from(dirty))); }

  var KVS = {
    getItem: function (k) { k = String(k); return mem.has(k) ? mem.get(k) : null; },
    setItem: function (k, v) {
      k = String(k); v = String(v);
      if (mem.get(k) === v) return;
      mem.set(k, v); lsSet(k, v); markDirty(k);
    },
    removeItem: function (k) {
      k = String(k);
      if (!mem.has(k)) return;
      mem.delete(k); lsDel(k); markDirty(k);
    },
    key: function (i) { var a = Array.from(mem.keys()); return i < a.length ? a[i] : null; },
    keys: function () { return Array.from(mem.keys()); },
    get length() { return mem.size; }
  };
  (function () {
    var SD = window.WS_SHARED_DATA || {};
    var bg = KVS.getItem, bs = KVS.setItem;
    function ids(k) { var s = new Set(); (SD[k] || []).forEach(function (r) { s.add(String(r.id)); }); return s; }
    KVS.getItem = function (k) {
      k = String(k); if (!SD[k]) return bg(k);
      var own = []; try { own = JSON.parse(bg('own:' + k) || '[]'); } catch (e) {}
      var s = ids(k);
      return JSON.stringify(SD[k].concat(own.filter(function (r) { return !s.has(String(r.id)); })));
    };
    KVS.setItem = function (k, v) {
      k = String(k); if (!SD[k]) return bs(k, v);
      var arr = []; try { arr = JSON.parse(v); } catch (e) {}
      var s = ids(k);
      bs('own:' + k, JSON.stringify(arr.filter(function (r) { return !s.has(String(r.id)); })));
    };
  })();
  window.KVS = KVS;

  // 문서 id: 키 해시 (한글·특수문자 키를 안전한 id로)
  function hash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 'k' + (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }
  var CHUNK = 60000; // 문서 1개 256KiB 제한 → 한글 기준 넉넉히 쪼갬

  var db = null, timer = null, writing = false;
  function markDirty(k) {
    dirty.add(k); saveDirty(); setStatus('saving');
    clearTimeout(timer); timer = setTimeout(flush, 600);
  }

  async function writeKey(k) {
    var id = hash(k);
    var ref = db.doc('kv/' + id);
    if (!mem.has(k)) {
      var old = await ref.get();
      var oldParts = old.exists ? (old.data().parts || 0) : 0;
      await ref.delete();
      for (var j = 1; j < oldParts; j++) await db.doc('kvp/' + id + '_' + j).delete();
      return;
    }
    var v = mem.get(k);
    var n = Math.max(1, Math.ceil(v.length / CHUNK));
    for (var p = 1; p < n; p++) {
      await db.doc('kvp/' + id + '_' + p).set({ v: v.slice(p * CHUNK, (p + 1) * CHUNK) });
    }
    await ref.set({ k: k, v: v.slice(0, CHUNK), parts: n, t: Date.now() });
  }

  async function flush() {
    if (!db) { setStatus(dbFailed ? 'local' : 'saving'); return; }
    if (writing) { clearTimeout(timer); timer = setTimeout(flush, 400); return; }
    writing = true;
    var keys = Array.from(dirty);
    var failed = false;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var snapshot = mem.get(k);
      try {
        await writeKey(k);
        if (mem.get(k) === snapshot) { dirty.delete(k); }
      } catch (e) {
        console.error('[ws] 저장 실패', k, e);
        failed = true;
        if (e && e.code === 'quota_exceeded') uiAlert('서버 저장 공간이 가득 찼습니다. 오래된 데이터를 정리해 주세요.');
      }
    }
    saveDirty();
    writing = false;
    if (dirty.size && !failed) { flush(); return; }
    setStatus(failed ? 'error' : 'saved');
  }
  window.addEventListener('pagehide', function () { if (dirty.size && db) flush(); });

  var dbFailed = false;
  async function sync() {
    try {
      throw new Error('shared mode');
    } catch (e) {
      dbFailed = true; db = null; setStatus('local');
      return;
    }
    try {
      var snap = await db.collection('kv').get();
      var remote = new Map();
      for (var i = 0; i < snap.docs.length; i++) {
        var d = snap.docs[i].data();
        if (!d || typeof d.k !== 'string') continue;
        var v = d.v || '';
        for (var p = 1; p < (d.parts || 1); p++) {
          var part = await db.doc('kvp/' + snap.docs[i].id + '_' + p).get();
          v += part.exists ? (part.data().v || '') : '';
        }
        remote.set(d.k, v);
      }
      var initDoc = await db.doc('meta/init').get();
      var initialized = initDoc.exists;
      var changed = false;
      // 서버 → 이 브라우저 (아직 못 올린 로컬 변경은 보존)
      remote.forEach(function (v, k) {
        if (dirty.has(k)) return;
        if (mem.get(k) !== v) { mem.set(k, v); lsSet(k, v); changed = true; }
      });
      Array.from(mem.keys()).forEach(function (k) {
        if (remote.has(k) || dirty.has(k)) return;
        if (initialized) { mem.delete(k); lsDel(k); changed = true; } // 다른 곳에서 삭제됨
        else dirty.add(k); // 첫 동기화: 이 브라우저 데이터 업로드
      });
      if (!initialized) await db.doc('meta/init').set({ at: new Date().toISOString() });
      saveDirty();
      if (dirty.size) flush(); else setStatus('saved');
      window.__wsSynced = true;
      if (changed) window.dispatchEvent(new Event('ws-synced'));
    } catch (e) {
      console.error('[ws] 동기화 실패', e);
      setStatus('error');
    }
  }
  window.wsReady = new Promise(function (res) { window.addEventListener('ws-ready', res, { once: true }); });
  setTimeout(function () { sync().finally(function () { window.dispatchEvent(new Event('ws-ready')); }); }, 0);

  // ───────── 상태 표시 ─────────
  var badge;
  function setStatus(s) {
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { setStatus(s); }); return; }
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'wsBadge';
      badge.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:99999;font:12px/1.2 "Noto Sans KR","Malgun Gothic",sans-serif;padding:6px 10px;border-radius:99px;background:#fff;border:1px solid #dde1e7;box-shadow:0 2px 8px rgba(0,0,0,.08);color:#475569;pointer-events:none';
      document.body.appendChild(badge);
    }
    var map = {
      saving: ['● 저장 중…', '#d97706'],
      saved: ['● 서버에 저장됨', '#16a34a'],
      local: ['● 내가 작성한 건은 이 브라우저에만 저장', '#475569'],
      error: ['● 서버 저장 실패 (다시 시도 중)', '#dc2626']
    }[s] || ['', '#475569'];
    badge.textContent = map[0];
    badge.style.color = map[1];
    if (s === 'error') { clearTimeout(timer); timer = setTimeout(flush, 5000); }
  }

  // ───────── 대화창 ─────────
  var css = '.wsdlg-ov{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.wsdlg{background:#fff;color:#1e293b;border-radius:14px;max-width:440px;width:100%;padding:22px 22px 16px;box-shadow:0 12px 40px rgba(0,0,0,.25);font:14px/1.6 "Noto Sans KR","Malgun Gothic",sans-serif}' +
    '.wsdlg p{margin:0 0 14px;white-space:pre-wrap;word-break:keep-all}' +
    '.wsdlg input{width:100%;box-sizing:border-box;font:inherit;font-size:15px;padding:9px 11px;border:1.5px solid #cbd5e1;border-radius:8px;margin-bottom:14px}' +
    '.wsdlg input:focus{outline:none;border-color:#111111}' +
    '.wsdlg .b{display:flex;gap:8px;justify-content:flex-end}' +
    '.wsdlg button{font:inherit;font-weight:600;padding:8px 18px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#1e293b;cursor:pointer;min-height:38px}' +
    '.wsdlg button.ok{background:#111111;border-color:#111111;color:#fff}';
  function injectCss() {
    if (document.getElementById('wsdlgcss')) return;
    var st = document.createElement('style'); st.id = 'wsdlgcss'; st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }
  function dialog(kind, msg, def) {
    return new Promise(function (resolve) {
      injectCss();
      var ov = document.createElement('div'); ov.className = 'wsdlg-ov';
      var box = document.createElement('div'); box.className = 'wsdlg';
      var p = document.createElement('p'); p.textContent = String(msg == null ? '' : msg); box.appendChild(p);
      var inp = null;
      if (kind === 'prompt') { inp = document.createElement('input'); inp.value = def == null ? '' : String(def); box.appendChild(inp); }
      var bar = document.createElement('div'); bar.className = 'b';
      var cancel = null;
      if (kind !== 'alert') { cancel = document.createElement('button'); cancel.textContent = '취소'; bar.appendChild(cancel); }
      var ok = document.createElement('button'); ok.className = 'ok'; ok.textContent = '확인'; bar.appendChild(ok);
      box.appendChild(bar); ov.appendChild(box); document.body.appendChild(ov);
      function done(val) { document.removeEventListener('keydown', onKey, true); ov.remove(); resolve(val); }
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(kind === 'prompt' ? null : kind === 'confirm' ? false : undefined); }
        else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); ok.click(); }
      }
      document.addEventListener('keydown', onKey, true);
      ok.onclick = function () { done(kind === 'prompt' ? inp.value : kind === 'confirm' ? true : undefined); };
      if (cancel) cancel.onclick = function () { done(kind === 'prompt' ? null : false); };
      setTimeout(function () { (inp || ok).focus(); if (inp) inp.select(); }, 0);
    });
  }
  window.uiAlert = function (m) { return dialog('alert', m); };
  window.uiConfirm = function (m) { return dialog('confirm', m); };
  window.uiPrompt = function (m, d) { return dialog('prompt', m, d); };
  window.alert = window.uiAlert; // 기존 alert 호출은 화면 안 알림으로

  // ───────── 파일 저장 ─────────
  var dlP = null;
  function getDownloads() {
    if (!dlP) dlP = (window.claude && typeof window.claude.use === 'function') ? window.claude.use('downloads').catch(function () { return null; }) : Promise.resolve(null);
    return dlP;
  }
  setTimeout(getDownloads, 0);
  function anchorDownload(filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); origClick.call(a);
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1500);
  }
  window.saveFile = async function (filename, data) {
    var blob = data instanceof Blob ? data : new Blob([data]);
    var dl = await getDownloads();
    if (!dl) { anchorDownload(filename, blob); return true; }
    try { await dl.save({ filename: filename, data: blob }); return true; }
    catch (e) {
      if (e && e.code === 'declined') return false;
      var msg = { rejected_extension: '이 파일 형식은 저장할 수 없습니다.', rate_limited: '이미 저장 창이 열려 있습니다. 잠시 후 다시 눌러주세요.', host_unavailable: '이 앱에서는 파일 저장이 안 됩니다. 컴퓨터 브라우저에서 열어주세요.' }[e && e.code];
      uiAlert(msg || ('파일 저장에 실패했습니다. (' + ((e && (e.code || e.message)) || '알 수 없음') + ')'));
      return false;
    }
  };
  // 기존 코드의 <a download href=blob:...>.click() 을 saveFile 로 연결
  var blobs = new Map();
  var origCreate = URL.createObjectURL.bind(URL);
  URL.createObjectURL = function (obj) { var u = origCreate(obj); if (obj instanceof Blob) blobs.set(u, obj); return u; };
  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download && blobs.has(this.href)) { window.saveFile(this.download, blobs.get(this.href)); return; }
    return origClick.call(this);
  };
})();
