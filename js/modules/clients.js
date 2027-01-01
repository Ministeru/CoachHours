// ─── PRIVATE CLIENTS & MESSAGES ───────────────────────────
// Contacts live in the coach's own data (/users/{uid}/data/ch_clients). Messages are
// written here and opened in WhatsApp, where the coach presses send. The app cannot
// read WhatsApp, so incoming messages are pasted in and read on this device only.

let clients = [];

const canMessage = () => isAdmin() && !viewingUserId;
const sessionsOfClient = c => sessions.filter(s => ['private', 'double', 'enrich', 'enrich2'].includes(s.type) &&
  (s.assignedPlayerName === c.player || (s.name || '').trim() === c.player));
const upcomingOfClient = c => sessionsOfClient(c).filter(s => !s.cancelled && !isPastSession(s))
  .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
const clientById = id => clients.find(c => c.id === id);

function waNumber(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  return digits.startsWith('0') ? '972' + digits.slice(1) : digits;
}
function openWhatsApp(c, text) {
  window.open(`https://wa.me/${waNumber(c.phone)}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
}

// ── Wording, in the client's language ──
const MSG_DAYS = {
  he: ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
function whenText(l, slot) {
  const d = parseDate(slot.date);
  const day = MSG_DAYS[l][d.getDay()], date = `${d.getDate()}/${d.getMonth() + 1}`;
  return l === 'he' ? `ביום ${day} ${date} בשעה ${slot.time}` : `on ${day} ${date} at ${slot.time}`;
}
function composeMessage(c, kind, slots) {
  const l = c.lang === 'en' ? 'en' : 'he';
  const self = !c.contact || c.contact === c.player;
  const hi = (l === 'he' ? 'היי ' : 'Hi ') + (c.contact || c.player) + ', ';
  const whose = self ? '' : (l === 'he' ? ` ל${c.player}` : ` for ${c.player}`);
  const when = slots.map(s => whenText(l, s)).join(l === 'he' ? ' או ' : ' or ');
  if (l === 'he') {
    return hi + { offer: `אפשר לקבוע אימון${whose} ${when}?`, confirm: `קבענו אימון${whose} ${when}. נתראה!`, cancel: `האימון${self ? '' : ' של ' + c.player} ${when} מבוטל. נתאם מועד אחר?` }[kind];
  }
  return hi + { offer: `could we set a training session${whose} ${when}?`, confirm: `the training session${whose} is set ${when}. See you!`, cancel: `the training session${whose} ${when} is cancelled. Shall we find another time?` }[kind];
}

// ── Reading an incoming message ──
const CANCEL_WORDS = /לבטל|ביטול|מבטל|נבטל|לא (נגיע|אגיע|יגיע|תגיע|מגיעה?|מגיעים|יכולה?|יכולים|נוכל|אוכל|נספיק)|cancel|can'?t|cannot|won'?t (make|be able|come)|not (coming|going to make)/i;

function parseRequest(text, now = new Date()) {
  const raw = (text || '').toLowerCase();
  const out = { intent: CANCEL_WORDS.test(raw) ? 'cancel' : 'request', date: null, time: null };
  const plus = n => dateISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));

  const dm = raw.match(/(?<![\d:])(\d{1,2})[./](\d{1,2})(?![\d:])/);
  if (dm && +dm[1] >= 1 && +dm[1] <= 31 && +dm[2] >= 1 && +dm[2] <= 12) {
    let d = new Date(now.getFullYear(), +dm[2] - 1, +dm[1]);
    if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30)) d.setFullYear(d.getFullYear() + 1);
    out.date = dateISO(d);
  } else if (/מחרתיים|day after tomorrow/.test(raw)) out.date = plus(2);
  else if (/מחר|tomorrow/.test(raw)) out.date = plus(1);
  else if (/היום|today|tonight/.test(raw)) out.date = plus(0);
  else {
    const he = raw.match(/(?:יום\s+|ב)(ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת)/);
    const letter = raw.match(/יום\s+([אבגדהו])(?![א-ת])/);
    const en = raw.match(/\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday|mon|tue|wed|thu|fri)\b/);
    const dow = he ? MSG_DAYS.he.indexOf(he[1]) : letter ? 'אבגדהו'.indexOf(letter[1])
      : en ? MSG_DAYS.en.findIndex(d => d.toLowerCase().startsWith(en[1].slice(0, 3))) : -1;
    if (dow >= 0) out.date = plus((dow - now.getDay() + 7) % 7);
  }

  const clock = raw.match(/(\d{1,2}):(\d{2})/)
    || raw.match(/(?:בשעה|בסביבות|ב-|ב |\bat |\baround )\s*(\d{1,2})(?![\d./:])(\s*וחצי|\s*ורבע)?/)
    || raw.match(/\b(\d{1,2})(?=\s*(?:am|pm)\b)/);
  if (clock) {
    let h = +clock[1];
    const mins = /^\d{2}$/.test(clock[2] || '') ? +clock[2] : /וחצי/.test(clock[2] || '') ? 30 : /ורבע/.test(clock[2] || '') ? 15 : 0;
    const evening = /בערב|אחה"צ|אחה״צ|אחר ?הצהריים|בצהריים|\d\s*pm\b|evening|afternoon/.test(raw);
    const morning = /בבוקר|\d\s*am\b|morning/.test(raw);
    // With no hint, 1–6 means the afternoon
    if (h < 12 && (evening || (!morning && h >= 1 && h <= 6))) h += 12;
    if (h < 24 && mins < 60) out.time = String(h).padStart(2, '0') + ':' + String(mins).padStart(2, '0');
  }
  return out;
}

// ── The list on the Players screen ──
function renderClients() {
  const box = document.getElementById('clients-box');
  if (!box) return;
  if (!canMessage()) { box.innerHTML = ''; return; }
  box.innerHTML = `
    <div class="section-divider">${t('privateClients')}</div>
    <div class="client-tools">
      <button class="btn btn-primary" onclick="openPasteModal()">${t('pasteMessage')}</button>
      <button class="btn btn-secondary" onclick="openCancelDayModal()">${t('cancelDayMsg')}</button>
      <button class="btn btn-secondary" onclick="openBroadcastModal()" ${clients.length ? '' : 'disabled'}>${t('msgAll')}</button>
      <button class="btn btn-secondary" onclick="openClientModal()">${t('addClient')}</button>
    </div>
    ${clients.map(c => `<div class="client card">
      <div class="client-who"><strong>${escH(c.player)}</strong>
        <small>${c.contact && c.contact !== c.player ? escH(c.contact) + SEP : ''}<bdi>${escH(c.phone)}</bdi>${SEP}${c.lang === 'en' ? 'English' : 'עברית'}</small></div>
      <button class="mini-btn" onclick="openMessageModal('${escQ(c.id)}')">${t('sendMsg')}</button>
      <button class="icon-btn" onclick="openClientModal('${escQ(c.id)}')" aria-label="${t('editClient')}">✎</button>
    </div>`).join('') || `<p class="hint client-empty">${t('noClients')}</p>`}`;
}

// A row of one-tap choices that stores its value in a hidden input
function choiceRow(field, options, chosen, after = '') {
  return `<div class="tp-row">${options.map(([v, label]) => `<button type="button" class="tp-chip${v === chosen ? ' on' : ''}" data-value="${escH(v)}" onclick="pickWho('${field}',this);${after}">${escH(label)}</button>`).join('')}</div>
    <input type="hidden" id="${field}" value="${escH(chosen)}">`;
}

function openClientModal(id) {
  if (!canMessage()) return;
  const c = clientById(id) || { player: '', contact: '', phone: '', lang: 'he' };
  const known = new Set(clients.map(x => x.player));
  const names = id ? [] : [...new Set(sessions.filter(s => s.type === 'private' || s.type === 'double')
    .map(s => (s.assignedPlayerName || s.name || '').trim()))].filter(n => n && n !== 'private' && n !== 'double' && !known.has(n));
  createModal(`
    <div class="sheet-title">${id ? t('editClient') : t('addClient')}</div>
    <div class="tp-label">${t('clientPlayer')}</div>
    <input type="text" id="cl-player" value="${escH(c.player)}">
    ${names.length ? `<div class="who names">${names.map(n => `<button type="button" class="tp-chip" data-value="${escH(n)}" onclick="document.getElementById('cl-player').value=this.dataset.value">${escH(n)}</button>`).join('')}</div>` : ''}
    <div class="tp-label">${t('clientContact')}</div>
    <input type="text" id="cl-contact" value="${escH(c.contact)}">
    <div class="tp-label">${t('clientPhone')}</div>
    <input type="text" id="cl-phone" inputmode="tel" dir="ltr" value="${escH(c.phone)}" placeholder="050-0000000">
    <div class="tp-label">${t('language')}</div>
    ${choiceRow('cl-lang', [['he', 'עברית'], ['en', 'English']], c.lang)}
    <div id="cl-error" class="error-box" style="margin-top:10px"></div>
    <div class="sheet-foot">
      <button class="btn btn-primary" onclick="saveClient('${escQ(id || '')}')">${t('save')}</button>
      ${id ? `<button class="btn btn-danger" onclick="removeClient('${escQ(id)}')">${t('removeClient')}</button>` : ''}
      <button class="btn btn-secondary" onclick="closeModal()">${t('cancel')}</button>
    </div>`);
}

function storeClients(list) {
  clients = list.sort((a, b) => a.player.localeCompare(b.player));
  saveUD('ch_clients', clients);
  renderClients();
}
function saveClient(id) {
  if (!requireAuth() || !canMessage()) return;
  const value = f => document.getElementById(f).value.trim();
  const c = { id: id || 'c' + Date.now(), player: value('cl-player'), contact: value('cl-contact'), phone: value('cl-phone'), lang: value('cl-lang') };
  const err = document.getElementById('cl-error');
  if (!c.player || waNumber(c.phone).length < 11) { err.textContent = t('clientNeeds'); err.style.display = 'block'; return; }
  storeClients([...clients.filter(x => x.id !== c.id), c]);
  logActivity('SAVE_CLIENT', '');
  closeModal();
}
function removeClient(id) {
  showConfirmModal(t('removeClientSure'), () => {
    if (!requireAuth() || !canMessage()) return;
    storeClients(clients.filter(c => c.id !== id));
    closeModal();
  });
}

// ── One message to one client ──
let _msg = null; // { client, slots, edited }

function openMessageModal(id, preset) {
  const client = clientById(id);
  if (!client || !canMessage()) return;
  _msg = { client, slots: [], edited: false };
  const next = upcomingOfClient(client)[0];
  const kind = preset?.kind || 'offer';
  const date = preset?.date || next?.date || dateISO(new Date());
  createModal(`
    <div class="sheet-title">${escH(client.contact || client.player)}</div>
    ${choiceRow('msg-kind', [['offer', t('kindOffer')], ['confirm', t('kindConfirm')], ['cancel', t('kindCancel')]], kind, 'refreshMessage()')}
    <div class="tp-label tp-label-row">${t('date')}<button type="button" class="link-btn" onclick="toggleMonthPicker('msg-date')">${t('fullCalendar')}</button></div>
    <div class="day-strip" id="msg-date-strip"></div>
    <div id="msg-date" hidden></div>
    ${timeFieldHtml('msg', preset?.time || next?.startTime || usualTimes()[0] || '16:00', 45)}
    <button type="button" class="mini-btn" style="margin-top:10px" onclick="addOfferTime()">${t('addTime')}</button>
    <div id="msg-slots"></div>
    <div class="tp-label">${t('messageText')}</div>
    <textarea id="msg-text" rows="4" dir="auto" oninput="_msg.edited=true"></textarea>
    <div class="sheet-foot">
      <button class="btn btn-primary" onclick="openWhatsApp(_msg.client, document.getElementById('msg-text').value)">${t('openWhatsApp')}</button>
      <button class="btn btn-secondary" onclick="closeModal()">${t('close')}</button>
    </div>`);
  pickDay('msg-date', date);
  // Any tap in the sheet may change the day or time
  document.querySelector('#app-modal .bottom-sheet').addEventListener('click', refreshMessage);
  document.getElementById('msg-start').closest('.bottom-sheet').addEventListener('input', e => { if (e.target.type === 'range') refreshMessage(); });
  refreshMessage();
}

const chosenSlot = () => ({ date: dpGetDates('msg-date')[0], time: document.getElementById('msg-start').value });

function refreshMessage() {
  const text = document.getElementById('msg-text');
  if (!text || _msg.edited) return;
  const kind = document.getElementById('msg-kind').value;
  const slots = kind === 'offer' && _msg.slots.length ? _msg.slots : [chosenSlot()];
  text.value = composeMessage(_msg.client, kind, slots);
}

function addOfferTime() {
  const slot = chosenSlot();
  if (!_msg.slots.some(s => s.date === slot.date && s.time === slot.time)) _msg.slots.push(slot);
  _msg.edited = false;
  drawOfferTimes();
}
function dropOfferTime(i) { _msg.slots.splice(i, 1); _msg.edited = false; drawOfferTimes(); }
function drawOfferTimes() {
  document.getElementById('msg-slots').innerHTML = _msg.slots.map((s, i) =>
    `<button type="button" class="tp-chip" onclick="dropOfferTime(${i})">${escH(whenText(lang === 'en' ? 'en' : 'he', s))} ×</button>`).join('');
  refreshMessage();
}

// ── The same thing to many: a send button per person ──
function sendRows(list) {
  return list.map(({ client, text, label }) => `<div class="client">
      <div class="client-who"><strong>${escH(client.player)}</strong><small>${escH(label || client.contact || '')}</small></div>
      <button type="button" class="mini-btn send-btn" data-client="${escH(client.id)}" data-text="${escH(text)}" onclick="sendQueued(this)">${t('sendMsg')}</button>
    </div>`).join('');
}
function sendQueued(btn) {
  openWhatsApp(clientById(btn.dataset.client), btn.dataset.text);
  btn.textContent = '✓ ' + t('opened');
}

let _cancelDay = null;

function openCancelDayModal(date) {
  if (!canMessage()) return;
  createModal(`
    <div class="sheet-title">${t('cancelDayMsg')}</div>
    <p class="hint">${t('cancelDayHint')}</p>
    <div class="day-strip" id="cd-date-strip"></div>
    <div id="cd-date" hidden></div>
    <div id="cd-list"></div>
    <div class="sheet-foot"><button class="btn btn-secondary" onclick="closeModal()">${t('close')}</button></div>`);
  _cancelDay = null;
  pickDay('cd-date', date || dateISO(new Date()));
  document.getElementById('cd-date-strip').closest('.bottom-sheet').addEventListener('click', drawCancelDay);
  drawCancelDay();
}

function drawCancelDay() {
  const list = document.getElementById('cd-list');
  const date = dpGetDates('cd-date')[0];
  if (!list || date === _cancelDay) return;
  _cancelDay = date;
  const day = sessions.filter(s => s.date === date && (s.type === 'private' || s.type === 'double') && !s.cancelled)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const matched = [], missing = [];
  day.forEach(s => {
    const client = clients.find(c => sessionsOfClient(c).includes(s));
    if (client) matched.push({ client, label: s.startTime, text: composeMessage(client, 'cancel', [{ date, time: s.startTime }]) });
    else missing.push(s);
  });
  list.innerHTML = !day.length ? `<div class="empty">${t('noPrivateThatDay')}</div>` : `
    ${sendRows(matched)}
    ${missing.length ? `<p class="hint">${t('noNumberFor')}: ${missing.map(s => `${escH(s.name)} (${s.startTime})`).join(', ')}</p>` : ''}
    <button type="button" class="btn btn-danger" onclick="cancelDaySessions('${date}')">${t('markCancelled')} (${day.length})</button>`;
}

async function cancelDaySessions(date) {
  if (!requireAuth() || !canMessage()) return;
  const day = sessions.filter(s => s.date === date && (s.type === 'private' || s.type === 'double') && !s.cancelled);
  const batch = db.batch();
  day.forEach(s => batch.update(db.collection('sessions').doc(s.id), { cancelled: { general: true, whole: false, from: null } }));
  await batch.commit();
  logActivity('CANCEL_PRIVATE_DAY', `${date} x${day.length}`);
  // The send buttons stay, so nobody gets missed
  const btn = document.querySelector('#cd-list .btn-danger');
  if (btn) { btn.disabled = true; btn.textContent = '✓ ' + t('markedCancelled'); }
}

function openBroadcastModal() {
  if (!canMessage()) return;
  const langs = [...new Set(clients.map(c => c.lang))];
  createModal(`
    <div class="sheet-title">${t('msgAll')}</div>
    <p class="hint">${t('msgAllHint')}</p>
    ${langs.map(l => `<div class="tp-label">${l === 'en' ? 'English' : 'עברית'}</div><textarea id="all-${l}" rows="3" dir="auto" oninput="drawBroadcast()"></textarea>`).join('')}
    <div id="all-list"></div>
    <div class="sheet-foot"><button class="btn btn-secondary" onclick="closeModal()">${t('close')}</button></div>`);
}
function drawBroadcast() {
  document.getElementById('all-list').innerHTML = sendRows(clients
    .map(client => ({ client, text: document.getElementById('all-' + client.lang)?.value.trim() }))
    .filter(x => x.text));
}

// ── A pasted message becomes "X wants to train at Y" ──
function openPasteModal() {
  if (!canMessage()) return;
  createModal(`
    <div class="sheet-title">${t('pasteMessage')}</div>
    <p class="hint">${t('pasteHint')}</p>
    <textarea id="in-text" rows="3" dir="auto" oninput="readIncoming()"></textarea>
    <button type="button" class="mini-btn" onclick="pasteClipboard()">${t('pasteBtn')}</button>
    <div id="in-result"></div>
    <div class="sheet-foot"><button class="btn btn-secondary" onclick="closeModal()">${t('close')}</button></div>`);
}
async function pasteClipboard() {
  const box = document.getElementById('in-text');
  try { box.value = await navigator.clipboard.readText(); readIncoming(); }
  catch (e) { box.focus(); }
}

function readIncoming() {
  const text = document.getElementById('in-text').value.trim();
  const result = document.getElementById('in-result');
  if (!text) { result.innerHTML = ''; return; }
  if (!clients.length) { result.innerHTML = `<p class="hint">${t('noClients')}</p>`; return; }
  const found = parseRequest(text);
  const low = text.toLowerCase();
  const named = clients.find(c => [c.player, c.contact].some(n => n && low.includes(n.toLowerCase())));
  result.innerHTML = `
    <div class="popup" id="in-popup"></div>
    <div class="tp-label">${t('fromWho')}</div>
    ${choiceRow('in-client', clients.map(c => [c.id, c.player]), named?.id || '', 'drawIncoming(true)')}
    ${choiceRow('in-intent', [['request', t('wantsTrain')], ['cancel', t('wantsCancel')]], found.intent, 'drawIncoming(true)')}
    <div class="day-strip" id="in-date-strip"></div>
    <div id="in-date" hidden></div>
    ${timeFieldHtml('in', found.time || usualTimes()[0] || '16:00', 45)}
    <div id="in-action"></div>`;
  pickDay('in-date', found.date || dateISO(new Date()));
  result.dataset.sure = JSON.stringify({ date: !!found.date, time: !!found.time });
  result.onclick = () => drawIncoming(false);
  drawIncoming(false);
}

function drawIncoming(changed) {
  const popup = document.getElementById('in-popup');
  if (!popup) return;
  const client = clientById(document.getElementById('in-client').value);
  const cancel = document.getElementById('in-intent').value === 'cancel';
  const date = dpGetDates('in-date')[0];
  const time = document.getElementById('in-start').value;
  const sure = JSON.parse(document.getElementById('in-result').dataset.sure);
  const d = parseDate(date);
  const when = `${t(FULL_DAY_KEYS[d.getDay()])} ${d.getDate()}/${d.getMonth() + 1} ${t('atTime')} ${time}`;
  const action = document.getElementById('in-action');
  popup.innerHTML = `<strong>${escH(client ? client.player : t('someone'))} ${cancel ? t('wantsCancel') : t('wantsTrain')}</strong>
    <span>${escH(when)}</span>
    ${!sure.date || !sure.time ? `<small>${t('checkWhen')}</small>` : ''}`;
  if (!client) { action.innerHTML = `<p class="hint">${t('pickWhoSent')}</p>`; return; }

  if (cancel) {
    const list = upcomingOfClient(client);
    const match = list.find(s => s.date === date && s.startTime === time) || list.find(s => s.date === date) || (!sure.date && list[0]);
    action.innerHTML = match
      ? `<button type="button" class="btn btn-danger" onclick="acceptCancel('${escQ(client.id)}','${escQ(match.id)}')">${t('cancelThat')} <bdi>${parseDate(match.date).getDate()}/${parseDate(match.date).getMonth() + 1} ${match.startTime}</bdi></button>`
      : `<p class="hint">${t('noSessionThen')}</p>`;
    return;
  }
  const end = document.getElementById('in-end').value;
  const clash = sessions.find(s => s.date === date && !s.cancelled && s.startTime < end && time < s.endTime);
  action.innerHTML = `${clash ? `<p class="hint warn">${t('clashWith')} ${escH(clash.name)} <bdi>${clash.startTime}–${clash.endTime}</bdi></p>` : ''}
    <button type="button" class="btn btn-primary" onclick="acceptRequest('${escQ(client.id)}')">${t('addToCalendar')}</button>
    <button type="button" class="btn btn-secondary" onclick="openMessageModal('${escQ(client.id)}',{kind:'offer'})">${t('offerOther')}</button>`;
}

let _accepting = false;
async function acceptRequest(id) {
  const client = clientById(id);
  if (!client || _accepting || !requireAuth() || !canMessage()) return;
  _accepting = true;
  const date = dpGetDates('in-date')[0];
  const time = document.getElementById('in-start').value;
  try {
    await writeSessions([{
      date, name: client.player, type: 'private', startTime: time, endTime: document.getElementById('in-end').value,
      groupId: null, assignedPlayerName: client.player, assignedCoachId: currentUser.id,
      notes: '', cancelled: false, attendance: null, recurring: null,
    }]);
    logActivity('ADD_FROM_MESSAGE', date);
    openMessageModal(id, { kind: 'confirm', date, time });
  } finally { _accepting = false; }
}

async function acceptCancel(clientId, sessionId) {
  const s = sessions.find(x => x.id === sessionId);
  if (!s || !requireAuth() || !canMessage()) return;
  await db.collection('sessions').doc(sessionId).update({ cancelled: { general: true, whole: false, from: null } });
  logActivity('CANCEL_FROM_MESSAGE', s.date);
  openMessageModal(clientId, { kind: 'cancel', date: s.date, time: s.startTime });
}

// A phone automation (MacroDroid on Android) can open the app with a received message:
//   .../CoachHours/#msg=<sender>: <text>
// The part after # stays on the phone; it is never sent to the web server.
let _incoming = null;
let _incomingReady = false;

function takeIncoming() {
  if (!location.hash.startsWith('#msg=')) return;
  // Decoded run by run, so a lone % in a message doesn't spoil the rest
  const text = location.hash.slice(5).replace(/(%[0-9a-f]{2})+/gi, run => {
    try { return decodeURIComponent(run); } catch (e) { return run; }
  });
  history.replaceState(null, '', location.pathname + location.search);
  _incoming = text.slice(0, 2000);
}

// Waits for sign-in and the calendar, so clashes and cancellations can be matched
function showIncoming() {
  if (!_incoming || !_incomingReady || !currentUser || !canMessage()) return;
  const text = _incoming;
  _incoming = null;
  openPasteModal();
  document.getElementById('in-text').value = text;
  readIncoming();
}

takeIncoming();
window.addEventListener('hashchange', () => { takeIncoming(); showIncoming(); });