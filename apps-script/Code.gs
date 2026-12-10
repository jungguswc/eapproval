/**
 * 협의체 전자결재시스템 - 서버(구글 앱스 스크립트)
 *
 * 처음 한 번만:
 *   1) 아래 「설정 시작」~「설정 끝」 사이의 빈칸을 채웁니다.
 *      (설치 도우미 setup.html 을 쓰면 이 부분이 채워진 전체 코드를 만들어 줍니다.)
 *   2) 위쪽 메뉴에서 함수 "setup" 을 선택하고 [실행]을 누릅니다.
 *   3) 함수 "checkSetup" 을 실행해 모든 항목이 [OK] 인지 확인합니다.
 *   4) [배포] > [새 배포] > 웹 앱 (실행: 나, 액세스: 모든 사용자) 로 배포합니다.
 */

// ==== 설정 시작 ====
const CONFIG = {
  // 앱 제목 (알림 메일·결재완료 PDF에 표시)
  APP_TITLE: '',

  // 결재선 순서대로 적습니다. 첫 번째 사람이 기본 기안자(관리자)입니다. 2~6명.
  MEMBERS: [
    { email: '', name: '', title: '사무국장' },
    { email: '', name: '', title: '실무위원장' },
    { email: '', name: '', title: '공동위원장' },
  ],

  // Firebase 콘솔 > 프로젝트 설정 > 일반 > 웹 앱의 apiKey, projectId
  FIREBASE_API_KEY: '',
  FIREBASE_PROJECT_ID: '',

  // 앱 주소 (알림을 누르면 열리는 주소). 예) https://아이디.github.io/eapproval/
  APP_URL: '',

  // Firebase 콘솔 > 프로젝트 설정 > 서비스 계정 > [새 비공개 키 생성] 으로 받은
  // JSON 파일 내용을 백틱(`) 사이에 통째로 붙여 넣습니다.
  SERVICE_ACCOUNT_JSON: ``,

  // 푸시 알림과 함께 메일 알림도 보낼지 (true / false)
  EMAIL_ALSO: false,
};
// ==== 설정 끝 ====

/* ───────────────────────── 최초 설정 ───────────────────────── */

function setup() {
  const props = PropertiesService.getScriptProperties();
  const members = CONFIG.MEMBERS.filter(m => m.email);
  if (members.length < 2) throw new Error('CONFIG.MEMBERS 에 이메일을 2명 이상 적어 주세요.');
  if (!CONFIG.FIREBASE_API_KEY || !CONFIG.FIREBASE_PROJECT_ID) throw new Error('FIREBASE_API_KEY, FIREBASE_PROJECT_ID 를 적어 주세요.');

  // 드라이브 폴더
  let rootId = props.getProperty('ROOT_FOLDER_ID');
  let root;
  try { root = rootId ? DriveApp.getFolderById(rootId) : null; } catch (e) { root = null; }
  if (!root) {
    root = DriveApp.createFolder('협의체 전자결재');
    props.setProperty('ROOT_FOLDER_ID', root.getId());
  }

  // 기록용 구글시트
  let ssId = props.getProperty('SHEET_ID');
  let ss;
  try { ss = ssId ? SpreadsheetApp.openById(ssId) : null; } catch (e) { ss = null; }
  if (!ss) {
    ss = SpreadsheetApp.create('협의체 전자결재 기록');
    DriveApp.getFileById(ss.getId()).moveTo(root);
    props.setProperty('SHEET_ID', ss.getId());
  }
  ensureSheet_(ss, SHEETS.MEMBERS, ['이메일', '이름', '직책', '결재순서', '도장파일ID']);
  ensureSheet_(ss, SHEETS.DOCS, DOC_HEADERS);
  ensureSheet_(ss, SHEETS.LOG, ['일시', '문서번호', '제목', '처리자', '직책', '처리', '의견']);
  ensureSheet_(ss, SHEETS.TOKENS, ['이메일', '알림토큰', '등록일시', '기기']);
  ensureSheet_(ss, SHEETS.EVENTS, EVENT_HEADERS);
  const first = ss.getSheets()[0];
  if (first.getName() === '시트1' || first.getName() === 'Sheet1') ss.deleteSheet(first);

  // 구성원 기록
  const ms = ss.getSheetByName(SHEETS.MEMBERS);
  const oldStamps = {};
  if (ms.getLastRow() > 1) {
    ms.getRange(2, 1, ms.getLastRow() - 1, 5).getValues().forEach(r => { if (r[0]) oldStamps[String(r[0]).trim().toLowerCase()] = r[4]; });
    ms.getRange(2, 1, ms.getLastRow() - 1, 5).clearContent();
  }
  ms.getRange(2, 1, members.length, 5).setValues(members.map((m, i) => {
    const em = m.email.trim().toLowerCase();
    return [em, m.name, m.title, i, oldStamps[em] || ''];
  }));

  // 구성원에게 폴더 보기 권한
  const me = Session.getEffectiveUser().getEmail().toLowerCase();
  members.forEach(m => {
    const em = m.email.trim().toLowerCase();
    if (em !== me) { try { root.addViewer(em); } catch (e) { Logger.log('공유 실패: ' + em + ' ' + e); } }
  });

  // 일정 알림: 매일 아침 7시(오늘 일정), 저녁 6시(내일 일정)
  ScriptApp.getProjectTriggers().forEach(t => { if (['morningBrief', 'eveningBrief'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('morningBrief').timeBased().everyDays(1).atHour(7).inTimezone(TZ).create();
  ScriptApp.newTrigger('eveningBrief').timeBased().everyDays(1).atHour(18).inTimezone(TZ).create();

  // 설정값 저장
  props.setProperty('FIREBASE_API_KEY', CONFIG.FIREBASE_API_KEY.trim());
  props.setProperty('FIREBASE_PROJECT_ID', CONFIG.FIREBASE_PROJECT_ID.trim());
  props.setProperty('APP_URL', (CONFIG.APP_URL || '').trim());
  if (String(CONFIG.SERVICE_ACCOUNT_JSON || '').trim()) {
    const sa = parseServiceAccount_(CONFIG.SERVICE_ACCOUNT_JSON);
    props.setProperty('SA_CLIENT_EMAIL', sa.client_email);
    props.setProperty('SA_PRIVATE_KEY', sa.private_key);
  } else if (!props.getProperty('SA_PRIVATE_KEY')) {
    Logger.log('주의: SERVICE_ACCOUNT_JSON 이 비어 있어 휴대폰 푸시 알림은 아직 가지 않습니다.');
  }
  CacheService.getScriptCache().remove('members');

  Logger.log('설정 완료!');
  Logger.log('드라이브 폴더: ' + root.getUrl());
  Logger.log('기록 시트: ' + ss.getUrl());
}

function appTitle_() { return CONFIG.APP_TITLE || '전자결재시스템'; }

/** 서비스 계정 JSON 읽기: 백틱 안에 붙여 넣으면 줄바꿈(\n)이 실제 줄바꿈으로 바뀌어 JSON.parse 가 실패하므로 직접 꺼냅니다. */
function parseServiceAccount_(text) {
  text = String(text).trim();
  try { const sa = JSON.parse(text); if (sa.client_email && sa.private_key) return sa; } catch (e) { }
  const em = text.match(/"client_email"\s*:\s*"([^"]+)"/);
  const pk = text.match(/"private_key"\s*:\s*"([^"]+)"/);
  if (!em || !pk) throw new Error('SERVICE_ACCOUNT_JSON 을 읽지 못했어요. 받은 JSON 파일 내용을 처음 { 부터 마지막 } 까지 그대로 붙여 넣어 주세요.');
  return { client_email: em[1], private_key: pk[1].replace(/\\n/g, '\n') };
}

/** 설치 점검: 실행 후 아래 [실행 로그]에서 모든 줄이 [OK] 인지 확인합니다. */
function checkSetup() {
  const props = PropertiesService.getScriptProperties();
  const out = [];
  const ok = (good, label, hint) => out.push((good ? '[OK]   ' : '[확인] ') + label + (good || !hint ? '' : '  → ' + hint));
  let ss = null;
  try { ss = ss_(); } catch (e) { }
  ok(!!ss, '기록 시트', 'setup 을 먼저 실행해 주세요.');
  let members = [];
  try { members = ss ? getMembers_() : []; } catch (e) { }
  ok(members.length >= 2, '결재 구성원 ' + members.length + '명' + (members.length ? ' (' + members.map(m => m.title + ' ' + m.name).join(' → ') + ')' : ''), 'MEMBERS 에 이메일을 적고 setup 을 다시 실행해 주세요.');
  ok(!!props.getProperty('FIREBASE_API_KEY') && !!props.getProperty('FIREBASE_PROJECT_ID'), 'Firebase apiKey·projectId', 'FIREBASE_API_KEY, FIREBASE_PROJECT_ID 를 적고 setup 을 다시 실행해 주세요.');
  ok(/^https:\/\//.test(props.getProperty('APP_URL') || ''), '앱 주소 ' + (props.getProperty('APP_URL') || '(없음)'), 'APP_URL 을 적고 setup 을 다시 실행해 주세요.');
  let fcm = false, fcmErr = '';
  if (props.getProperty('SA_PRIVATE_KEY')) { try { fcm = !!fcmAccessToken_(); } catch (e) { fcmErr = String(e.message || e); } }
  ok(fcm, '푸시 알림용 서비스 계정 키', fcmErr ? '키 확인 실패: ' + fcmErr : 'SERVICE_ACCOUNT_JSON 을 붙여 넣고 setup 을 다시 실행해 주세요.');
  const trig = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  ok(trig.indexOf('morningBrief') >= 0 && trig.indexOf('eveningBrief') >= 0, '일정 알림(아침 7시·저녁 6시)', 'setup 을 다시 실행해 주세요.');
  if (ss) {
    const tk = ss.getSheetByName(SHEETS.TOKENS);
    const n = tk ? Math.max(0, tk.getLastRow() - 1) : 0;
    ok(n > 0, '알림을 켠 기기 ' + n + '대', '각자 앱에서 [알림 켜기]를 누르면 늘어납니다. (설치 직후에는 0이 정상)');
  }
  Logger.log('\n' + out.join('\n'));
  Logger.log('웹 앱 배포 여부는 [배포] > [배포 관리]에서 확인하세요. 웹 앱 주소(…/exec)를 앱 설정의 API_URL 에 넣어야 합니다.');
}

/** 설정 확인용: 실행하면 결재선 첫 번째 분(관리자)에게 시험 알림을 보냅니다. */
function testPush() {
  const me = getMembers_()[0].email;
  const n = notify_(me, '시험 알림', '전자결재 알림이 정상적으로 도착했어요.', '');
  Logger.log(n + '개 기기로 보냈습니다. (0이면 앱에서 [알림 켜기]를 먼저 눌러 주세요)');
}

/* ───────────────────────── 상수 ───────────────────────── */

const SHEETS = { MEMBERS: '구성원', DOCS: '문서', LOG: '결재이력', TOKENS: '알림토큰', EVENTS: '일정' };
const EVENT_HEADERS = ['ID', '날짜', '시간', '제목', '장소', '메모', '관련문서', '등록자', '등록일시'];
const DOC_HEADERS = ['문서번호', '제목', '내용', '기안자이메일', '기안자', '기안일시', '상태', '현재단계',
  '결재선', '폴더링크', '첨부', '완료일시', '결재기록PDF', '긴급', '원문서번호'];
const COL = {}; DOC_HEADERS.forEach((h, i) => COL[h] = i);
const STATUS = { ING: '진행중', DONE: '승인완료', REJ: '반려', WD: '회수' };
const TZ = 'Asia/Seoul';

/* ───────────────────────── 웹 요청 ───────────────────────── */

function doGet() {
  return json_({ ok: true, app: appTitle_() });
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents || '{}');
    const user = auth_(req.idToken);
    const fn = ACTIONS[req.action];
    if (!fn) throw new Error('알 수 없는 요청입니다.');
    return json_({ ok: true, data: fn(user, req) });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

const ACTIONS = {
  me: (user) => ({ me: publicMember_(user), members: getMembers_().map(publicMember_), title: appTitle_(), myStamp: stampDataUrl_(user.email) }),
  saveStamp: (user, req) => withLock_(() => saveStamp_(user, req)),
  deleteStamp: (user) => withLock_(() => saveStamp_(user, { remove: true })),
  list: (user, req) => listDocs_(user, req),
  home: (user) => home_(user),
  events: (user, req) => ({ events: listEvents_(req.from, req.to) }),
  saveEvent: (user, req) => withLock_(() => saveEvent_(user, req)),
  deleteEvent: (user, req) => withLock_(() => deleteEvent_(user, req)),
  get: (user, req) => getDoc_(user, req.id),
  create: (user, req) => withLock_(() => createDoc_(user, req)),
  act: (user, req) => withLock_(() => actDoc_(user, req)),
  withdraw: (user, req) => withLock_(() => withdrawDoc_(user, req)),
  deleteDoc: (user, req) => withLock_(() => deleteDoc_(user, req)),
  deleteFile: (user, req) => withLock_(() => deleteFile_(user, req)),
  registerToken: (user, req) => registerToken_(user, req),
  unregisterToken: (user, req) => unregisterToken_(user, req),
};

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return fn(); } finally { lock.releaseLock(); }
}

/* ───────────────────────── 로그인 확인 ───────────────────────── */

function auth_(idToken) {
  if (!idToken) throw new Error('로그인이 필요합니다.');
  const cache = CacheService.getScriptCache();
  const key = 'tk_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, idToken));
  let email = cache.get(key);
  if (!email) {
    const apiKey = PropertiesService.getScriptProperties().getProperty('FIREBASE_API_KEY');
    const res = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + apiKey, {
      method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken }), muteHttpExceptions: true,
    });
    const body = JSON.parse(res.getContentText());
    if (res.getResponseCode() !== 200 || !body.users || !body.users[0]) throw new Error('로그인이 만료되었습니다. 다시 로그인해 주세요.');
    const u = body.users[0];
    if (!u.emailVerified) throw new Error('확인되지 않은 계정입니다.');
    email = String(u.email).toLowerCase();
    cache.put(key, email, 600);
  }
  const member = getMembers_().find(m => m.email === email);
  if (!member) throw new Error(email + ' 계정은 결재 구성원으로 등록되어 있지 않습니다. 관리자(앱을 설치한 분)에게 문의해 주세요.');
  return member;
}

/* ───────────────────────── 시트 도우미 ───────────────────────── */

function ss_() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID')); }

function ensureSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#e8eefc');
  sh.setFrozenRows(1);
  return sh;
}

function getMembers_() {
  const cache = CacheService.getScriptCache();
  const c = cache.get('members');
  if (c) return JSON.parse(c);
  const rows = ss_().getSheetByName(SHEETS.MEMBERS).getDataRange().getValues().slice(1).filter(r => r[0]);
  const list = rows.map(r => ({ email: String(r[0]).trim().toLowerCase(), name: String(r[1]), title: String(r[2]), order: Number(r[3]), stampId: String(r[4] || '') }))
    .sort((a, b) => a.order - b.order);
  cache.put('members', JSON.stringify(list), 300);
  return list;
}

function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }

function readDocs_() {
  const sh = ss_().getSheetByName(SHEETS.DOCS);
  const values = sh.getDataRange().getValues();
  return values.slice(1).map((r, i) => ({ row: i + 2, r }));
}

function rowToDoc_(r, full) {
  const d = {
    id: String(r[COL['문서번호']]),
    title: String(r[COL['제목']]),
    drafterEmail: String(r[COL['기안자이메일']]),
    drafter: String(r[COL['기안자']]),
    createdAt: fmt_(r[COL['기안일시']]),
    status: String(r[COL['상태']]),
    step: Number(r[COL['현재단계']]),
    line: JSON.parse(r[COL['결재선']] || '[]'),
    doneAt: fmt_(r[COL['완료일시']]),
    urgent: r[COL['긴급']] === true || r[COL['긴급']] === 'Y',
    fileCount: JSON.parse(r[COL['첨부']] || '[]').length,
  };
  if (full) {
    d.content = String(r[COL['내용']]);
    d.folderUrl = String(r[COL['폴더링크']]);
    d.files = JSON.parse(r[COL['첨부']] || '[]');
    d.pdfUrl = String(r[COL['결재기록PDF']] || '');
    d.originId = String(r[COL['원문서번호']] || '');
  }
  return d;
}

function fmt_(v) {
  if (!v) return '';
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm');
  return String(v);
}

function writeDoc_(row, d) {
  const sh = ss_().getSheetByName(SHEETS.DOCS);
  const r = sh.getRange(row, 1, 1, DOC_HEADERS.length).getValues()[0];
  r[COL['상태']] = d.status;
  r[COL['현재단계']] = d.step;
  r[COL['결재선']] = JSON.stringify(d.line);
  r[COL['완료일시']] = d.doneAt || '';
  r[COL['결재기록PDF']] = d.pdfUrl || '';
  sh.getRange(row, 1, 1, DOC_HEADERS.length).setValues([r]);
}

function log_(doc, user, action, comment) {
  ss_().getSheetByName(SHEETS.LOG).appendRow([now_(), doc.id, doc.title, user.name, user.title, action, comment || '']);
}

/* ───────────────────────── 문서 목록·보기 ───────────────────────── */

function listDocs_(user, req) {
  const box = req.box || 'todo';
  const q = String(req.q || '').trim().toLowerCase();
  const all = readDocs_().map(x => rowToDoc_(x.r, false));
  let docs = all;
  const isMyTurn = d => d.status === STATUS.ING && d.line[d.step] && d.line[d.step].email === user.email;
  if (box === 'todo') docs = docs.filter(isMyTurn);
  else if (box === 'mine') docs = docs.filter(d => d.drafterEmail === user.email);
  else if (box === 'rej') docs = docs.filter(d => d.status === STATUS.REJ && d.line.some(l => l.email === user.email));
  else if (box === 'fin') docs = docs.filter(d => d.status === STATUS.DONE && d.line.some(l => l.email === user.email));
  else if (box === 'done') docs = docs.filter(d => d.line.some(l => !l.drafter && l.email === user.email && (l.status === '승인' || l.status === '반려')));
  if (q) docs = docs.filter(d => (d.id + ' ' + d.title + ' ' + d.drafter).toLowerCase().indexOf(q) >= 0);
  docs.reverse();
  const todoCount = all.filter(isMyTurn).length;
  return { docs: docs.slice(0, 200), todoCount };
}

function getDoc_(user, id) {
  const found = readDocs_().find(x => String(x.r[COL['문서번호']]) === String(id));
  if (!found) throw new Error('문서를 찾을 수 없습니다.');
  const d = rowToDoc_(found.r, true);
  d.stamps = {};
  d.line.forEach((l, i) => { if ((l.drafter || l.status === '승인') && l.stampId) { const u = stampById_(l.stampId); if (u) d.stamps[i] = u; } });
  d.line.forEach(l => delete l.stampId);
  d.history = ss_().getSheetByName(SHEETS.LOG).getDataRange().getValues().slice(1)
    .filter(r => String(r[1]) === d.id)
    .map(r => ({ at: fmt_(r[0]), name: r[3], title: r[4], action: r[5], comment: r[6] }));
  return d;
}

/* ───────────────────────── 기안 ───────────────────────── */

function createDoc_(user, req) {
  const title = String(req.title || '').trim();
  if (!title) throw new Error('제목을 입력해 주세요.');
  const members = getMembers_();

  // 결재선: 기안자를 뺀 나머지 구성원, 정해진 순서대로
  const line = [{ email: user.email, name: user.name, title: user.title, status: '기안', comment: '', at: now_(), drafter: true, stampId: user.stampId || '' }]
    .concat(members.filter(m => m.email !== user.email).map(m => ({ email: m.email, name: m.name, title: m.title, status: '대기', comment: '', at: '' })));

  // 문서번호: 2026-001
  const year = Utilities.formatDate(new Date(), TZ, 'yyyy');
  const month = Utilities.formatDate(new Date(), TZ, 'MM');
  const nums = readDocs_().map(x => String(x.r[COL['문서번호']])).filter(id => id.indexOf(year + '-') === 0)
    .map(id => Number(id.split('-')[1]) || 0);
  const id = year + '-' + String((nums.length ? Math.max.apply(null, nums) : 0) + 1).padStart(3, '0');

  // 드라이브 폴더: 협의체 전자결재 / 2026년 / 12월 / 2026-001 제목
  const root = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('ROOT_FOLDER_ID'));
  const folder = subFolder_(subFolder_(root, year + '년'), month + '월').createFolder(id + ' ' + safeName_(title));
  const files = (req.files || []).map(f => {
    const blob = Utilities.newBlob(Utilities.base64Decode(f.data), f.mimeType || 'application/octet-stream', safeName_(f.name));
    const file = folder.createFile(blob);
    return { name: f.name, url: file.getUrl(), id: file.getId(), size: file.getSize(), mimeType: f.mimeType };
  });

  const row = new Array(DOC_HEADERS.length).fill('');
  row[COL['문서번호']] = id;
  row[COL['제목']] = title;
  row[COL['내용']] = String(req.content || '');
  row[COL['기안자이메일']] = user.email;
  row[COL['기안자']] = user.name;
  row[COL['기안일시']] = now_();
  row[COL['상태']] = STATUS.ING;
  row[COL['현재단계']] = 1;
  row[COL['결재선']] = JSON.stringify(line);
  row[COL['폴더링크']] = folder.getUrl();
  row[COL['첨부']] = JSON.stringify(files);
  row[COL['긴급']] = req.urgent ? 'Y' : '';
  row[COL['원문서번호']] = req.originId || '';
  const sh = ss_().getSheetByName(SHEETS.DOCS);
  sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]);

  const doc = { id, title };
  log_(doc, user, '기안', '');
  if (req.event && req.event.date) {
    try { saveEvent_(user, Object.assign({}, req.event, { title: req.event.title || title, docId: id }), true); } catch (e) { Logger.log('일정 등록 실패: ' + e); }
  }
  const next = line[1];
  if (next) notify_(next.email, (req.urgent ? '[긴급] ' : '') + '결재 요청', `${user.name} ${user.title}님이 「${title}」 결재를 요청했어요.`, id);
  return { id };
}

function subFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function safeName_(s) { return String(s).replace(/[\\/:*?"<>|]/g, '_').slice(0, 80); }

/* ───────────────────────── 승인·반려·회수 ───────────────────────── */

function findRow_(id) {
  const found = readDocs_().find(x => String(x.r[COL['문서번호']]) === String(id));
  if (!found) throw new Error('문서를 찾을 수 없습니다.');
  return found;
}

function actDoc_(user, req) {
  const found = findRow_(req.id);
  const d = rowToDoc_(found.r, true);
  if (d.status !== STATUS.ING) throw new Error('이미 처리가 끝난 문서입니다.');
  const cur = d.line[d.step];
  if (!cur || cur.email !== user.email) throw new Error('지금은 결재 차례가 아닙니다.');
  const decision = req.decision === '반려' ? '반려' : '승인';
  const comment = String(req.comment || '').trim();
  if (decision === '반려' && !comment) throw new Error('반려 사유를 적어 주세요.');

  cur.status = decision; cur.comment = comment; cur.at = now_();
  if (decision === '승인') cur.stampId = user.stampId || '';
  log_(d, user, decision, comment);

  if (decision === '반려') {
    d.status = STATUS.REJ; d.doneAt = now_();
    writeDoc_(found.row, d);
    notify_(d.drafterEmail, '반려 알림', `${user.name} ${user.title}님이 「${d.title}」을(를) 반려했어요. 사유: ${comment}`, d.id);
    return { status: d.status };
  }

  if (d.step + 1 < d.line.length) {
    d.step += 1;
    writeDoc_(found.row, d);
    const next = d.line[d.step];
    notify_(next.email, (d.urgent ? '[긴급] ' : '') + '결재 요청', `${d.drafter}님이 올린 「${d.title}」 결재 차례예요. (${user.title} 승인 완료)`, d.id);
    notify_(d.drafterEmail, '승인 진행', `${user.name} ${user.title}님이 「${d.title}」을(를) 승인했어요.`, d.id);
  } else {
    d.status = STATUS.DONE; d.doneAt = now_(); d.step = d.line.length;
    try { d.pdfUrl = makeRecordPdf_(d); } catch (e) { Logger.log('PDF 생성 실패: ' + e); }
    writeDoc_(found.row, d);
    d.line.forEach(l => { if (l.email !== user.email) notify_(l.email, '결재 완료', `「${d.title}」 결재가 최종 승인되었어요.`, d.id); });
  }
  return { status: d.status };
}

/* ───────────────────────── 삭제 (기안자만) ───────────────────────── */

// 회수·반려된 문서를 통째로 지웁니다: 드라이브 폴더(첨부·PDF) → 휴지통, 시트의 문서·결재이력·관련 일정 행 삭제
function deleteDoc_(user, req) {
  const found = findRow_(req.id);
  const d = rowToDoc_(found.r, true);
  if (d.drafterEmail !== user.email) throw new Error('기안자만 삭제할 수 있습니다.');
  if (d.status !== STATUS.WD && d.status !== STATUS.REJ) throw new Error('회수하거나 반려된 문서만 삭제할 수 있습니다. 진행 중인 문서는 먼저 회수해 주세요.');
  const folderId = (d.folderUrl.split('/folders/')[1] || '').split('?')[0];
  if (folderId) { try { DriveApp.getFolderById(folderId).setTrashed(true); } catch (e) { Logger.log('폴더 삭제 실패: ' + e); } }
  ss_().getSheetByName(SHEETS.DOCS).deleteRow(found.row);
  const log = ss_().getSheetByName(SHEETS.LOG);
  const lv = log.getDataRange().getValues();
  for (let i = lv.length - 1; i >= 1; i--) if (String(lv[i][1]) === d.id) log.deleteRow(i + 1);
  const ev = evSheet_();
  const evv = ev.getDataRange().getValues();
  for (let i = evv.length - 1; i >= 1; i--) if (String(evv[i][6]) === d.id) ev.deleteRow(i + 1);
  return { ok: true };
}

// 첨부파일 하나를 지웁니다 (최종 승인된 문서는 기록 보존을 위해 지울 수 없음)
function deleteFile_(user, req) {
  const found = findRow_(req.id);
  const d = rowToDoc_(found.r, true);
  if (d.drafterEmail !== user.email) throw new Error('기안자만 첨부파일을 지울 수 있습니다.');
  if (d.status === STATUS.DONE) throw new Error('결재가 끝난 문서의 첨부파일은 지울 수 없습니다.');
  const idx = d.files.findIndex(f => f.id === req.fileId);
  if (idx < 0) throw new Error('첨부파일을 찾을 수 없습니다.');
  const f = d.files[idx];
  try { DriveApp.getFileById(f.id).setTrashed(true); } catch (e) { Logger.log('파일 삭제 실패: ' + e); }
  d.files.splice(idx, 1);
  ss_().getSheetByName(SHEETS.DOCS).getRange(found.row, COL['첨부'] + 1).setValue(JSON.stringify(d.files));
  log_(d, user, '첨부삭제', f.name);
  return { ok: true };
}

function withdrawDoc_(user, req) {
  const found = findRow_(req.id);
  const d = rowToDoc_(found.r, true);
  if (d.drafterEmail !== user.email) throw new Error('기안자만 회수할 수 있습니다.');
  if (d.status !== STATUS.ING) throw new Error('진행 중인 문서만 회수할 수 있습니다.');
  d.status = STATUS.WD; d.doneAt = now_();
  writeDoc_(found.row, d);
  log_(d, user, '회수', String(req.comment || ''));
  const cur = d.line[d.step];
  if (cur) notify_(cur.email, '결재 회수', `「${d.title}」 문서를 기안자가 회수했어요.`, d.id);
  return { status: d.status };
}

/* ───────────────────────── 결재기록 PDF ───────────────────────── */

function makeRecordPdf_(d) {
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const cells = d.line.map(l => `<td style="border:1px solid #333;width:90px;text-align:center;vertical-align:top;padding:0">
      <div style="background:#f0f0f0;border-bottom:1px solid #333;padding:4px;font-size:11px">${esc(l.title)}</div>
      <div style="padding:6px 4px;height:58px;font-size:13px;font-weight:bold;color:${l.status === '반려' ? '#c00' : '#c33'}">${
        (l.drafter || l.status === '승인') && l.stampId && stampById_(l.stampId) ? `<img src="${stampById_(l.stampId)}" style="max-height:52px;max-width:80px">` : (l.drafter ? '기안' : esc(l.status))}</div>
      <div style="font-size:12px">${esc(l.name)}</div>
      <div style="font-size:10px;color:#555;padding-bottom:4px">${esc(l.at)}</div></td>`).join('');
  const comments = d.line.filter(l => l.comment).map(l => `<li>${esc(l.title)} ${esc(l.name)}: ${esc(l.comment)}</li>`).join('');
  const files = d.files.map(f => `<li>${esc(f.name)}</li>`).join('');
  const html = `<html><head><meta charset="utf-8"></head><body style="font-family:sans-serif;padding:24px">
    <div style="text-align:center;font-size:12px;color:#555">${esc(appTitle_())}</div>
    <h2 style="text-align:center;margin:8px 0 20px">결 재 문 서</h2>
    <table style="border-collapse:collapse;margin-left:auto"><tr>${cells}</tr></table>
    <table style="border-collapse:collapse;width:100%;margin-top:20px;font-size:13px">
      <tr><th style="border:1px solid #333;background:#f0f0f0;width:90px;padding:6px">문서번호</th><td style="border:1px solid #333;padding:6px">${esc(d.id)}</td>
          <th style="border:1px solid #333;background:#f0f0f0;width:90px;padding:6px">기안일시</th><td style="border:1px solid #333;padding:6px">${esc(d.createdAt)}</td></tr>
      <tr><th style="border:1px solid #333;background:#f0f0f0;padding:6px">기안자</th><td style="border:1px solid #333;padding:6px">${esc(d.drafter)}</td>
          <th style="border:1px solid #333;background:#f0f0f0;padding:6px">완료일시</th><td style="border:1px solid #333;padding:6px">${esc(d.doneAt)}</td></tr>
      <tr><th style="border:1px solid #333;background:#f0f0f0;padding:6px">제목</th><td colspan="3" style="border:1px solid #333;padding:6px;font-weight:bold">${esc(d.title)}</td></tr>
      <tr><td colspan="4" style="border:1px solid #333;padding:12px;white-space:pre-wrap;min-height:200px;line-height:1.6">${esc(d.content)}</td></tr>
    </table>
    ${files ? `<h4>첨부파일</h4><ul style="font-size:13px">${files}</ul>` : ''}
    ${comments ? `<h4>결재 의견</h4><ul style="font-size:13px">${comments}</ul>` : ''}
  </body></html>`;
  const pdf = Utilities.newBlob(html, 'text/html', 'record.html').getAs('application/pdf').setName(`[결재완료] ${d.id} ${safeName_(d.title)}.pdf`);
  const folderId = d.folderUrl.split('/folders/')[1];
  const file = DriveApp.getFolderById(folderId.split('?')[0]).createFile(pdf);
  return file.getUrl();
}

/* ───────────────────────── 푸시 알림 ───────────────────────── */

function registerToken_(user, req) {
  const token = String(req.token || '');
  if (!token) throw new Error('알림 토큰이 없습니다.');
  const sh = ss_().getSheetByName(SHEETS.TOKENS);
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) if (rows[i][1] === token) { sh.getRange(i + 1, 1, 1, 4).setValues([[user.email, token, now_(), req.device || '']]); return { ok: true }; }
  sh.appendRow([user.email, token, now_(), req.device || '']);
  return { ok: true };
}

function unregisterToken_(user, req) {
  removeToken_(String(req.token || ''));
  return { ok: true };
}

function removeToken_(token) {
  const sh = ss_().getSheetByName(SHEETS.TOKENS);
  const rows = sh.getDataRange().getValues();
  for (let i = rows.length - 1; i >= 1; i--) if (rows[i][1] === token) sh.deleteRow(i + 1);
}

function notify_(email, title, body, docId) {
  let sent = 0;
  try {
    const props = PropertiesService.getScriptProperties();
    const pid = props.getProperty('FIREBASE_PROJECT_ID');
    const tokens = ss_().getSheetByName(SHEETS.TOKENS).getDataRange().getValues().slice(1)
      .filter(r => String(r[0]).toLowerCase() === email).map(r => r[1]);
    const appUrl = props.getProperty('APP_URL') || '';
    const link = appUrl && docId ? appUrl + (appUrl.indexOf('?') >= 0 ? '&' : '?') + 'doc=' + encodeURIComponent(docId) : appUrl;
    if (tokens.length && props.getProperty('SA_PRIVATE_KEY')) {
      const access = fcmAccessToken_();
      tokens.forEach(token => {
        const res = UrlFetchApp.fetch(`https://fcm.googleapis.com/v1/projects/${pid}/messages:send`, {
          method: 'post', contentType: 'application/json', muteHttpExceptions: true,
          headers: { Authorization: 'Bearer ' + access },
          payload: JSON.stringify({ message: {
            token,
            data: { title, body, docId: String(docId || ''), link },
            android: { priority: 'high' },
            webpush: { headers: { Urgency: 'high', TTL: '86400' } },
          } }),
        });
        const code = res.getResponseCode();
        if (code === 200) sent++;
        else if (code === 404 || code === 400) removeToken_(token);
        else Logger.log('FCM 오류 ' + code + ' ' + res.getContentText());
      });
    }
    if (CONFIG.EMAIL_ALSO || (!tokens.length && docId)) {
      MailApp.sendEmail({ to: email, subject: `[전자결재] ${title}`, body: `${body}\n\n${link || appUrl}`, name: appTitle_() });
    }
  } catch (e) { Logger.log('알림 실패: ' + e); }
  return sent;
}

function fcmAccessToken_() {
  const cache = CacheService.getScriptCache();
  const c = cache.get('fcm_access');
  if (c) return c;
  const props = PropertiesService.getScriptProperties();
  const clientEmail = props.getProperty('SA_CLIENT_EMAIL');
  const key = props.getProperty('SA_PRIVATE_KEY');
  const nowSec = Math.floor(Date.now() / 1000);
  const enc = o => Utilities.base64EncodeWebSafe(JSON.stringify(o)).replace(/=+$/, '');
  const unsigned = enc({ alg: 'RS256', typ: 'JWT' }) + '.' + enc({
    iss: clientEmail, scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token', iat: nowSec, exp: nowSec + 3600,
  });
  const sig = Utilities.base64EncodeWebSafe(Utilities.computeRsaSha256Signature(unsigned, key)).replace(/=+$/, '');
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
    method: 'post', payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: unsigned + '.' + sig },
  });
  const tok = JSON.parse(res.getContentText()).access_token;
  cache.put('fcm_access', tok, 3000);
  return tok;
}

/* ───────────────────────── 도장·서명 ───────────────────────── */
// 도장 이미지는 공유하지 않는 별도 폴더(설치한 관리자의 드라이브)에 보관합니다.

function publicMember_(m) { return { email: m.email, name: m.name, title: m.title, order: m.order, hasStamp: !!m.stampId }; }

function stampFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('STAMP_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  const f = DriveApp.createFolder('협의체 전자결재_도장(비공개)');
  props.setProperty('STAMP_FOLDER_ID', f.getId());
  return f;
}

function saveStamp_(user, req) {
  const sh = ss_().getSheetByName(SHEETS.MEMBERS);
  const rows = sh.getDataRange().getValues();
  const i = rows.findIndex((r, k) => k > 0 && String(r[0]).trim().toLowerCase() === user.email);
  if (i < 1) throw new Error('구성원 정보를 찾을 수 없습니다.');
  const oldId = String(rows[i][4] || '');
  let newId = '';
  if (!req.remove) {
    if (!req.data) throw new Error('이미지가 없습니다.');
    const bytes = Utilities.base64Decode(req.data);
    if (bytes.length > 300 * 1024) throw new Error('이미지가 너무 큽니다.');
    const file = stampFolder_().createFile(Utilities.newBlob(bytes, 'image/png', `${user.title}_${user.name}_도장.png`));
    newId = file.getId();
  }
  sh.getRange(i + 1, 5).setValue(newId);
  // 예전 도장 파일은 지우지 않습니다. (이미 결재한 문서에는 그때의 도장이 그대로 남도록)
  CacheService.getScriptCache().remove('members');
  return { ok: true, myStamp: newId ? stampDataUrl_(user.email) : '' };
}

function stampDataUrl_(email) {
  const m = getMembers_().find(x => x.email === email);
  return m && m.stampId ? stampById_(m.stampId) : '';
}

function stampById_(fileId) {
  if (!fileId) return '';
  const cache = CacheService.getScriptCache();
  const c = cache.get('st_' + fileId);
  if (c) return c;
  try {
    const url = 'data:image/png;base64,' + Utilities.base64Encode(DriveApp.getFileById(fileId).getBlob().getBytes());
    if (url.length < 90000) cache.put('st_' + fileId, url, 21600);
    return url;
  } catch (e) { return ''; }
}

/* ───────────────────────── 홈 화면 ───────────────────────── */

function home_(user) {
  const all = readDocs_().map(x => rowToDoc_(x.r, false));
  const mine = d => d.line.some(l => l.email === user.email);
  const counts = {
    drafting: all.filter(d => d.drafterEmail === user.email && d.status === STATUS.ING).length,
    todo: all.filter(d => d.status === STATUS.ING && d.line[d.step] && d.line[d.step].email === user.email).length,
    rejected: all.filter(d => d.status === STATUS.REJ && mine(d)).length,
    done: all.filter(d => d.status === STATUS.DONE && mine(d)).length,
  };
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const end = Utilities.formatDate(new Date(Date.now() + 13 * 86400000), TZ, 'yyyy-MM-dd');
  return {
    today, counts,
    events: listEvents_(today, end),
    recent: all.slice(-6).reverse(),
    myStamp: !!user.stampId,
  };
}

/* ───────────────────────── 일정 ───────────────────────── */

function evSheet_() {
  const ss = ss_();
  return ss.getSheetByName(SHEETS.EVENTS) || ensureSheet_(ss, SHEETS.EVENTS, EVENT_HEADERS);
}

function ymd_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v || ''); }
function hm_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'HH:mm') : String(v || ''); }

function listEvents_(from, to) {
  const rows = evSheet_().getDataRange().getValues().slice(1).filter(r => r[0]);
  return rows.map(r => ({ id: String(r[0]), date: ymd_(r[1]), time: hm_(r[2]), title: String(r[3]), place: String(r[4]), memo: String(r[5]), docId: String(r[6]), by: String(r[7]) }))
    .filter(e => (!from || e.date >= from) && (!to || e.date <= to))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

function saveEvent_(user, req, quiet) {
  const date = String(req.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('날짜를 골라 주세요.');
  const title = String(req.title || '').trim();
  if (!title) throw new Error('일정 제목을 적어 주세요.');
  const sh = evSheet_();
  const row = [req.id || Utilities.getUuid().slice(0, 8), date, String(req.time || ''), title, String(req.place || ''), String(req.memo || ''), String(req.docId || ''), user.name, now_()];
  const rows = sh.getDataRange().getValues();
  const i = req.id ? rows.findIndex((r, k) => k > 0 && String(r[0]) === String(req.id)) : -1;
  if (i > 0) { row[6] = row[6] || rows[i][6]; sh.getRange(i + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]); }
  else sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  if (!quiet && i < 0) {
    const when = `${date.slice(5).replace('-', '/')}${row[2] ? ' ' + row[2] : ''}`;
    getMembers_().forEach(m => { if (m.email !== user.email) notify_(m.email, '새 일정', `${when} ${title}${row[4] ? ' (' + row[4] + ')' : ''}`, ''); });
  }
  return { id: row[0] };
}

function deleteEvent_(user, req) {
  const sh = evSheet_();
  const rows = sh.getDataRange().getValues();
  for (let i = rows.length - 1; i >= 1; i--) if (String(rows[i][0]) === String(req.id)) sh.deleteRow(i + 1);
  return { ok: true };
}

function brief_(dayOffset, label) {
  const d = Utilities.formatDate(new Date(Date.now() + dayOffset * 86400000), TZ, 'yyyy-MM-dd');
  const evs = listEvents_(d, d);
  if (!evs.length) return;
  const body = evs.map(e => `${e.time || '종일'} ${e.title}${e.place ? ' (' + e.place + ')' : ''}`).join('\n');
  getMembers_().forEach(m => notify_(m.email, `${label} 일정 ${evs.length}건`, body, evs.length === 1 && evs[0].docId ? evs[0].docId : ''));
}

/** 매일 아침 7시: 오늘 일정 알림 (setup 이 자동으로 예약합니다) */
function morningBrief() { brief_(0, '오늘'); }
/** 매일 저녁 6시: 내일 일정 알림 */
function eveningBrief() { brief_(1, '내일'); }
