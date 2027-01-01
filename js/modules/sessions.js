// ─── SESSION MODAL (Admin) ─────────────────────────────────
// Modal state
let _modalSession = null; // null = new, object = editing

function openSessionModal(date, time, sessionId, presetGroupId) {
  if (!isAdmin()) return;
  _modalSession = sessionId ? sessions.find(s => s.id === sessionId) : null;
  const s = _modalSession;
  // Reset modal state vars to match current session (or defaults for new)
  _sessionType = s?.type || (presetGroupId ? 'group' : 'private');
  _recurringFreq = 'none';
  _rainMode = s?.cancelled ? (s.cancelled.general ? 'general' : s.cancelled.whole ? 'whole' : s.cancelled.from ? 'from' : 'none') : 'none';

  const start = s?.startTime || time || usualTimes()[0] || '16:00';
  const mins = s ? Math.max(5, scheduledMinutes(s)) : typeInfo(_sessionType).unit;
  const groupId = s?.groupId || presetGroupId || '';
  const player = s?.assignedPlayerName || '';

  const coachOptions = allCoaches.map(c =>
    `<option value="${c.id}" ${s?.assignedCoachId===c.id?'selected':''}>${escH(c.username)}</option>`
  ).join('');
  const who = (field, value, label, on) =>
    `<button type="button" class="tp-chip${on?' on':''}" data-value="${escH(value)}" onclick="pickWho('${field}',this)">${escH(label)}</button>`;

  let rainSection = '';
  if (s) {
    const chip = (mode, label) => `<button type="button" class="chip${_rainMode===mode?' active':''}" id="rain-${mode}" onclick="setRainCancel('${mode}')">${t(label)}</button>`;
    const froms = [];
    for (let m = timeToMins(s.startTime) + 15; m < timeToMins(s.endTime); m += 15) froms.push(addMins('00:00', m));
    const from = s.cancelled?.from || froms[0] || s.startTime;
    rainSection = `<div class="form-group">
      <div class="tp-label">${t('rainCancel')}</div>
      <div class="chip-group">${chip('none','uncancel')}${chip('general','cancelGeneral')}${chip('whole','rainWhole')}${chip('from','rainFrom')}</div>
      <div id="rain-from-row" style="margin-top:8px;display:${_rainMode==='from'?'':'none'}">
        <div class="tp-row" dir="ltr">${[...new Set([...froms, from])].sort().map(x =>
          `<button type="button" class="tp-chip${x===from?' on':''}" data-value="${x}" onclick="pickWho('rain-from-time',this)">${x}</button>`).join('')}</div>
        <input type="hidden" id="rain-from-time" value="${from}">
      </div>
    </div>`;
  }

  createModal(`
    <div class="sheet-title">${s ? t('editSession') : t('newSession')}</div>

    <div class="tp-row type-row">
      ${SESSION_TYPES.map(x => `<button type="button" class="tp-chip type-chip${_sessionType===x.id?' on':''}" style="--c:${x.color}" id="sm-type-${x.id}" onclick="setSessionType('${x.id}')">${t(x.id)}</button>`).join('')}
    </div>

    <div class="tp-label">${t('sessionName')}</div>
    <input type="text" id="sm-name" value="${s?escH(s.name):''}" placeholder="${lang==='he'?'שם, או בחר למטה':'Type a name, or pick below'}">
    <div class="who names">${usedNames().map(n => `<button type="button" class="tp-chip" data-value="${escH(n)}" onclick="document.getElementById('sm-name').value=this.dataset.value">${escH(n)}</button>`).join('')}</div>

    <div id="sm-group-row" style="display:${isGroupType(_sessionType)?'':'none'}">
      <div class="tp-label">${t('selectGroup')}</div>
      <div class="who">${Object.values(groups).map(g => who('sm-group', g.id, g.name, g.id===groupId)).join('')}</div>
      <input type="hidden" id="sm-group" value="${escH(groupId)}">
    </div>

    <div id="sm-player-row" style="display:${isPlayerType(_sessionType)?'':'none'}">
      <div class="tp-label">${t('playerLabel')}</div>
      <div class="who">${getAllPlayers().map(n => who('sm-player', n, n, n===player)).join('')}</div>
      <input type="hidden" id="sm-player" value="${escH(player)}">
    </div>

    <div id="sm-big-row" style="display:${_sessionType==='group'?'':'none'}">
      <div class="tp-label">${t('groupSize')}</div>
      <div class="tp-row">
        ${[['0','sizeSmall'],['1','sizeBig']].map(([v,k]) => `<button type="button" class="tp-chip${((s?.big ?? defaultBig({ groupId, name: s?.name, date: s?.date || date || dateISO(calDate) }))?'1':'0')===v?' on':''}" data-value="${v}" onclick="pickWho('sm-big',this)">${t(k)}</button>`).join('')}
      </div>
      <input type="hidden" id="sm-big" value="${s?.big == null ? '' : s.big ? '1' : '0'}">
    </div>

    <div class="tp-label tp-label-row">${t('date')}<button type="button" class="link-btn" onclick="toggleMonthPicker('sm-date')">${t('fullCalendar')}</button></div>
    <div class="day-strip" id="sm-date-strip"></div>
    <div id="sm-date" hidden></div>

    ${timeFieldHtml('sm', start, mins)}
    <div id="sm-time-error" class="error-box" style="margin-bottom:8px"></div>
    ${rainSection}

    <details class="more">
      <summary>${t('moreOptions')}</summary>

      <div class="form-group">
        <label class="form-label">${t('notes')}</label>
        <textarea id="sm-notes" rows="2">${s?escH(s.notes||''):''}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label">${t('assignCoach')}</label>
        <select id="sm-coach"><option value="">${t('selectCoach')}</option>${coachOptions}</select>
      </div>
      ${!s ? `<div class="form-group">
        <label class="form-label">${t('recurring')}</label>
        <div class="chip-group">
          <button type="button" class="chip active" id="rec-none" onclick="setRecurring('none')">${t('recurringNone')}</button>
          <button type="button" class="chip" id="rec-weekly" onclick="setRecurring('weekly')">${t('recurringWeekly')}</button>
          <button type="button" class="chip" id="rec-biweekly" onclick="setRecurring('biweekly')">${t('recurringBiweekly')}</button>
          <button type="button" class="chip" id="rec-monthly" onclick="setRecurring('monthly')">${t('recurringMonthly')}</button>
        </div>
        <div id="rec-until-row" style="display:none;margin-top:8px">
          <label class="form-label">${t('until')}</label>
          <div id="sm-until-picker"></div>
        </div>
      </div>` : `
      <button type="button" class="btn btn-secondary" onclick="_toggleCopyPanel()">${lang==='he'?'העתק לתאריכים':'Copy to dates'}</button>
      <div id="sm-copy-panel" style="display:none;margin-top:8px">
        <div id="sm-copy-picker"></div>
        <button type="button" class="btn btn-primary" onclick="_confirmCopySession('${escQ(s.id)}')">${lang==='he'?'העתק':'Copy'}</button>
      </div>
      <button type="button" class="btn btn-danger" onclick="confirmDeleteSession('${escQ(s.id)}')">${t('deleteSession')}</button>`}
    </details>

    <div class="sheet-foot">
      <button class="btn btn-primary" onclick="saveSessionModal()">${t('save')}</button>
      <button class="btn btn-secondary" onclick="closeModal()">${t('cancel')}</button>
    </div>
  `);

  pickDay('sm-date', s ? s.date : date || dateISO(calDate));
}

function pickWho(field, btn) {
  btn.parentElement.querySelectorAll('.tp-chip').forEach(b => b.classList.toggle('on', b === btn));
  document.getElementById(field).value = btn.dataset.value;
  if (field === 'sm-group') onGroupChange(btn.dataset.value);
}

function getAllPlayers() {
  const seen = new Set();
  Object.values(groups).forEach(g => g.players.forEach(p => seen.add(p)));
  Object.values(players).forEach(p => seen.add(p.name));
  return [...seen].sort();
}

function onGroupChange(groupId) {
  const g = groups[groupId];
  if (!g) return;
  const nameEl = document.getElementById('sm-name');
  if (nameEl) nameEl.value = g.name;
  // A different group starts from its own roster size
  document.getElementById('sm-big').value = '';
  document.querySelectorAll('#sm-big-row .tp-chip').forEach(b => b.classList.toggle('on', b.dataset.value === (defaultBig({ groupId }) ? '1' : '0')));
}

let _sessionType = 'private';
let _recurringFreq = 'none';
let _rainMode = 'none';

function setSessionType(type) {
  _sessionType = type;
  SESSION_TYPES.forEach(x => {
    document.getElementById('sm-type-'+x.id)?.classList.toggle('on', x.id===type);
  });
  document.getElementById('sm-group-row').style.display  = isGroupType(type)  ? '' : 'none';
  document.getElementById('sm-player-row').style.display = isPlayerType(type) ? '' : 'none';
  document.getElementById('sm-big-row').style.display    = type === 'group'   ? '' : 'none';
  // New sessions start at the length the rate is written for
  if (!_modalSession) tpSet('sm', { mins: typeInfo(type).unit });
}
function setRecurring(freq) {
  _recurringFreq = freq;
  ['none','weekly','biweekly','monthly'].forEach(f => {
    document.getElementById('rec-'+f)?.classList.toggle('active', f===freq);
  });
  const row = document.getElementById('rec-until-row');
  if (row) row.style.display = freq !== 'none' ? '' : 'none';
  // Build the "until" picker the first time recurring is enabled in THIS modal
  // (guard on the container being empty, since _dpState persists across modals).
  const cont = document.getElementById('sm-until-picker');
  if (freq !== 'none' && cont && !cont.children.length) {
    dpInit('sm-until-picker', [], { single: true });
    dpRender('sm-until-picker');
  }
}

function setRainCancel(mode) {
  _rainMode = mode;
  const fromRow = document.getElementById('rain-from-row');
  if (fromRow) fromRow.style.display = mode==='from' ? '' : 'none';
  ['none','general','whole','from'].forEach(m => {
    document.getElementById('rain-'+m)?.classList.toggle('active', m===mode);
  });
}

async function saveSessionModal() {
  let name    = document.getElementById('sm-name')?.value.trim();
  const start = document.getElementById('sm-start')?.value;
  const end   = document.getElementById('sm-end')?.value;
  const date  = dpGetDates('sm-date')[0];
  const coach  = document.getElementById('sm-coach')?.value || null;
  const grp    = document.getElementById('sm-group')?.value || null;
  const player = document.getElementById('sm-player')?.value.trim() || null;
  const type   = _sessionType;
  const notes  = document.getElementById('sm-notes')?.value.trim() || '';

  // Auto-fill name from group or player if left blank
  if (!name) {
    if (isGroupType(type) && grp) name = groups[grp]?.name || '';
    else if (isPlayerType(type)) name = player || '';
    if (!name) name = t(type); // final fallback: "Private", "Group", etc.
  }

  if (!start || !end || !date) return;

  const timeErrEl = document.getElementById('sm-time-error');
  if (timeToMins(end) <= timeToMins(start)) {
    if (timeErrEl) { timeErrEl.textContent = t('errEndBeforeStart'); timeErrEl.style.display = 'block'; }
    return;
  }
  if (timeErrEl) timeErrEl.style.display = 'none';

  const bigRaw = document.getElementById('sm-big').value;
  const big = type === 'group' && bigRaw !== '' ? bigRaw === '1' : null;

  const base = {
    big,
    name, startTime: start, endTime: end, date, notes,
    type, assignedCoachId: coach || null,
    groupId: isGroupType(type) ? grp : null,
    assignedPlayerName: isPlayerType(type) ? player : null,
    cancelled: false, attendance: null, recurring: null
  };

  if (_modalSession) {
    // Editing existing
    const patch = { name, startTime: start, endTime: end, date, notes, type, assignedCoachId: coach||null,
      groupId: isGroupType(type)?grp:null, assignedPlayerName: isPlayerType(type)?player:null, big };
    // Handle cancellation
    if (_rainMode === 'none') patch.cancelled = false;
    else if (_rainMode === 'general') patch.cancelled = { general: true, whole: false, from: null };
    else if (_rainMode === 'whole') patch.cancelled = { whole: true, from: null, reason: 'rain' };
    else if (_rainMode === 'from') {
      const fromTime = document.getElementById('rain-from-time')?.value || start;
      patch.cancelled = { whole: false, from: fromTime, reason: 'rain' };
    }

    // Feature 4: find adjacent session before the write (uses in-memory sessions)
    const oldEndTime = _modalSession.endTime;
    const oldDate    = _modalSession.date;
    let adjacentSession = null;
    if (timeToMins(end) > timeToMins(oldEndTime)) {
      adjacentSession = sessions.find(s =>
        s.date === oldDate &&
        s.id !== _modalSession.id &&
        s.startTime === oldEndTime
      );
    }

    await updateSession(_modalSession.id, patch);
    logActivity('EDIT_SESSION', name);

    if (adjacentSession) {
      await updateSession(adjacentSession.id, { startTime: end });
    }
  } else {
    // New session
    const until = dpGetDates('sm-until-picker')[0];
    if (_recurringFreq !== 'none' && until) {
      await createRecurringSessions(base, _recurringFreq, until);
    } else {
      await createSession(base);
    }
  }
  closeModal();
}

function confirmDeleteSession(sessionId) {
  const s = sessions.find(x => x.id === sessionId);
  showConfirmModal(t('confirmDeleteMsg'), async () => {
    closeModal();
    await deleteSessionDoc(sessionId);
  });
}

function _toggleCopyPanel() {
  const p = document.getElementById('sm-copy-panel');
  if (!p) return;
  if (p.style.display === 'none') {
    p.style.display = '';
    dpInit('sm-copy-picker', []);
    dpRender('sm-copy-picker');
  } else {
    p.style.display = 'none';
  }
}

async function _confirmCopySession(sessionId) {
  if (!isAdmin()) return;
  const s = sessions.find(x => x.id === sessionId);
  if (!s) return;
  const dates = dpGetDates('sm-copy-picker').filter(d => d !== s.date);
  if (!dates.length) return;
  const batch = db.batch();
  dates.forEach(d => {
    const ref = db.collection('sessions').doc();
    batch.set(ref, {
      name: s.name, type: s.type, startTime: s.startTime, endTime: s.endTime, date: d,
      notes: s.notes || '', assignedCoachId: s.assignedCoachId || null,
      groupId: s.groupId || null, assignedPlayerName: s.assignedPlayerName || null, big: s.big ?? null,
      cancelled: false, attendance: null, recurring: null,
      createdBy: currentUser.id, createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  });
  await batch.commit();
  logActivity('COPY_SESSION', `${s.name} x${dates.length}`);
  closeModal();
}
