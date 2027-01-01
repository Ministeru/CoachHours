// ─── MONTHLY SCHEDULE ─────────────────────────────────────
// A month's schedule is its weekly pattern, read straight from the sessions, so there is
// no second list to keep in sync. Copying a month repeats that pattern in another month.

const monthKey = d => dateISO(d).slice(0, 7);
const shiftMonth = (key, by) => { const [y, m] = key.split('-').map(Number); return monthKey(new Date(y, m - 1 + by, 1)); };
const monthLabel = key => monthName(Number(key.slice(5)) - 1);

function weekdayDates(key, dow) {
  const [y, m] = key.split('-').map(Number);
  const out = [];
  for (let d = new Date(y, m - 1, 1); d.getMonth() === m - 1; d.setDate(d.getDate() + 1)) {
    if (d.getDay() === dow) out.push(dateISO(d));
  }
  return out;
}

const whoKey = s => s.groupId || s.assignedPlayerName || s.name || '';

// Names typed on sessions that aren't tied to a saved group or player, newest first
function usedNames() {
  const recent = [...sessions].sort((a, b) => b.date.localeCompare(a.date)).filter(s => !s.groupId && !s.assignedPlayerName && s.name);
  return [...new Set(recent.map(s => s.name))].filter(n => !SESSION_TYPES.some(x => x.id === n));
}

function monthSlots(key) {
  const slots = {};
  sessions.filter(s => s.date.startsWith(key) && whoKey(s)).forEach(s => {
    const dow = parseDate(s.date).getDay();
    const id = [dow, s.startTime, s.endTime, s.type, whoKey(s), s.assignedCoachId || ''].join('|');
    (slots[id] = slots[id] || {
      id, dow, start: s.startTime, end: s.endTime, type: s.type, groupId: s.groupId || null,
      player: s.assignedPlayerName || null, coachId: s.assignedCoachId || null,
      name: (s.groupId && groups[s.groupId]?.name) || s.assignedPlayerName || s.name, list: [],
    }).list.push(s);
    if (s.big != null) slots[id].big = s.big;
  });
  return Object.values(slots).sort((a, b) => a.dow - b.dow || a.start.localeCompare(b.start));
}

// Nearest earlier month that has something to copy
function sourceMonthFor(key) {
  for (let i = 1; i <= 6; i++) {
    const k = shiftMonth(key, -i);
    if (monthSlots(k).length) return k;
  }
  return null;
}

// Sessions that copying would create. Never back-fills days already gone by.
function plannedCopies(slots, target) {
  const today = dateISO(new Date());
  const taken = new Set(sessions.filter(s => s.date.startsWith(target)).map(s => [s.date, s.startTime, whoKey(s)].join('|')));
  const fresh = [];
  let existing = 0;
  slots.forEach(slot => weekdayDates(target, slot.dow).forEach(date => {
    if (target === today.slice(0, 7) && date < today) return;
    const k = [date, slot.start, slot.groupId || slot.player || slot.name].join('|');
    if (taken.has(k)) { existing++; return; }
    taken.add(k);
    fresh.push({
      date, name: slot.name, type: slot.type, startTime: slot.start, endTime: slot.end,
      groupId: slot.groupId, assignedPlayerName: slot.player, assignedCoachId: slot.coachId,
      notes: '', cancelled: false, attendance: null, big: slot.big ?? null,
      recurring: { freq: 'weekly', parentId: 'plan-' + target },
    });
  }));
  return { fresh, existing };
}

async function writeSessions(list) {
  for (let i = 0; i < list.length; i += 400) {
    const batch = db.batch();
    list.slice(i, i + 400).forEach(data => batch.set(db.collection('sessions').doc(),
      { ...data, createdBy: currentUser.id, createdAt: firebase.firestore.FieldValue.serverTimestamp() }));
    await batch.commit();
  }
}

// ── The schedule view ──
function renderPlanView() {
  const key = monthKey(calDate);
  const body = document.getElementById('cal-body');
  document.getElementById('cal-title').textContent = monthLabel(key) + ' ' + calDate.getFullYear();
  if (!isAdmin()) { body.innerHTML = `<div class="empty">${t('planAdminOnly')}</div>`; return; }

  const slots = monthSlots(key);
  const source = slots.length ? null : sourceMonthFor(key);
  const next = shiftMonth(key, 1);
  const canCopyHere = key >= monthKey(new Date());

  const top = slots.length
    ? (next >= monthKey(new Date()) ? `<button class="btn btn-primary" onclick="openCopyMonth('${key}','${next}')">${t('copyTo')} ${monthLabel(next)}</button>` : '')
    : source && canCopyHere
      ? `<button class="btn btn-primary" onclick="openCopyMonth('${source}','${key}')">${t('copyFrom')} ${monthLabel(source)}</button>`
      : '';

  const days = [0, 1, 2, 3, 4, 5, 6].map(dow => {
    const rows = slots.filter(x => x.dow === dow).map(x => `
      <button class="slot" style="--c:${typeInfo(x.type).color}" onclick="openSlotModal(${dow},'${escQ(x.id)}')">
        <span class="slot-time" dir="ltr">${x.start}<small>${x.end}</small></span>
        <span class="slot-name">${escH(x.name)}<small>${t(x.type)}</small></span>
        <span class="slot-count">×${x.list.length}</span>
      </button>`).join('');
    return `<section class="plan-day">
      <header><strong>${t(FULL_DAY_KEYS[dow])}</strong>
        ${canCopyHere ? `<button class="round-add" onclick="openSlotModal(${dow})" aria-label="${t('addSlot')}">+</button>` : ''}</header>
      ${rows || `<p class="hint">${t('noSessions')}</p>`}
    </section>`;
  }).join('');

  body.innerHTML = `<div class="plan">
    <p class="hint">${slots.length ? t('planHint') : t('planEmpty')}</p>
    ${top}
    <div class="plan-days">${days}</div>
  </div>`;
}

// ── Copy a month ──
let _copy = null;

function openCopyMonth(source, target) {
  if (!isAdmin()) return;
  const slots = monthSlots(source);
  // One-off sessions start unticked; weekly ones start ticked
  _copy = { source, target, slots, on: new Set(slots.filter(x => x.list.length > 1).map(x => x.id)), skip: new Set(), day: null };
  createModal('<div id="copy-body"></div>', 'wide');
  renderCopyBody();
}

// What will be created: the ticked slots, minus the days that were switched off
function copyFresh() {
  const { slots, on, target, skip } = _copy;
  const { fresh, existing } = plannedCopies(slots.filter(x => on.has(x.id)), target);
  return { all: fresh, fresh: fresh.filter(s => !skip.has(s.date)), existing };
}

function renderCopyBody() {
  const { source, target, slots, on, skip, day } = _copy;
  const { all, fresh, existing } = copyFresh();
  const [y, m] = target.split('-').map(Number);
  const first = new Date(y, m - 1, 1).getDay();
  const last = new Date(y, m, 0).getDate();
  const heads = DAY_KEYS.map(k => `<div class="month-day-header">${t(k)}</div>`).join('');
  let cells = '<div class="month-day empty-day"></div>'.repeat(first);
  for (let d = 1; d <= last; d++) {
    const iso = `${target}-${String(d).padStart(2, '0')}`;
    const added = all.filter(s => s.date === iso);
    const there = sessions.filter(s => s.date === iso);
    const chip = (s, cls) => `<div class="month-chip ${cls}" style="--c:${typeInfo(s.type).color}">${s.startTime} ${escH(s.name)}</div>`;
    cells += `<button type="button" class="month-day${day === iso ? ' picked' : ''}${skip.has(iso) ? ' skipped' : ''}" onclick="pickCopyDay('${iso}')">
      <span class="month-day-num">${d}</span>
      <span class="month-chips">${there.map(s => chip(s, 'old')).join('')}${added.map(s => chip(s, 'new')).join('')}</span></button>`;
  }
  const dayList = day ? all.filter(s => s.date === day) : [];
  const dayBox = day ? `<div class="copy-day">
      <strong>${t(FULL_DAY_KEYS[parseDate(day).getDay()])} ${parseDate(day).getDate()}/${m}</strong>
      ${dayList.map(s => `<div><bdi>${s.startTime}–${s.endTime}</bdi>${SEP}${escH(s.name)}</div>`).join('') || `<div class="hint">${t('nothingNew')}</div>`}
      ${dayList.length ? `<button type="button" class="mini-btn" onclick="skipCopyDay('${day}')">${skip.has(day) ? t('keepDay') : t('skipDay')}</button>` : ''}
    </div>` : '';

  document.getElementById('copy-body').innerHTML = `
    <div class="sheet-title">${monthLabel(source)} → ${monthLabel(target)} ${y}</div>
    <p class="hint" style="margin-bottom:10px">${t('monthHint')}</p>
    <div class="month-grid copy-grid">${heads}${cells}</div>
    ${dayBox}
    <div class="tp-label">${t('weeklySlots')}</div>
    <p class="hint">${t('copyHint')}</p>
    ${slots.map((x, i) => `<label class="copy-row" style="--c:${typeInfo(x.type).color}">
      <input type="checkbox" class="switch" ${on.has(x.id) ? 'checked' : ''} onchange="toggleCopySlot(${i}, this.checked)">
      <span class="slot-name">${escH(x.name)}<small>${t(FULL_DAY_KEYS[x.dow])}${SEP}${x.start}–${x.end}</small></span>
      <span class="slot-count">×${x.list.length}</span>
    </label>`).join('')}
    <div class="sheet-foot">
      <p class="hint">${fresh.length} ${t('willCreate')}${existing ? SEP + existing + ' ' + t('alreadyThere') : ''}</p>
      <button class="btn btn-primary" id="copy-go" ${fresh.length ? '' : 'disabled'} onclick="runCopyMonth()">${t('createSessions')}</button>
      <button class="btn btn-secondary" onclick="closeModal()">${t('cancel')}</button>
    </div>`;
}

// Redraws without losing the scroll position
function redrawCopy() {
  const sheet = document.querySelector('#app-modal .bottom-sheet');
  const y = sheet.scrollTop;
  renderCopyBody();
  sheet.scrollTop = y;
}
function pickCopyDay(iso) { _copy.day = iso; redrawCopy(); }
function skipCopyDay(iso) { if (!_copy.skip.delete(iso)) _copy.skip.add(iso); redrawCopy(); }
function toggleCopySlot(i, checked) {
  const id = _copy.slots[i].id;
  if (checked) _copy.on.add(id); else _copy.on.delete(id);
  redrawCopy();
}

async function runCopyMonth() {
  if (!requireAuth() || !isAdmin()) return;
  const { target } = _copy;
  const { fresh } = copyFresh();
  document.getElementById('copy-go').disabled = true;
  try {
    await writeSessions(fresh);
    logActivity('COPY_MONTH', `${target} x${fresh.length}`);
    closeModal();
    const [y, m] = target.split('-').map(Number);
    calDate = new Date(y, m - 1, 1);
    calView = 'month';
    showScreen('calendar');
  } catch (e) {
    console.error('[CoachHours] copy month error:', e);
    document.getElementById('copy-go').disabled = false;
    alert(t('contractFailed'));
  }
}

// ── Add or change one weekly slot ──
let _slot = null;

// Upcoming sessions of a slot that are safe to change: not gone by, no attendance taken
function openSessionsOf(slot) {
  const today = dateISO(new Date());
  return slot.list.filter(s => s.date >= today && !s.attendance && !s.cancelled);
}

function openSlotModal(dow, id) {
  if (!isAdmin()) return;
  const slot = id ? monthSlots(monthKey(calDate)).find(x => x.id === id) : null;
  _slot = { dow, slot, who: slot ? null : '', type: 'group' };
  const who = slot ? '' : `
    <div class="tp-label">${t('sessionType')}</div>
    <div class="tp-row">${['group', 'private', 'double'].map(x => `<button type="button" class="tp-chip slot-type${x === 'group' ? ' on' : ''}" data-type="${x}" onclick="pickSlotType('${x}')">${t(x)}</button>`).join('')}</div>
    <div class="tp-label">${t('sessionName')}</div>
    <input type="text" id="slot-new" oninput="typedSlotName()">
    <div class="who names">${usedNames().map(n => `<button type="button" class="tp-chip" data-who="n:${escH(n)}" onclick="pickSlotWho(this)">${escH(n)}</button>`).join('')}</div>
    <div class="tp-label">${t('selectGroup')}</div>
    <div class="who">${Object.values(groups).map(g => `<button type="button" class="tp-chip" data-who="g:${escH(g.id)}" onclick="pickSlotWho(this)">${escH(g.name)}</button>`).join('')}</div>
    <div class="tp-label">${t('playerLabel')}</div>
    <div class="who">${getAllPlayers().map(n => `<button type="button" class="tp-chip" data-who="p:${escH(n)}" onclick="pickSlotWho(this)">${escH(n)}</button>`).join('')}</div>`;
  const mins = slot ? timeToMins(slot.end) - timeToMins(slot.start) : 45;
  const count = slot ? openSessionsOf(slot).length : null;
  createModal(`
    <div class="sheet-title">${slot ? escH(slot.name) : t('addSlot')}${SEP}${t(FULL_DAY_KEYS[dow])}</div>
    ${who}
    ${timeFieldHtml('slot', slot ? slot.start : usualTimes()[0] || '16:00', mins)}
    ${slot ? `<p class="hint" style="margin-top:10px">${count} ${t('upcomingChange')}</p>` : ''}
    <div id="slot-error" class="error-box"></div>
    <div class="sheet-foot">
      <button class="btn btn-primary" onclick="saveSlot()">${t('save')}</button>
      ${slot ? `<button class="btn btn-danger" onclick="removeSlot()">${t('removeSlot')}</button>` : ''}
      <button class="btn btn-secondary" onclick="closeModal()">${t('cancel')}</button>
    </div>`);
}

function pickSlotWho(btn) {
  document.querySelectorAll('#app-modal .who .tp-chip').forEach(b => b.classList.toggle('on', b === btn));
  _slot.who = btn.dataset.who;
  const [kind, value] = [_slot.who.slice(0, 1), _slot.who.slice(2)];
  const last = kind === 'n' && [...sessions].sort((a, b) => b.date.localeCompare(a.date)).find(s => s.name === value);
  pickSlotType(kind === 'g' ? 'group' : kind === 'p' ? 'private' : last.type);
}

function pickSlotType(type) {
  _slot.type = type;
  document.querySelectorAll('#app-modal .slot-type').forEach(b => b.classList.toggle('on', b.dataset.type === type));
}

function typedSlotName() {
  const name = document.getElementById('slot-new').value.trim();
  document.querySelectorAll('#app-modal .who .tp-chip').forEach(b => b.classList.remove('on'));
  _slot.who = name ? 'n:' + name : '';
}

function slotError(msg) {
  const el = document.getElementById('slot-error');
  el.textContent = msg;
  el.style.display = 'block';
}

async function saveSlot() {
  if (!requireAuth() || !isAdmin()) return;
  const start = document.getElementById('slot-start').value;
  const end = document.getElementById('slot-end').value;
  const { slot, dow, who } = _slot;
  if (timeToMins(end) <= timeToMins(start)) return slotError(t('errEndBeforeStart'));
  if (slot) {
    const batch = db.batch();
    openSessionsOf(slot).forEach(s => batch.update(db.collection('sessions').doc(s.id), { startTime: start, endTime: end }));
    await batch.commit();
    logActivity('EDIT_SLOT', slot.name);
  } else {
    if (!who) return slotError(t('pickWho'));
    const kind = who.slice(0, 1);
    const value = who.slice(2);
    const { fresh } = plannedCopies([{
      dow, start, end, type: _slot.type, groupId: kind === 'g' ? value : null,
      player: kind === 'p' ? value : null, coachId: currentUser.id, name: kind === 'g' ? groups[value].name : value,
    }], monthKey(calDate));
    if (!fresh.length) return slotError(t('nothingToAdd'));
    await writeSessions(fresh);
    logActivity('ADD_SLOT', `${fresh.length}`);
  }
  closeModal();
}

function removeSlot() {
  const { slot } = _slot;
  const doomed = openSessionsOf(slot);
  showConfirmModal(`${doomed.length} ${t('upcomingRemove')}`, async () => {
    if (!requireAuth() || !isAdmin()) return;
    const batch = db.batch();
    doomed.forEach(s => batch.delete(db.collection('sessions').doc(s.id)));
    await batch.commit();
    logActivity('REMOVE_SLOT', slot.name);
    closeModal();
  });
}

// Reminder on the home screen when a month still needs its schedule
function planReminderHtml() {
  if (!isAdmin()) return '';
  const now = new Date();
  const thisKey = monthKey(now);
  const lastDays = now.getDate() > new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - 7;
  const has = key => monthSlots(key).length > 0;
  let source, target;
  if (!has(thisKey)) { source = sourceMonthFor(thisKey); target = thisKey; }
  else if (lastDays && !has(shiftMonth(thisKey, 1))) { source = thisKey; target = shiftMonth(thisKey, 1); }
  if (!source) return '';
  return `<button class="remind" onclick="openCopyMonth('${source}','${target}')">
    <span><strong>${t('setUp')} ${monthLabel(target)}</strong><small>${t('copyFrom')} ${monthLabel(source)}</small></span><b>→</b></button>`;
}
