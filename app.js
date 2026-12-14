// 대구중구지역사회보장협의체 전자결재시스템 - 화면
const CFG = self.APP_CONFIG || {};
const DEMO = !CFG.API_URL || !CFG.FIREBASE || !CFG.FIREBASE.apiKey;
const FB_VER = '12.10.0';
const MAX_UPLOAD = 20 * 1024 * 1024; // 첨부 합계 20MB

const $app = document.getElementById('app');
const state = { me: null, members: [], box: 'todo', q: '', todoCount: 0, swReg: null, installEvt: null, fb: null };

/* ───────────── 공통 도우미 ───────────── */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICON = {
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
  bellOn: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a6 6 0 0 0-6 6c0 7-3 9-3 9h18s-3-2-3-9a6 6 0 0 0-6-6zm-1.7 19a1.94 1.94 0 0 0 3.4 0z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
  clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/></svg>',
  stamp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6v5a3 3 0 0 0 1 2l1 1v2H7v-2l1-1a3 3 0 0 0 1-2z"/><path d="M5 17h14v3H5z"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
  install: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
  google: '<svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>',
};
const statusChip = s => `<span class="chip ${{ '진행중': 'ing', '승인완료': 'done', '반려': 'rej', '회수': 'wd' }[s] || 'ing'}">${esc(s)}</span>`;
const fmtSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';

let toastTimer;
function toast(msg, ms = 2600) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
function busy(on, msg = '처리 중…') {
  let o = document.getElementById('overlay');
  if (on) {
    if (!o) { o = document.createElement('div'); o.id = 'overlay'; o.className = 'overlay'; document.body.appendChild(o); }
    o.innerHTML = `<div><div class="spinner"></div>${esc(msg)}</div>`;
  } else if (o) o.remove();
}

/* ───────────── 서버 호출 ───────────── */
async function api(action, payload = {}) {
  if (DEMO) return mockApi(action, payload);
  const user = state.fb.auth.currentUser;
  if (!user) throw new Error('로그인이 필요합니다.');
  const idToken = await user.getIdToken();
  const res = await fetch(CFG.API_URL, {
    method: 'POST', redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, idToken, ...payload }),
  });
  const body = await res.json();
  if (!body.ok) throw new Error(body.error || '오류가 발생했습니다.');
  return body.data;
}

/* ───────────── 시작 ───────────── */
async function boot() {
  if ('serviceWorker' in navigator) {
    try { state.swReg = await navigator.serviceWorker.register('./sw.js'); } catch (e) { console.warn('SW', e); }
    navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'open-doc') location.hash = '#/doc/' + e.data.docId; });
  }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); state.installEvt = e; if (state.me) renderRoute(); });
  window.addEventListener('hashchange', renderRoute);

  const qs = new URLSearchParams(location.search);
  if (qs.get('doc')) { location.hash = '#/doc/' + qs.get('doc'); history.replaceState(null, '', location.pathname + location.hash); }

  if (DEMO) {
    const who = localStorage.getItem('demo_user');
    if (who) return afterLogin(); else return renderLogin();
  }
  let mods;
  try {
    mods = await Promise.race([
      Promise.all([
        import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-auth.js`),
        import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-messaging.js`),
      ]),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 15000)),
    ]);
  } catch (e) {
    console.warn('firebase load', e);
    return renderBootError();
  }
  const [{ initializeApp }, authMod, msgMod] = mods;
  const app = initializeApp(CFG.FIREBASE);
  const auth = authMod.getAuth(app);
  await authMod.setPersistence(auth, authMod.browserLocalPersistence);
  let messaging = null;
  try { if (await msgMod.isSupported()) messaging = msgMod.getMessaging(app); } catch (e) { /* 지원 안 함 */ }
  state.fb = { app, auth, authMod, msgMod, messaging };
  try { await authMod.getRedirectResult(auth); } catch (e) { toast(loginErr(e)); }
  authMod.onAuthStateChanged(auth, u => { if (u) afterLogin(); else { state.me = null; renderLogin(); } });
}

// 구글 로그인 부품(www.gstatic.com)을 못 받아 오면 '불러오는 중'에서 멈추지 않고 안내를 띄웁니다.
function renderBootError() {
  $app.innerHTML = `<div class="login"><img src="icons/icon-192.png" alt=""><h1>앱을 열지 못했어요</h1>
    <p>구글 로그인 서버(www.gstatic.com)에 연결하지 못했어요.<br>인터넷 연결을 확인해 주세요. 회사 PC에서만 이렇다면 회사망이 막고 있을 수 있어요. 휴대폰 핫스팟으로 연결하거나 휴대폰에서 열어 주세요.</p>
    <button class="btn primary" id="retry">다시 시도</button></div>`;
  document.getElementById('retry').onclick = () => location.reload();
}

function loginErr(e) {
  const code = e && e.code || '';
  if (code.includes('unauthorized-domain')) return '이 주소가 Firebase 승인 도메인에 없어요. 안내서 4단계를 확인해 주세요.';
  if (code.includes('popup-closed')) return '로그인 창이 닫혔어요. 다시 눌러 주세요.';
  if (code.includes('network-request-failed')) return '구글 로그인 서버에 연결하지 못했어요. 인터넷 연결을 확인하거나, 회사망에서 막혔다면 휴대폰 핫스팟으로 연결해 다시 시도해 주세요.';
  return '로그인 실패: ' + (e.message || code);
}

async function signIn() {
  const { auth, authMod } = state.fb;
  const provider = new authMod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try { await authMod.signInWithPopup(auth, provider); }
  catch (e) {
    if (/popup-blocked|operation-not-supported|cancelled-popup/.test(e.code || '')) await authMod.signInWithRedirect(auth, provider);
    else toast(loginErr(e), 4000);
  }
}

async function signOut() {
  if (!confirm('로그아웃할까요?')) return;
  if (DEMO) { localStorage.removeItem('demo_user'); state.me = null; return renderLogin(); }
  const tok = localStorage.getItem('fcm_token');
  if (tok) { try { await api('unregisterToken', { token: tok }); } catch (e) { } localStorage.removeItem('fcm_token'); }
  await state.fb.authMod.signOut(state.fb.auth);
}

async function afterLogin() {
  $app.innerHTML = '<div class="loading" style="padding-top:40vh"><div class="spinner"></div>불러오는 중…</div>';
  try {
    const r = await api('me');
    state.me = r.me; state.members = r.members; state.myStamp = r.myStamp || '';
  } catch (e) {
    $app.innerHTML = `<div class="login"><img src="icons/icon-192.png" alt=""><h1>들어갈 수 없어요</h1><p>${esc(e.message)}</p>
      <button class="btn ghost" id="out">다른 계정으로 로그인</button></div>`;
    document.getElementById('out').onclick = () => DEMO ? (localStorage.removeItem('demo_user'), renderLogin()) : state.fb.authMod.signOut(state.fb.auth);
    return;
  }
  if (!location.hash) location.hash = '#/home';
  renderRoute();
  setupForegroundPush();
  refreshTokenSilently();
}

/* ───────────── 로그인 화면 ───────────── */
function renderLogin() {
  const demo = DEMO ? `<div class="demo-box"><b>체험 모드</b>입니다. 아직 서버가 연결되지 않아 데이터는 이 기기에만 임시로 저장돼요.
      아래에서 역할을 골라 결재 흐름을 미리 써 보세요.
      <select id="demoWho">${DEMO_USERS.map(u => `<option value="${u.email}">${u.title} (${u.name})</option>`).join('')}</select></div>` : '';
  $app.innerHTML = `<div class="login">
    <img src="icons/icon-192.png" alt="">
    <h1>${esc(CFG.TITLE || '전자결재시스템')}</h1>
    <p>사무국장 · 실무위원장 · 공동위원장 문서 결재</p>
    <button class="gbtn" id="signin">${ICON.google} Google 계정으로 로그인</button>
    ${demo}
  </div>`;
  document.getElementById('signin').onclick = () => {
    if (DEMO) { localStorage.setItem('demo_user', document.getElementById('demoWho').value); afterLogin(); }
    else signIn();
  };
}

/* ───────────── 라우팅 ───────────── */
function renderRoute() {
  if (!state.me) return;
  const h = location.hash.replace(/^#\/?/, '').split('/');
  if (h[0] === 'doc' && h[1]) return renderDoc(decodeURIComponent(h[1]));
  if (h[0] === 'stamp') return renderStamp();
  if (h[0] === 'event') return renderEvent(h[1] ? decodeURIComponent(h[1]) : null, h[2] || '');
  if (h[0] === 'home' || h[0] === '') { state.box = 'home'; return renderHome(); }
  if (h[0] === 'new') return renderCompose(h[1] ? decodeURIComponent(h[1]) : null);
  state.box = ['todo', 'mine', 'done', 'all', 'rej', 'fin'].includes(h[1]) ? h[1] : 'todo';
  renderList();
}

function header(withTabs) {
  const pushOn = localStorage.getItem('fcm_token') && 'Notification' in window && Notification.permission === 'granted';
  const pushBtn = DEMO ? '' : `<button class="icon-btn ${pushOn ? '' : 'attn'}" id="pushBtn" title="알림">${pushOn ? ICON.bellOn : ICON.bell + '<span>알림 켜기</span>'}</button>`;
  const tabs = withTabs ? `<nav class="tabs">
      ${[['home', '홈'], ['todo', '결재할 문서'], ['mine', '내가 올린 문서'], ['done', '결재한 문서'], ['all', '전체']].map(([k, l]) =>
        `<button class="tab ${state.box === k ? 'on' : ''}" data-box="${k}">${l}${k === 'todo' && state.todoCount ? `<span class="badge">${state.todoCount}</span>` : ''}</button>`).join('')}
    </nav>` : '';
  return `<header class="top"><div class="top-row">
      <div class="top-title"><b>${esc(CFG.TITLE)}</b><span>${esc(state.me.title)} ${esc(state.me.name)}${DEMO ? ' · 체험 모드' : ''}</span></div>
      ${pushBtn}
      <button class="icon-btn" id="stampBtn" title="내 도장·서명">${ICON.stamp}</button>
      <button class="icon-btn" id="outBtn" title="${DEMO ? '역할 바꾸기' : '로그아웃'}">${ICON.logout}</button>
    </div>${tabs}</header>`;
}

function bindHeader() {
  document.querySelectorAll('.tab').forEach(b => b.onclick = () => { location.hash = b.dataset.box === 'home' ? '#/home' : '#/list/' + b.dataset.box; });
  const pb = document.getElementById('pushBtn'); if (pb) pb.onclick = enablePush;
  document.getElementById('outBtn').onclick = signOut;
  document.getElementById('stampBtn').onclick = () => { location.hash = '#/stamp'; };
  const ib = document.getElementById('installBtn'); if (ib) ib.onclick = doInstall;
  const ix = document.getElementById('installX'); if (ix) ix.onclick = () => { localStorage.setItem('install_dismissed', '1'); ix.closest('.banner').remove(); };
}

/* ───────────── 목록 ───────────── */
async function renderList() {
  const box = state.box;
  const isStandalone = matchMedia('(display-mode: standalone)').matches;
  const installBanner = state.installEvt && !isStandalone && !localStorage.getItem('install_dismissed')
    ? `<div class="banner">${ICON.install}<p>휴대폰 홈 화면에 앱으로 설치하면 더 편해요.</p><button id="installBtn">설치</button><button class="x" id="installX">✕</button></div>` : '';
  const pushBanner = !DEMO && !(localStorage.getItem('fcm_token') && Notification.permission === 'granted')
    ? `<div class="banner">${ICON.bell}<p>결재 차례가 오면 휴대폰으로 알려 드릴게요.</p><button id="pushBanner">알림 켜기</button></div>` : '';
  $app.innerHTML = header(true) + `<main class="wrap">
      ${installBanner}${pushBanner}
      ${box === 'all' || box === 'done' || box === 'mine' ? `<div class="search"><input id="q" type="search" placeholder="제목, 문서번호, 기안자로 찾기" value="${esc(state.q)}"></div>` : ''}
      <div id="list" class="list"><div class="loading"><div class="spinner"></div>불러오는 중…</div></div>
    </main>
    <button class="fab" id="newBtn">${ICON.plus} 새 기안</button>`;
  bindHeader();
  const pbn = document.getElementById('pushBanner'); if (pbn) pbn.onclick = enablePush;
  document.getElementById('newBtn').onclick = () => { location.hash = '#/new'; };
  const q = document.getElementById('q');
  if (q) { let t; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { state.q = q.value; loadList(); }, 300); }; }
  loadList();
}

async function loadList() {
  const el = document.getElementById('list');
  try {
    const r = await api('list', { box: state.box, q: state.box === 'todo' ? '' : state.q });
    if (state.todoCount !== r.todoCount) {
      state.todoCount = r.todoCount;
      const t = document.querySelector('.tab[data-box=todo]');
      if (t) t.innerHTML = '결재할 문서' + (r.todoCount ? `<span class="badge">${r.todoCount}</span>` : '');
    }
    if (navigator.setAppBadge) { try { r.todoCount ? navigator.setAppBadge(r.todoCount) : navigator.clearAppBadge(); } catch (e) { } }
    if (!document.body.contains(el)) return;
    if (!r.docs.length) {
      const msg = { todo: '지금 결재할 문서가 없어요.', mine: '올린 문서가 없어요.', done: '결재한 문서가 없어요.', all: '문서가 없어요.', rej: '반려된 문서가 없어요.', fin: '완료된 문서가 없어요.' }[state.box];
      el.innerHTML = `<div class="empty">${ICON.inbox}<p>${state.q && state.box !== 'todo' ? '찾는 문서가 없어요.' : msg}</p></div>`;
      return;
    }
    el.innerHTML = r.docs.map(d => {
      const dots = d.line.slice(1).map((l, i) => `<span class="dot ${l.status === '승인' ? 'ok' : l.status === '반려' ? 'bad' : (d.status === '진행중' && d.step === i + 1 ? 'cur' : '')}"></span>`).join('');
      const cur = d.status === '진행중' && d.line[d.step] ? `${esc(d.line[d.step].title)} 결재 대기` : (d.doneAt ? esc(d.doneAt) : '');
      return `<button class="item" data-id="${esc(d.id)}">
        <div class="item-top"><span class="num">${esc(d.id)}</span>${statusChip(d.status)}${d.urgent ? '<span class="chip urgent">긴급</span>' : ''}
          ${d.fileCount ? `<span style="display:inline-flex;align-items:center;gap:2px"><span style="width:14px;height:14px;display:inline-block">${ICON.clip}</span>${d.fileCount}</span>` : ''}</div>
        <h3>${esc(d.title)}</h3>
        <div class="item-meta"><span>${esc(d.drafter)} · ${esc(d.createdAt.slice(5))}</span><span>· ${cur}</span><span class="dots">${dots}</span></div>
      </button>`;
    }).join('');
    el.querySelectorAll('.item').forEach(b => b.onclick = () => { location.hash = '#/doc/' + encodeURIComponent(b.dataset.id); });
  } catch (e) {
    el.innerHTML = `<div class="empty"><p>${esc(e.message)}</p><button class="btn ghost" onclick="location.reload()">다시 시도</button></div>`;
  }
}

/* ───────────── 문서 보기 ───────────── */
async function renderDoc(id) {
  $app.innerHTML = header(false) + `<main class="wrap"><div class="back-row"><button class="icon-btn" id="backBtn" style="background:#fff;color:var(--ink);box-shadow:var(--shadow)">${ICON.back}</button><b>문서 보기</b></div>
    <div id="doc"><div class="loading"><div class="spinner"></div>불러오는 중…</div></div></main>`;
  bindHeader();
  document.getElementById('backBtn').onclick = goBack;
  let d;
  try { d = await api('get', { id }); }
  catch (e) { document.getElementById('doc').innerHTML = `<div class="empty"><p>${esc(e.message)}</p></div>`; return; }

  const me = state.me.email;
  const myTurn = d.status === '진행중' && d.line[d.step] && d.line[d.step].email === me;
  const isDrafter = d.drafterEmail === me;
  const stamps = d.line.map((l, i) => {
    let seal;
    const img = d.stamps && d.stamps[i];
    if (img && (l.drafter || l.status === '승인')) seal = `<img class="seal-img" src="${img}" alt="${esc(l.name)} 도장">`;
    else if (l.drafter) seal = `<div class="seal">기안</div>`;
    else if (l.status === '승인') seal = `<div class="seal">승인</div>`;
    else if (l.status === '반려') seal = `<div class="seal bad">반려</div>`;
    else if (d.status === '진행중' && d.step === i) seal = `<div class="seal cur">차례</div>`;
    else seal = `<div class="seal wait">대기</div>`;
    return `<div class="stamp"><div class="role">${esc(l.title)}</div><div class="mark">${seal}</div><div class="nm">${esc(l.name)}</div><div class="dt">${esc((l.at || '').slice(5))}</div></div>`;
  }).join('');
  const canDelFile = d.drafterEmail === state.me.email && d.status !== '승인완료';
  const files = d.files.length ? `<div class="card"><p class="card-title">첨부파일 ${d.files.length}개</p><ul class="files">${d.files.map(f =>
    `<li class="file-row"><a href="${esc(f.url)}" target="_blank" rel="noopener">${ICON.file}<span class="nm">${esc(f.name)}</span><span class="sz">${f.size ? fmtSize(f.size) : ''}</span></a>${canDelFile ? `<button class="del-file" data-fid="${esc(f.id || '')}" data-name="${esc(f.name)}">삭제</button>` : ''}</li>`).join('')}</ul>
    ${d.folderUrl && !DEMO ? `<p class="sub" style="margin:10px 0 0"><a href="${esc(d.folderUrl)}" target="_blank" rel="noopener">구글드라이브 폴더 열기</a></p>` : ''}</div>` : '';
  const history = d.history.map(h => `<li><b>${esc(h.title)} ${esc(h.name)}</b> · ${esc(h.action)}<div class="when">${esc(h.at)}</div>${h.comment ? `<div class="cmt">${esc(h.comment)}</div>` : ''}</li>`).join('');

  let actions = '';
  const noStamp = !state.myStamp ? `<div class="banner" style="margin-bottom:10px">${ICON.stamp}<p>도장·서명을 등록하면 승인할 때 결재란에 바로 찍혀요.</p><button id="goStamp">등록</button></div>` : '';
  if (myTurn) actions = `<div class="actions">${noStamp}<textarea id="cmt" placeholder="의견 (반려할 때는 꼭 적어 주세요)"></textarea>
      <div class="btn-row"><button class="btn bad" id="rejBtn">반려</button><button class="btn ok" id="okBtn">승인</button></div></div>`;
  else if (isDrafter && d.status === '진행중') actions = `<div class="actions"><div class="btn-row"><button class="btn ghost" id="wdBtn">회수하기</button></div></div>`;
  else if (isDrafter && (d.status === '반려' || d.status === '회수')) actions = `<div class="actions"><div class="btn-row"><button class="btn bad" id="delDocBtn">문서 삭제</button><button class="btn primary" id="reBtn">고쳐서 다시 올리기</button></div></div>`;

  document.getElementById('doc').innerHTML = `
    <div class="card">
      <div class="item-top"><span class="num">${esc(d.id)}</span>${statusChip(d.status)}${d.urgent ? '<span class="chip urgent">긴급</span>' : ''}</div>
      <h2>${esc(d.title)}</h2>
      <div class="sub">기안 ${esc(d.drafter)} · ${esc(d.createdAt)}${d.originId ? ` · ${esc(d.originId)} 재기안` : ''}</div>
      <div style="margin-top:14px"><div class="stamps">${stamps}</div></div>
    </div>
    ${d.pdfUrl ? `<a class="pdf-link card" href="${esc(d.pdfUrl)}" target="_blank" rel="noopener">${ICON.file} 결재완료 문서(PDF) 보기</a>` : ''}
    ${d.content ? `<div class="card"><p class="card-title">내용</p><div class="content">${esc(d.content)}</div></div>` : ''}
    ${files}
    <div class="card"><p class="card-title">처리 기록</p><ul class="timeline">${history}</ul></div>
    ${actions}`;

  const act = async decision => {
    const comment = document.getElementById('cmt').value.trim();
    if (decision === '반려' && !comment) { toast('반려 사유를 적어 주세요.'); document.getElementById('cmt').focus(); return; }
    if (!confirm(`「${d.title}」 문서를 ${decision}할까요?`)) return;
    busy(true, decision + ' 처리 중…');
    try { await api('act', { id: d.id, decision, comment }); toast(decision === '승인' ? '승인했어요. 결재란에 도장이 찍혔어요.' : '반려했어요.'); await renderDoc(d.id); window.scrollTo(0, 0); }
    catch (e) { toast(e.message, 4000); }
    finally { busy(false); }
  };
  const gs = document.getElementById('goStamp'); if (gs) gs.onclick = () => { location.hash = '#/stamp'; };
  const ok = document.getElementById('okBtn'); if (ok) ok.onclick = () => act('승인');
  const rej = document.getElementById('rejBtn'); if (rej) rej.onclick = () => act('반려');
  const wd = document.getElementById('wdBtn'); if (wd) wd.onclick = async () => {
    if (!confirm('이 문서를 회수할까요? 결재가 멈추고, 고쳐서 다시 올릴 수 있어요.')) return;
    busy(true); try { await api('withdraw', { id: d.id }); toast('회수했어요.'); renderDoc(d.id); } catch (e) { toast(e.message, 4000); } finally { busy(false); }
  };
  const re = document.getElementById('reBtn'); if (re) re.onclick = () => { location.hash = '#/new/' + encodeURIComponent(d.id); };
  const dd = document.getElementById('delDocBtn'); if (dd) dd.onclick = async () => {
    if (!confirm(`「${d.title}」 문서를 완전히 삭제할까요?\n\n첨부파일과 드라이브 폴더, 결재 기록, 연결된 일정이 모두 지워지고 되돌릴 수 없어요.`)) return;
    busy(true, '삭제 중…'); try { await api('deleteDoc', { id: d.id }); toast('문서를 삭제했어요.'); location.hash = '#/home'; } catch (e) { toast(e.message, 4000); } finally { busy(false); }
  };
  document.querySelectorAll('.del-file').forEach(b => b.onclick = async () => {
    if (!confirm(`첨부파일 「${b.dataset.name}」을(를) 삭제할까요?\n드라이브에서도 지워지고, 위원장님들도 더 이상 볼 수 없어요.`)) return;
    busy(true, '삭제 중…'); try { await api('deleteFile', { id: d.id, fileId: b.dataset.fid }); toast('첨부파일을 삭제했어요.'); renderDoc(d.id); } catch (e) { toast(e.message, 4000); } finally { busy(false); }
  });
}

function goBack() { if (history.length > 1) history.back(); else location.hash = '#/home'; }

/* ───────────── 기안하기 ───────────── */
async function renderCompose(fromId) {
  let from = null;
  if (fromId) { try { from = await api('get', { id: fromId }); } catch (e) { } }
  const line = [state.me].concat(state.members.filter(m => m.email !== state.me.email));
  $app.innerHTML = header(false) + `<main class="wrap">
    <div class="back-row"><button class="icon-btn" id="backBtn" style="background:#fff;color:var(--ink);box-shadow:var(--shadow)">${ICON.back}</button><b>${from ? '고쳐서 다시 올리기' : '새 기안'}</b></div>
    <div class="card">
      <div class="field"><label for="title">제목</label><input type="text" id="title" maxlength="120" placeholder="예) 2027년 1월 정기회의 개최 계획" value="${esc(from ? from.title : '')}"></div>
      <div class="field"><label for="content">내용</label><textarea id="content" placeholder="결재 받을 내용을 적어 주세요. 문서 파일만 올려도 됩니다.">${esc(from ? from.content : '')}</textarea></div>
      <div class="field"><label>첨부파일</label>
        <label class="drop" for="fileIn">${ICON.clip}<b style="color:var(--ink)">파일 고르기</b><span>한글, 엑셀, PDF, 사진 등 (합계 20MB까지)</span></label>
        <input type="file" id="fileIn" multiple hidden>
        <ul class="files" id="fileList" style="margin-top:10px"></ul>
        ${from && from.files.length ? `<p class="sub">이전 문서의 첨부파일은 드라이브에 그대로 남아 있어요. 필요하면 다시 골라 주세요.</p>` : ''}
      </div>
      <div class="field"><label class="check"><input type="checkbox" id="urgent" ${from && from.urgent ? 'checked' : ''}> 긴급 문서로 표시</label></div>
      <div class="field"><label class="check"><input type="checkbox" id="withEv"> 회의·행사 일정도 함께 등록</label>
        <div id="evBox" class="ev-inline" hidden>
          <div class="row2"><input type="date" id="evDate"><input type="time" id="evTime"></div>
          <input type="text" id="evPlace" placeholder="장소 (예: 중구청 3층 대회의실)">
          <p class="sub" style="margin:4px 0 0">등록하면 세 분 모두 홈 화면에서 보고, 전날 저녁 6시와 당일 아침 7시에 알림을 받아요.</p>
        </div></div>
      <div class="field" style="margin-bottom:0"><label>결재선</label>
        <div class="line-preview">${line.map((m, i) => `${i ? '<span class="arrow">→</span>' : ''}<span class="p">${esc(m.title)} ${esc(m.name)}</span>`).join('')}</div></div>
    </div>
    <div class="actions"><div class="btn-row"><button class="btn primary" id="sendBtn">결재 올리기</button></div></div>
  </main>`;
  bindHeader();
  document.getElementById('backBtn').onclick = goBack;
  const picked = [];
  const listEl = document.getElementById('fileList');
  const draw = () => {
    listEl.innerHTML = picked.map((f, i) => `<li><div class="f">${ICON.file}<span class="nm">${esc(f.name)}</span><span class="sz">${fmtSize(f.size)}</span><button data-i="${i}">빼기</button></div></li>`).join('');
    listEl.querySelectorAll('button').forEach(b => b.onclick = () => { picked.splice(+b.dataset.i, 1); draw(); });
  };
  document.getElementById('fileIn').onchange = e => {
    for (const f of e.target.files) picked.push(f);
    e.target.value = '';
    const total = picked.reduce((s, f) => s + f.size, 0);
    if (total > MAX_UPLOAD) { toast('첨부 합계가 20MB를 넘어요. 일부를 빼 주세요.', 4000); }
    draw();
  };
  document.getElementById('withEv').onchange = e => { document.getElementById('evBox').hidden = !e.target.checked; };
  document.getElementById('sendBtn').onclick = async () => {
    const title = document.getElementById('title').value.trim();
    const content = document.getElementById('content').value.trim();
    if (!title) { toast('제목을 적어 주세요.'); document.getElementById('title').focus(); return; }
    if (picked.reduce((s, f) => s + f.size, 0) > MAX_UPLOAD) { toast('첨부 합계가 20MB를 넘어요.'); return; }
    if (!confirm(`${line[1] ? line[1].title : ''}에게 결재를 올릴까요?`)) return;
    busy(true, picked.length ? '파일 올리는 중…' : '결재 올리는 중…');
    try {
      const files = await Promise.all(picked.map(readFile));
      const ev = document.getElementById('withEv').checked ? { date: document.getElementById('evDate').value, time: document.getElementById('evTime').value, place: document.getElementById('evPlace').value.trim() } : null;
      if (ev && !ev.date) { busy(false); toast('일정 날짜를 골라 주세요.'); return; }
      const r = await api('create', { title, content, files, urgent: document.getElementById('urgent').checked, originId: from ? from.id : '', event: ev });
      toast(`${r.id} 문서를 올렸어요.`);
      location.hash = '#/doc/' + encodeURIComponent(r.id);
    } catch (e) { toast(e.message, 4000); }
    finally { busy(false); }
  };
}

function readFile(f) {
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok({ name: f.name, mimeType: f.type || 'application/octet-stream', size: f.size, data: String(r.result).split(',')[1] });
    r.onerror = () => no(new Error(f.name + ' 파일을 읽지 못했어요.'));
    r.readAsDataURL(f);
  });
}

/* ───────────── 홈 ───────────── */
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const dayLabel = ymd => { const [y, m, d] = ymd.split('-').map(Number); const w = new Date(y, m - 1, d).getDay(); return `${m}월 ${d}일 (${WD[w]})`; };
const addDays = (ymd, n) => { const [y, m, d] = ymd.split('-').map(Number); const t = new Date(y, m - 1, d + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };

async function renderHome() {
  $app.innerHTML = header(true) + `<main class="wrap wide"><div id="home"><div class="loading"><div class="spinner"></div>불러오는 중…</div></div></main>
    <button class="fab" id="newBtn">${ICON.plus} 새 기안</button>`;
  bindHeader();
  document.getElementById('newBtn').onclick = () => { location.hash = '#/new'; };
  let r;
  try { r = await api('home'); } catch (e) {
    if (/알 수 없는 요청/.test(e.message)) { toast('서버가 아직 예전 버전이라 결재함으로 열었어요.', 4000); location.replace('#/list/todo'); return; }
    document.getElementById('home').innerHTML = `<div class="empty"><p>${esc(e.message)}</p></div>`; return;
  }
  state.todoCount = r.counts.todo;
  const t = document.querySelector('.tab[data-box=todo]'); if (t) t.innerHTML = '결재할 문서' + (r.counts.todo ? `<span class="badge">${r.counts.todo}</span>` : '');
  if (navigator.setAppBadge) { try { r.counts.todo ? navigator.setAppBadge(r.counts.todo) : navigator.clearAppBadge(); } catch (e) { } }
  const me = state.me;
  const isStandalone = matchMedia('(display-mode: standalone)').matches;
  const banners = [
    state.installEvt && !isStandalone && !localStorage.getItem('install_dismissed') ? `<div class="banner">${ICON.install}<p>휴대폰 홈 화면에 앱으로 설치하면 더 편해요.</p><button id="installBtn">설치</button><button class="x" id="installX">✕</button></div>` : '',
    !DEMO && !(localStorage.getItem('fcm_token') && 'Notification' in window && Notification.permission === 'granted') ? `<div class="banner">${ICON.bell}<p>결재 차례와 오늘 일정을 휴대폰으로 알려 드릴게요.</p><button id="pushBanner">알림 켜기</button></div>` : '',
    !state.myStamp ? `<div class="banner">${ICON.stamp}<p>도장·서명을 등록하면 승인할 때 결재란에 찍혀요.</p><button id="stampBanner">등록</button></div>` : '',
  ].join('');
  // 2주 일정: 오늘, 내일은 항상 보이고 나머지는 일정 있는 날만
  const byDay = {}; r.events.forEach(e => (byDay[e.date] = byDay[e.date] || []).push(e));
  const days = []; for (let i = 0; i < 14; i++) { const d = addDays(r.today, i); if (i < 2 || byDay[d]) days.push(d); }
  const evHtml = days.map((d, i) => `<div class="day ${i === 0 ? 'today' : ''}"><div class="day-h">${i === 0 ? '오늘 · ' : i === 1 ? '내일 · ' : ''}${dayLabel(d)}</div>
      ${(byDay[d] || []).map(e => `<button class="ev" data-id="${esc(e.id)}"><span class="ev-t">${esc(e.time || '종일')}</span><span class="ev-b"><b>${esc(e.title)}</b>${e.place ? `<span>${esc(e.place)}</span>` : ''}</span>${e.docId ? `<span class="chip ing">${esc(e.docId)}</span>` : ''}</button>`).join('') || `<div class="ev none">일정 없음</div>`}
    </div>`).join('');
  const tiles = [['mine', 'drafting', '기안 진행', 'gray'], ['todo', 'todo', '결재 대기', 'blue'], ['rej', 'rejected', '반려 문서', 'red'], ['fin', 'done', '완료 문서', 'green']]
    .map(([box, k, l, c]) => `<button class="tile ${c}" data-box="${box}"><span class="tile-n">${r.counts[k]}</span><span class="tile-l">${l}</span></button>`).join('');
  const recent = r.recent.length ? r.recent.map(d => `<button class="row" data-id="${esc(d.id)}"><span class="num">${esc(d.id)}</span><span class="rt">${esc(d.title)}</span>${statusChip(d.status)}<span class="rd">${esc(d.drafter)} · ${esc(d.createdAt.slice(5, 10))}</span></button>`).join('')
    : '<div class="empty" style="padding:24px">아직 올라온 문서가 없어요.</div>';
  document.getElementById('home').innerHTML = `${banners}
    <div class="home-grid">
      <section class="card profile">
        <div class="avatar">${esc((me.name || '?').slice(0, 1))}</div>
        <div><b class="pn">${esc(me.name)}님</b><div class="sub">${esc(me.title)} · 중구지역사회보장협의체</div><div class="sub">${esc(me.email)}</div></div>
        <div class="pd">${ICON.cal} ${dayLabel(r.today)}</div>
      </section>
      <section class="card sched">
        <div class="card-head"><p class="card-title">다가오는 일정</p><button class="mini" id="addEv">${ICON.plus} 일정 추가</button></div>
        ${evHtml}
      </section>
      <section class="card docs-c"><p class="card-title">내 문서</p><div class="tiles">${tiles}</div></section>
      <section class="card recent"><p class="card-title">최근 문서</p><div class="rows">${recent}</div></section>
    </div>`;
  bindHeader();
  const pb = document.getElementById('pushBanner'); if (pb) pb.onclick = enablePush;
  const sb = document.getElementById('stampBanner'); if (sb) sb.onclick = () => { location.hash = '#/stamp'; };
  document.getElementById('addEv').onclick = () => { location.hash = '#/event'; };
  document.querySelectorAll('.ev[data-id]').forEach(b => b.onclick = () => { location.hash = '#/event/' + encodeURIComponent(b.dataset.id); });
  document.querySelectorAll('.tile').forEach(b => b.onclick = () => { location.hash = '#/list/' + b.dataset.box; });
  document.querySelectorAll('.row').forEach(b => b.onclick = () => { location.hash = '#/doc/' + encodeURIComponent(b.dataset.id); });
}

async function renderEvent(id) {
  let ev = { date: '', time: '', title: '', place: '', memo: '' };
  if (id) { try { const r = await api('events', {}); ev = r.events.find(e => e.id === id) || ev; } catch (e) { } }
  $app.innerHTML = header(false) + `<main class="wrap">
    <div class="back-row"><button class="icon-btn" id="backBtn" style="background:#fff;color:var(--ink);box-shadow:var(--shadow)">${ICON.back}</button><b>${id ? '일정 고치기' : '일정 추가'}</b></div>
    <div class="card">
      <div class="field"><label for="eTitle">제목</label><input type="text" id="eTitle" maxlength="80" placeholder="예) 실무협의체 정기회의" value="${esc(ev.title)}"></div>
      <div class="field"><label>날짜·시간</label><div class="row2"><input type="date" id="eDate" value="${esc(ev.date)}"><input type="time" id="eTime" value="${esc(ev.time)}"></div></div>
      <div class="field"><label for="ePlace">장소</label><input type="text" id="ePlace" maxlength="80" placeholder="예) 중구청 3층 대회의실" value="${esc(ev.place)}"></div>
      <div class="field" style="margin-bottom:0"><label for="eMemo">메모</label><textarea id="eMemo" style="min-height:90px" placeholder="준비물, 참석 대상 등">${esc(ev.memo)}</textarea></div>
      ${ev.docId ? `<p class="sub" style="margin:10px 0 0">관련 문서: <a href="#/doc/${encodeURIComponent(ev.docId)}">${esc(ev.docId)}</a></p>` : ''}
    </div>
    <p class="sub">등록하면 다른 두 분께 바로 알림이 가고, 전날 저녁 6시와 당일 아침 7시에 세 분 모두 다시 알려 드려요.</p>
    <div class="actions"><div class="btn-row">${id ? '<button class="btn bad" id="delEv">삭제</button>' : ''}<button class="btn primary" id="saveEv">저장</button></div></div>
  </main>`;
  bindHeader();
  document.getElementById('backBtn').onclick = goBack;
  document.getElementById('saveEv').onclick = async () => {
    const p = { id: id || '', title: document.getElementById('eTitle').value.trim(), date: document.getElementById('eDate').value, time: document.getElementById('eTime').value,
      place: document.getElementById('ePlace').value.trim(), memo: document.getElementById('eMemo').value.trim(), docId: ev.docId || '' };
    if (!p.title) return toast('제목을 적어 주세요.');
    if (!p.date) return toast('날짜를 골라 주세요.');
    busy(true); try { await api('saveEvent', p); toast('일정을 저장했어요.'); location.hash = '#/home'; } catch (e) { toast(e.message, 4000); } finally { busy(false); }
  };
  const del = document.getElementById('delEv');
  if (del) del.onclick = async () => {
    if (!confirm('이 일정을 지울까요?')) return;
    busy(true); try { await api('deleteEvent', { id }); toast('지웠어요.'); location.hash = '#/home'; } catch (e) { toast(e.message, 4000); } finally { busy(false); }
  };
}

function demoDay(n) { const t = new Date(Date.now() + n * 86400000); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }
function demoEvents(s) {
  if (!s.events) s.events = [
    { id: 'e1', date: demoDay(0), time: '14:00', title: '사회적고립예방분과 6차 회의', place: '중구청 3층 소회의실', memo: '', docId: '', by: '김사무' },
    { id: 'e2', date: demoDay(3), time: '10:30', title: '실무협의체 정기회의', place: '중구종합사회복지관', memo: '', docId: '', by: '김사무' },
  ];
  return s.events;
}

/* ───────────── 내 도장·서명 ───────────── */
function renderStamp() {
  $app.innerHTML = header(false) + `<main class="wrap">
    <div class="back-row"><button class="icon-btn" id="backBtn" style="background:#fff;color:var(--ink);box-shadow:var(--shadow)">${ICON.back}</button><b>내 도장·서명</b></div>
    <div class="card">
      <p class="card-title">지금 등록된 도장</p>
      <div class="stamp-box" id="cur">${state.myStamp ? `<img src="${state.myStamp}" alt="내 도장">` : '<span class="sub">아직 없어요. 등록 전에는 결재란에 「승인」 글자가 찍혀요.</span>'}</div>
      ${state.myStamp ? '<button class="btn ghost" id="delBtn" style="margin-top:10px;width:100%">등록한 도장 지우기</button>' : ''}
    </div>
    <div class="card">
      <p class="card-title">새로 등록하기</p>
      <p class="sub" style="margin:0 0 10px">흰 종이에 도장을 찍거나 서명한 뒤 사진을 찍어 올리세요. 도장 부분만 잘라 올리면 가장 깔끔해요.</p>
      <label class="drop" for="imgIn">${ICON.stamp}<b style="color:var(--ink)">사진 고르기 / 찍기</b><span>PNG, JPG</span></label>
      <input type="file" id="imgIn" accept="image/*" hidden>
      <div id="edit" hidden>
        <div class="stamp-box checker" style="margin-top:12px"><canvas id="cv"></canvas></div>
        <label class="check" style="margin-top:10px"><input type="checkbox" id="clearBg" checked> 흰 배경 지우기 (종이 바탕을 투명하게)</label>
        <label class="field" style="display:block;margin-top:10px"><span class="sub">배경을 지우는 정도</span><input type="range" id="thr" min="150" max="250" value="215" style="width:100%"></label>
        <button class="btn primary" id="saveBtn" style="width:100%;margin-top:6px">이 도장으로 등록</button>
      </div>
    </div>
    <p class="sub">도장 이미지는 사무국장 구글드라이브의 비공개 폴더에만 보관되고, 결재란과 결재완료 PDF에만 쓰여요. 이미 결재한 문서는 도장을 바꿔도 그때의 도장이 그대로 남아요.</p>
  </main>`;
  bindHeader();
  document.getElementById('backBtn').onclick = goBack;
  const del = document.getElementById('delBtn');
  if (del) del.onclick = async () => {
    if (!confirm('등록한 도장을 지울까요?')) return;
    busy(true); try { await api('deleteStamp'); state.myStamp = ''; toast('지웠어요.'); renderStamp(); } catch (e) { toast(e.message, 4000); } finally { busy(false); }
  };
  let srcImg = null;
  const cv = document.getElementById('cv');
  const draw = () => {
    if (!srcImg) return;
    // 여백을 잘라내고 최대 360px로 줄입니다.
    const max = 360, sc = Math.min(1, max / Math.max(srcImg.width, srcImg.height));
    const w = Math.round(srcImg.width * sc), h = Math.round(srcImg.height * sc);
    const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
    const tx = tmp.getContext('2d'); tx.drawImage(srcImg, 0, 0, w, h);
    const im = tx.getImageData(0, 0, w, h), px = im.data, thr = +document.getElementById('thr').value;
    const clear = document.getElementById('clearBg').checked;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4, lum = 0.3 * px[k] + 0.59 * px[k + 1] + 0.11 * px[k + 2];
      if (clear) { if (lum >= thr) px[k + 3] = 0; else if (lum > thr - 40) px[k + 3] = Math.round(255 * (thr - lum) / 40); }
      if (px[k + 3] > 30) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    tx.putImageData(im, 0, 0);
    if (x1 < 0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
    const pad = 4; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    cv.width = x1 - x0 + 1; cv.height = y1 - y0 + 1;
    cv.getContext('2d').drawImage(tmp, x0, y0, cv.width, cv.height, 0, 0, cv.width, cv.height);
  };
  document.getElementById('imgIn').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => { srcImg = img; document.getElementById('edit').hidden = false; draw(); URL.revokeObjectURL(img.src); };
    img.onerror = () => toast('이미지를 열지 못했어요.');
    img.src = URL.createObjectURL(f);
  };
  document.getElementById('clearBg').onchange = draw;
  document.getElementById('thr').oninput = draw;
  document.getElementById('saveBtn').onclick = async () => {
    const data = cv.toDataURL('image/png').split(',')[1];
    busy(true, '도장 등록 중…');
    try { const r = await api('saveStamp', { data }); state.myStamp = r.myStamp; toast('도장을 등록했어요. 이제 승인하면 결재란에 찍혀요.'); renderStamp(); }
    catch (e) { toast(e.message, 4000); } finally { busy(false); }
  };
}

/* ───────────── 앱 설치 ───────────── */
async function doInstall() {
  if (!state.installEvt) return;
  state.installEvt.prompt();
  const { outcome } = await state.installEvt.userChoice;
  state.installEvt = null;
  if (outcome === 'accepted') toast('홈 화면에 설치했어요.');
  renderRoute();
}

/* ───────────── 푸시 알림 ───────────── */
async function enablePush() {
  if (DEMO) return toast('체험 모드에서는 알림이 꺼져 있어요.');
  if (!('Notification' in window) || !state.fb.messaging) return toast('이 브라우저는 알림을 지원하지 않아요. 크롬으로 열어 주세요.', 4000);
  if (localStorage.getItem('fcm_token') && Notification.permission === 'granted') {
    try { await api('registerToken', { token: localStorage.getItem('fcm_token'), device: navigator.userAgent.slice(0, 120) }); } catch (e) { }
    return toast('알림이 켜져 있어요.');
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return toast('알림이 차단되어 있어요. 크롬 설정 > 사이트 설정 > 알림에서 허용해 주세요.', 5000);
  busy(true, '알림 연결 중…');
  try { await registerPush(); toast('알림을 켰어요. 결재 차례가 오면 알려 드릴게요.'); renderRoute(); }
  catch (e) { toast('알림 연결 실패: ' + e.message, 5000); }
  finally { busy(false); }
}

async function registerPush() {
  const { msgMod, messaging } = state.fb;
  const reg = state.swReg || await navigator.serviceWorker.ready;
  const token = await msgMod.getToken(messaging, { vapidKey: CFG.VAPID_KEY, serviceWorkerRegistration: reg });
  if (!token) throw new Error('알림 토큰을 받지 못했어요.');
  await api('registerToken', { token, device: navigator.userAgent.slice(0, 120) });
  localStorage.setItem('fcm_token', token);
}

async function refreshTokenSilently() {
  if (DEMO || !state.fb.messaging || !('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const old = localStorage.getItem('fcm_token');
    const token = await state.fb.msgMod.getToken(state.fb.messaging, { vapidKey: CFG.VAPID_KEY, serviceWorkerRegistration: state.swReg || await navigator.serviceWorker.ready });
    if (token && token !== old) { await api('registerToken', { token, device: navigator.userAgent.slice(0, 120) }); localStorage.setItem('fcm_token', token); }
  } catch (e) { console.warn(e); }
}

function setupForegroundPush() {
  if (DEMO || !state.fb.messaging || state.fgBound) return;
  state.fgBound = true;
  state.fb.msgMod.onMessage(state.fb.messaging, p => {
    const d = p.data || {};
    toast(`🔔 ${d.title || '알림'} · ${d.body || ''}`, 5000);
    if (!location.hash.startsWith('#/new')) renderRoute();
  });
}

/* ───────────── 체험 모드(서버 없이 미리 보기) ───────────── */
const DEMO_USERS = [
  { email: 'secretary@demo', name: '김사무', title: '사무국장', order: 0 },
  { email: 'chair1@demo', name: '이실무', title: '실무위원장', order: 1 },
  { email: 'chair2@demo', name: '박공동', title: '공동위원장', order: 2 },
];
function demoNow(offsetMin = 0) {
  const d = new Date(Date.now() - offsetMin * 60000);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function demoStore() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem('demo_store') || 'null'); } catch (e) { }
  if (s) return s;
  const [a, b, c] = DEMO_USERS;
  const L = (st1, st2, t1, t2, c1 = '', c2 = '') => [
    { ...a, status: '기안', drafter: true, at: demoNow(3000), comment: '' },
    { ...b, status: st1, at: t1, comment: c1 }, { ...c, status: st2, at: t2, comment: c2 }];
  const y = new Date().getFullYear();
  s = { docs: [
    { id: `${y}-003`, title: '2027년 1월 정기회의 개최 계획', content: '1. 일시: 2027. 1. 15.(금) 14:00\n2. 장소: 중구청 3층 대회의실\n3. 안건: 2027년 사업계획 심의\n\n붙임 회의자료 1부. 끝.', drafterEmail: a.email, drafter: a.name, createdAt: demoNow(40), status: '진행중', step: 1, line: L('대기', '대기', '', ''), files: [{ name: '정기회의_계획(안).hwpx', url: '#', size: 245000 }], urgent: true, history: [{ at: demoNow(40), name: a.name, title: a.title, action: '기안', comment: '' }] },
    { id: `${y}-002`, title: '사회적고립예방분과 5차 회의 결과보고', content: '분과 회의 결과를 아래와 같이 보고합니다.', drafterEmail: a.email, drafter: a.name, createdAt: demoNow(1500), status: '진행중', step: 2, line: L('승인', '대기', demoNow(900), ''), files: [], urgent: false, history: [{ at: demoNow(1500), name: a.name, title: a.title, action: '기안', comment: '' }, { at: demoNow(900), name: b.name, title: b.title, action: '승인', comment: '' }] },
    { id: `${y}-001`, title: '동협의체 성과보고회 계획', content: '성과보고회 개최 계획을 보고드립니다.', drafterEmail: a.email, drafter: a.name, createdAt: demoNow(5000), status: '승인완료', step: 3, doneAt: demoNow(3000), line: L('승인', '승인', demoNow(4000), demoNow(3000), '', '수고 많으셨습니다.'), files: [{ name: '성과보고회_계획서.hwpx', url: '#', size: 302000 }], urgent: false, pdfUrl: '#', history: [{ at: demoNow(5000), name: a.name, title: a.title, action: '기안', comment: '' }, { at: demoNow(4000), name: b.name, title: b.title, action: '승인', comment: '' }, { at: demoNow(3000), name: c.name, title: c.title, action: '승인', comment: '수고 많으셨습니다.' }] },
  ] };
  localStorage.setItem('demo_store', JSON.stringify(s));
  return s;
}
async function mockApi(action, p) {
  await new Promise(r => setTimeout(r, 250));
  const me = DEMO_USERS.find(u => u.email === localStorage.getItem('demo_user')) || DEMO_USERS[0];
  const s = demoStore();
  const save = () => localStorage.setItem('demo_store', JSON.stringify(s));
  const turn = d => d.status === '진행중' && d.line[d.step] && d.line[d.step].email === me.email;
  const find = id => { const d = s.docs.find(x => x.id === id); if (!d) throw new Error('문서를 찾을 수 없습니다.'); return d; };
  const strip = d => ({ ...d, fileCount: d.files.length });
  const log = (d, action, comment = '') => d.history.push({ at: demoNow(), name: me.name, title: me.title, action, comment });
  switch (action) {
    case 'me': return { me, members: DEMO_USERS, myStamp: (s.stamps || {})[me.email] || '' };
    case 'saveStamp': s.stamps = s.stamps || {}; s.stamps[me.email] = 'data:image/png;base64,' + p.data; save(); return { myStamp: s.stamps[me.email] };
    case 'deleteStamp': if (s.stamps) delete s.stamps[me.email]; save(); return { myStamp: '' };
    case 'list': {
      let docs = s.docs;
      if (p.box === 'todo') docs = docs.filter(turn);
      else if (p.box === 'mine') docs = docs.filter(d => d.drafterEmail === me.email);
      else if (p.box === 'done') docs = docs.filter(d => d.line.some(l => !l.drafter && l.email === me.email && (l.status === '승인' || l.status === '반려')));
      else if (p.box === 'rej') docs = docs.filter(d => d.status === '반려');
      else if (p.box === 'fin') docs = docs.filter(d => d.status === '승인완료');
      const q = (p.q || '').toLowerCase();
      if (q) docs = docs.filter(d => (d.id + d.title + d.drafter).toLowerCase().includes(q));
      return { docs: docs.map(strip), todoCount: s.docs.filter(turn).length };
    }
    case 'get': { const d = find(p.id); const stamps = {}; d.line.forEach((l, i) => { if (l.stamp && (l.drafter || l.status === '승인')) stamps[i] = l.stamp; }); return { ...d, stamps, folderUrl: '#' }; }
    case 'create': {
      const y = new Date().getFullYear();
      const n = Math.max(0, ...s.docs.filter(d => d.id.startsWith(y + '-')).map(d => +d.id.split('-')[1])) + 1;
      const id = `${y}-${String(n).padStart(3, '0')}`;
      const line = [{ ...me, status: '기안', drafter: true, at: demoNow(), comment: '', stamp: (s.stamps || {})[me.email] || '' }].concat(DEMO_USERS.filter(u => u.email !== me.email).map(u => ({ ...u, status: '대기', at: '', comment: '' })));
      const d = { id, title: p.title, content: p.content, drafterEmail: me.email, drafter: me.name, createdAt: demoNow(), status: '진행중', step: 1, line,
        files: p.files.map(f => ({ name: f.name, url: '#', size: f.size })), urgent: p.urgent, originId: p.originId, history: [] };
      log(d, '기안'); s.docs.unshift(d); if (p.event) demoEvents(s).push({ id: String(Date.now()), ...p.event, title: p.title, memo: '', docId: id, by: me.name }); save(); return { id };
    }
    case 'act': {
      const d = find(p.id); if (!turn(d)) throw new Error('지금은 결재 차례가 아닙니다.');
      const cur = d.line[d.step]; if (p.decision === '승인') cur.stamp = (s.stamps || {})[me.email] || ''; cur.status = p.decision; cur.comment = p.comment; cur.at = demoNow(); log(d, p.decision, p.comment);
      if (p.decision === '반려') { d.status = '반려'; d.doneAt = demoNow(); }
      else if (d.step + 1 < d.line.length) d.step++;
      else { d.status = '승인완료'; d.doneAt = demoNow(); d.step = d.line.length; d.pdfUrl = '#'; }
      save(); return { status: d.status };
    }
    case 'deleteDoc': { const d = find(p.id); if (!['회수', '반려'].includes(d.status)) throw new Error('회수하거나 반려된 문서만 삭제할 수 있습니다.'); s.docs = s.docs.filter(x => x.id !== p.id); s.events = demoEvents(s).filter(e => e.docId !== p.id); save(); return {}; }
    case 'deleteFile': { const d = find(p.id); const i = d.files.findIndex(f => (f.id || '') === p.fileId); if (i >= 0) { log(d, '첨부삭제', d.files[i].name); d.files.splice(i, 1); } save(); return {}; }
    case 'withdraw': { const d = find(p.id); d.status = '회수'; d.doneAt = demoNow(); log(d, '회수'); save(); return { status: d.status }; }
    case 'home': {
      const today = demoDay(0), end = demoDay(13);
      return { today, counts: { drafting: s.docs.filter(d => d.drafterEmail === me.email && d.status === '진행중').length, todo: s.docs.filter(turn).length,
        rejected: s.docs.filter(d => d.status === '반려').length, done: s.docs.filter(d => d.status === '승인완료').length },
        events: demoEvents(s).filter(e => e.date >= today && e.date <= end), recent: s.docs.slice(0, 6).map(strip) };
    }
    case 'events': return { events: demoEvents(s) };
    case 'saveEvent': { const evs = demoEvents(s); const e = { id: p.id || String(Date.now()), date: p.date, time: p.time || '', title: p.title, place: p.place || '', memo: p.memo || '', docId: p.docId || '', by: me.name };
      const i = evs.findIndex(x => x.id === e.id); if (i >= 0) evs[i] = e; else evs.push(e); save(); return { id: e.id }; }
    case 'deleteEvent': { s.events = demoEvents(s).filter(e => e.id !== p.id); save(); return {}; }
    default: return {};
  }
}

boot();
