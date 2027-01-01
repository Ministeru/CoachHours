// ─── CALENDAR ─────────────────────────────────────────────
function getCalendarSessions() {
  if (viewingUserId) return sessions.filter(s => s.assignedCoachId === viewingUserId);
  return sessions;
}

function sessionsForDate(dateStr) {
  return getCalendarSessions().filter(s => s.date === dateStr);
}

function syncViewButtons() {
  ['day','month','plan'].forEach(v => document.getElementById('cvb-'+v)?.classList.toggle('active', v === calView));
}

function setCalView(view) {
  calView = view;
  syncViewButtons();
  renderCalendar();
}

// Moving between months lands on today when it is in that month, otherwise on the 1st
function monthAnchor(offset) {
  const d = new Date(calDate.getFullYear(), calDate.getMonth()+offset, 1);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() ? now : d;
}

function calStep(dir) {
  if (calView === 'day') calDate = new Date(calDate.getFullYear(), calDate.getMonth(), calDate.getDate() + 7 * dir);
  else calDate = monthAnchor(dir);
  renderCalendar();
}
function calPrev() { calStep(-1); }
function calNext() { calStep(1); }

function renderCalendar() {
  // Show/hide "Today" jump chip
  const todayChip = document.getElementById('cal-today-chip');
  if (todayChip) {
    const today = new Date();
    const todayStr = dateISO(today);
    const todayInView = calView === 'day' ? dateISO(calDate) === todayStr
      : calDate.getFullYear() === today.getFullYear() && calDate.getMonth() === today.getMonth();
    todayChip.style.display = todayInView ? 'none' : '';
    todayChip.textContent = t('today');
  }
  document.getElementById('cal-add-btn').style.display = isAdmin() && calView !== 'plan' ? '' : 'none';
  syncViewButtons();
  renderMonthStats();
  // Render view
  if (calView === 'month') renderMonthView();
  else if (calView === 'plan') renderPlanView();
  else renderDayView();
}

function calJumpToday() {
  calDate = new Date();
  renderCalendar();
}


// Home tiles: earnings so far, next session, and the schedule reminder
function renderMonthStats() {
  const el = document.getElementById('cal-stats');
  if (!el) return;
  if (calView === 'plan') { el.innerHTML = ''; return; }
  const m = computeMonth(dateISO(calDate).slice(0, 7));
  const now = new Date();
  const today = dateISO(now);
  const next = [...getCalendarSessions()]
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
    .find(s => !s.cancelled && !isPastSession(s));
  const nextWhen = next ? (next.date === today ? t('today') : t(DAY_KEYS[parseDate(next.date).getDay()]) + ' ' + parseDate(next.date).getDate() + '/' + (parseDate(next.date).getMonth() + 1)) : '';
  el.innerHTML = `${planReminderHtml()}
    ${canMessage() ? `<button class="paste-btn" onclick="openPasteModal()">${t('pasteMessage')}</button>` : ''}
    <div class="bento">
      <button class="tile tile-money" onclick="summaryDate=new Date(calDate.getFullYear(),calDate.getMonth(),1);showScreen('summary')">
        <small>${t('earnedIn')} ${monthName(calDate.getMonth())}</small><strong>${money(m.total)}</strong></button>
      <div class="tile"><strong>${m.count}</strong><small>${t('sessionsWord')}</small></div>
      <div class="tile"><strong>${Math.round(m.hours * 10) / 10}</strong><small>${t('totalHours')}</small></div>
      ${next ? `<button class="tile tile-next" onclick="goToDay('${next.date}')">
        <small>${t('nextUp')}</small>
        <span>${escH((next.groupId && groups[next.groupId]?.name) || next.assignedPlayerName || next.name)}</span>
        <b>${nextWhen}${SEP}<bdi>${next.startTime}</bdi></b></button>` : ''}
    </div>`;
}

function selectDay(dateStr) {
  calDate = parseDate(dateStr);
  renderCalendar();
}

function renderMonthView() {
  const year = calDate.getFullYear(), month = calDate.getMonth();
  const selected = dateISO(calDate);
  document.getElementById('cal-title').textContent = monthName(month) + ' ' + year;

  const today = dateISO(new Date());
  const firstDay = new Date(year, month, 1);
  const lastDay  = new Date(year, month+1, 0);
  // Start week on Sunday (0)
  let startDow = firstDay.getDay(); // 0=Sun

  const days = [];
  // Previous month padding
  for (let i = 0; i < startDow; i++) {
    const d = new Date(year, month, 1-startDow+i);
    days.push({ date: dateISO(d), otherMonth: true });
  }
  // Current month
  for (let d = 1; d <= lastDay.getDate(); d++) {
    days.push({ date: dateISO(new Date(year, month, d)), otherMonth: false });
  }
  // Next month padding (fill to 6 weeks = 42 cells)
  while (days.length % 7 !== 0) {
    const d = new Date(year, month+1, days.length - lastDay.getDate() - startDow + 1);
    days.push({ date: dateISO(d), otherMonth: true });
  }

  const dayHeaders = DAY_KEYS.map(k => `<div class="month-day-header">${t(k)}</div>`).join('');

  const cells = days.map(({ date, otherMonth }) => {
    const dayNum = parseInt(date.split('-')[2]);
    const daysSessions = sessionsForDate(date);
    const isToday = date === today;
    const chips = daysSessions.slice(0,3).map(s => {
      const isCancelled = s.cancelled && (s.cancelled.whole || s.cancelled.from || s.cancelled.general);
      const chipName = isGroupType(s.type)
        ? (s.groupId && groups[s.groupId] ? groups[s.groupId].name : s.name)
        : (s.assignedPlayerName || s.name);
      return `<div class="month-chip${isCancelled?' month-chip-cancelled':''}" style="--c:${typeInfo(s.type).color}">${escH(chipName)}</div>`;
    }).join('');
    const more = daysSessions.length > 3 ? `<div class="month-more">+${daysSessions.length-3}</div>` : '';
    const hasMissingAtt = daysSessions.some(s =>
      isAttendanceType(s) && !(s.cancelled?.whole || s.cancelled?.from || s.cancelled?.general) && !s.attendance && isPastSession(s));
    return `<div class="month-day${otherMonth?' other-month':''}${isToday?' today':''}${date===selected?' selected':''}${hasMissingAtt?' has-missing-att':''}" role="button" tabindex="0" onclick="selectDay('${date}')" onkeydown="if(event.key==='Enter')selectDay('${date}')">
      <div class="month-day-num">${dayNum}</div>
      <div class="month-chips">${chips}${more}</div>
    </div>`;
  }).join('');

  const dayList = [...sessionsForDate(selected)].sort((a,b) => a.startTime.localeCompare(b.startTime));
  document.getElementById('cal-body').innerHTML = `
    <div class="month-grid">
      ${dayHeaders}
      ${cells}
    </div>
    <div class="agenda">
      <div class="agenda-head">${t(DAY_KEYS[calDate.getDay()])} ${calDate.getDate()} ${monthName(calDate.getMonth())}</div>
      ${dayList.map(sessionCardHtml).join('') || `<div class="empty">${t('noSessions')}</div>`}
    </div>
  `;
}

function goToDay(dateStr) {
  calDate = parseDate(dateStr);
  setCalView('day');
}

// Day view: the week across the top, the chosen day as a timeline
function renderDayView() {
  const dateStr = dateISO(calDate);
  const today = dateISO(new Date());
  document.getElementById('cal-title').textContent = calDate.getDate() + ' ' + monthName(calDate.getMonth()) + ' ' + calDate.getFullYear();

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(calDate.getFullYear(), calDate.getMonth(), calDate.getDate() - calDate.getDay() + i);
    const iso = dateISO(d);
    const list = sessionsForDate(iso);
    const missing = list.some(s => isAttendanceType(s) && !s.cancelled && !s.attendance && isPastSession(s));
    return `<button class="day-pill${iso === dateStr ? ' on' : ''}${iso === today ? ' today' : ''}${missing ? ' missing' : ''}" onclick="selectDay('${iso}')">
      <small>${t(DAY_KEYS[i])}</small><strong>${d.getDate()}</strong>
      <span class="pill-dots">${list.slice(0, 4).map(s => `<i style="background:${typeInfo(s.type).color}"></i>`).join('')}</span></button>`;
  }).join('');

  const daySessions = [...sessionsForDate(dateStr)].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const timeline = daySessions.map(s => `<div class="line">
      <div class="line-time" dir="ltr">${s.startTime}<small>${s.endTime}</small></div>
      <div class="line-card">${sessionCardHtml(s)}</div>
    </div>`).join('');

  const tools = isAdmin() && daySessions.length ? `<div class="day-tools">
      <button class="mini-btn" onclick="openShiftDayModal('${dateStr}')">⏱ ${t('shiftDay')}</button>
      <button class="mini-btn" onclick="openMoveDayModal('${dateStr}')">📅 ${t('moveDay')}</button>
    </div>` : '';

  document.getElementById('cal-body').innerHTML = `
    <div class="week-strip">${week}</div>
    <div class="timeline">${timeline || `<div class="card"><div class="empty">${t('noSessions')}</div></div>`}</div>
    ${tools}`;
}

function toggleBig(id) {
  const s = sessions.find(x => x.id === id);
  if (!s || !requireAuth()) return;
  db.collection('sessions').doc(id).update({ big: !isBigGroup(s) });
  logActivity('GROUP_SIZE', s.date);
}

function sessionCardHtml(s) {
  const isCancelled = s.cancelled && (s.cancelled.whole || s.cancelled.from || s.cancelled.general);
  const color = typeInfo(s.type).color;
  const cancelClass = isCancelled ? ' cancelled' : '';
  const coachName = allCoaches.find(c => c.id === s.assignedCoachId)?.username || '';
  const groupName = s.groupId && groups[s.groupId] ? groups[s.groupId].name : '';
  const playerName = s.assignedPlayerName || '';

  const typeBadge = `<span class="type-badge">${t(s.type)}</span>`;
  const bits = [];
  if (coachName && s.assignedCoachId !== currentUser?.id) bits.push(escH(coachName));
  if (s.notes) bits.push(escH(s.notes));
  const infoRows = `<div class="session-card-meta"><bdi>${s.startTime} - ${s.endTime}</bdi>${bits.length ? SEP + bits.join(SEP) : ''}</div>`;

  let cancelBadge = '';
  if (isCancelled) {
    let reason, icon;
    if (s.cancelled.general) { reason = t('cancelGeneral'); icon = '🚫'; }
    else if (s.cancelled.whole) { reason = t('rainWhole'); icon = '🌧'; }
    else { reason = `${t('rainFrom')} ${s.cancelled.from}`; icon = '🌧'; }
    cancelBadge = sessionStatus(s) === 'rainPaid'
      ? `<div class="session-card-cancelled-badge paid">🌧 ${t('rainPaid')}</div>`
      : `<div class="session-card-cancelled-badge">${icon} ${reason}</div>`;
  }

  const quickRain = isAdmin() && s.date <= dateISO(new Date()) && !s.cancelled?.general
    ? `<button class="mini-btn" onclick="event.stopPropagation();quickRain('${escQ(s.id)}')">${isCancelled ? t('undoRain') : '🌧 ' + t('rainBtn')}</button>` : '';
  const mine = !s.assignedCoachId || s.assignedCoachId === currentUser?.id || !!viewingUserId;

  let attBtn = '';
  if (isAttendanceType(s) && !isCancelled && (isAttendanceOpen(s) || isAdmin())) {
    const present = s.attendance?.present?.length ?? '?';
    const total = s.groupId && groups[s.groupId] ? groups[s.groupId].players.length : '?';
    attBtn = `<div class="session-card-att-btn" onclick="event.stopPropagation();openAttendanceModal('${s.id}')">✅ ${t('attendance')} ${present}/${total}</div>`;
  } else if (isAttendanceType(s) && !isCancelled && s.attendance) {
    const present = s.attendance.present?.length ?? 0;
    const total = s.groupId && groups[s.groupId] ? groups[s.groupId].players.length : '?';
    attBtn = `<div style="font-size:11px;color:var(--text3);margin-top:4px">✅ ${present}/${total}</div>`;
  } else if (isAttendanceType(s) && !isCancelled && isPastSession(s)) {
    attBtn = `<div style="font-size:11px;color:var(--orange);margin-top:4px;display:flex;align-items:center;gap:5px"><span style="width:5px;height:5px;border-radius:50%;background:var(--orange);display:inline-block;flex-shrink:0"></span>${lang==='he'?'נוכחות לא סומנה':'Attendance not recorded'}</div>`;
  }

  const clickHandler = isAdmin() ? `onclick="openSessionModal('${s.date}','${s.startTime}','${escQ(s.id)}')"` : '';
  const slotTaken = sessions.some(x => x.date === s.date && x.id !== s.id && x.startTime === s.endTime);
  const nextBtn = (isAdmin() && !slotTaken) ? `<button class="mini-btn" onclick="event.stopPropagation();openSessionModal('${escQ(s.date)}','${escQ(s.endTime)}',null)">${t('nextSessionFrom')} ${s.endTime}</button>` : '';

  const cardTitle = isGroupType(s.type)
    ? (groupName || s.name)
    : (playerName || s.name);

  return `<div class="session-card${cancelClass}" ${clickHandler} style="--c:${color}">
    <div class="session-card-top">
      <div class="session-card-name">${escH(cardTitle)}</div>
      ${mine ? `<div class="session-card-pay">${money(sessionPay(s))}</div>` : ''}
    </div>
    ${typeBadge}
    ${infoRows}
    ${cancelBadge}
    ${attBtn}
    ${s.type === 'group' && isContractDate(s.date) ? `<button class="size-btn${isBigGroup(s) ? ' on' : ''}" aria-pressed="${isBigGroup(s)}" onclick="event.stopPropagation();toggleBig('${escQ(s.id)}')">${isBigGroup(s) ? t('sizeBig') : t('sizeSmall')}</button>` : ''}
      <div class="session-card-actions">${quickRain}${nextBtn}</div>
  </div>`;
}

async function quickRain(sessionId) {
  const s = sessions.find(x => x.id === sessionId);
  if (!s || !isAdmin()) return;
  const patch = { cancelled: s.cancelled ? false : { whole: true, from: null, reason: 'rain' } };
  // Freeze the head count so a rain-paid session keeps its rate
  if (s.type === 'group' && s.big == null && isContractDate(s.date)) patch.big = defaultBig(s);
  await updateSession(sessionId, patch);
  logActivity(s.cancelled ? 'UNDO_CANCEL' : 'RAIN_CANCEL', s.name);
}
// ─── ATTENDANCE ────────────────────────────────────────────
function isPastSession(s) {
  const now = new Date();
  const [endH, endM] = s.endTime.split(':').map(Number);
  const end = parseDate(s.date);
  end.setHours(endH, endM, 0, 0);
  return now > end;
}

function isAttendanceOpen(session) {
  const now = new Date();
  const [endH, endM] = session.endTime.split(':').map(Number);
  const sessionEnd = parseDate(session.date);
  sessionEnd.setHours(endH, endM, 0, 0);
  const nextDay10 = parseDate(session.date);
  nextDay10.setDate(nextDay10.getDate() + 1);
  nextDay10.setHours(10, 0, 0, 0);
  if (now < sessionEnd || now > nextDay10) return false;
  // Close window early if a newer session for the same group is scheduled on or after today.
  // Prevents the previous session's button staying open and getting mistaken for the current day.
  // Camps are exempt: consecutive-day camps legitimately have a next-day session for the same roster.
  if (session.groupId && session.type !== 'camp') {
    const todayStr = dateISO(now);
    const blocked = sessions.some(s =>
      s.id !== session.id &&
      s.groupId === session.groupId &&
      s.date > session.date &&
      s.date >= todayStr
    );
    if (blocked) return false;
  }
  return true;
}

function openAttendanceModal(sessionId) {
  const s = sessions.find(x => x.id === sessionId);
  if (!s) return;
  const g = s.groupId ? groups[s.groupId] : null;

  if (!g) {
    createModal(`<div class="sheet-title">${t('attendance')}</div>
      <p style="font-size:13px;color:var(--text2);margin-bottom:16px">${t('matchingGroupNotFound')}</p>
      <button class="btn btn-secondary" onclick="closeModal()">${t('cancel')}</button>`);
    return;
  }

  if (!isAttendanceOpen(s) && !isAdmin()) {
    createModal(`<div class="sheet-title">${t('attendance')}</div>
      <p style="font-size:13px;color:var(--text2);margin-bottom:16px">${t('attendanceWindow')}</p>
      <button class="btn btn-secondary" onclick="closeModal()">${t('cancel')}</button>`);
    return;
  }

  const current = s.attendance?.present || [];
  const savedAt = s.attendance?.savedAt || null;
  const rows = g.players.map(name => attRowHtml(name, current.includes(name))).join('');
  const noPlayers = !g.players.length ? `<p id="att-empty" style="color:var(--text2);font-size:13px;padding:12px 0">${t('noPlayers')}</p>` : '';

  // Camps grow their roster as the camp runs — admin can add a walk-in kid on the spot.
  const addRow = (isAdmin() && s.type === 'camp') ? `
    <div class="add-row" style="margin-top:10px">
      <input type="text" id="att-add-input" placeholder="${t('playerPlaceholder')}"
        onkeydown="if(event.key==='Enter'){event.preventDefault();addAttendancePlayer('${escQ(sessionId)}')}">
      <button onclick="addAttendancePlayer('${escQ(sessionId)}')">${t('addPlayer')}</button>
    </div>` : '';

  createModal(`
    <div class="sheet-title">${escH(g.name)}</div>
    <div style="font-size:12px;color:var(--text2);margin-bottom:14px">${s.date}${SEP}${s.startTime}${savedAt?SEP+savedAt:''}</div>
    <div id="att-rows">${rows}</div>${noPlayers}
    ${addRow}
    <button class="btn btn-primary" style="margin-top:14px" onclick="saveAttendance('${escQ(sessionId)}')">
      ${t('saveAttendance')}
    </button>
    <button class="btn btn-secondary" onclick="closeModal()">${t('cancel')}</button>
  `);
}

function attRowHtml(name, checked) {
  return `<label style="display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:0.5px solid var(--border);cursor:pointer">
    <input type="checkbox" id="att-${escId(name)}" data-name="${escH(name)}" ${checked?'checked':''}
      style="width:18px;height:18px;accent-color:var(--blue)">
    <span style="font-size:15px">${escH(name)}</span>
  </label>`;
}

// Add a walk-in player to a camp's roster mid-session and mark them present.
async function addAttendancePlayer(sessionId) {
  if (!isAdmin()) return;
  const s = sessions.find(x => x.id === sessionId);
  const g = s?.groupId ? groups[s.groupId] : null;
  if (!s || !g) return;
  const input = document.getElementById('att-add-input');
  const name = input?.value.trim();
  if (!name) return;
  if (g.players.includes(name)) {
    const existing = document.getElementById('att-'+escId(name));
    if (existing) existing.checked = true;
    if (input) { input.value = ''; input.focus(); }
    return;
  }
  await saveGroup(s.groupId, { ...g, players: [...g.players, name] });
  document.getElementById('att-empty')?.remove();
  document.getElementById('att-rows')?.insertAdjacentHTML('beforeend', attRowHtml(name, true));
  if (input) { input.value = ''; input.focus(); }
}

async function saveAttendance(sessionId) {
  const s = sessions.find(x => x.id === sessionId);
  if (!s) return;
  // Read straight from the checkboxes so walk-in players added mid-session are included.
  const present = Array.from(document.querySelectorAll('#att-rows input[type="checkbox"]:checked'))
    .map(cb => cb.dataset.name)
    .filter(Boolean);
  const now = new Date();
  const savedAt = String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  const patch = { attendance: { present, savedAt } };
  if (s.type === 'group' && s.big == null && isContractDate(s.date)) patch.big = defaultBig(s);
  await updateSession(sessionId, patch);
  closeModal();
  logActivity('SAVE_ATTENDANCE', sessionId);
}

// ─── SHIFT DAY ────────────────────────────────────────────
function openShiftDayModal(dateStr) {
  if (!isAdmin()) return;
  const presets = [-30, -15, -10, -5, 5, 10, 15, 30];
  const chips = presets.map(n =>
    `<button class="chip" id="shift-chip-${n < 0 ? 'n'+Math.abs(n) : 'p'+n}" onclick="selectShiftChip(${n})">${n > 0 ? '+' : ''}${n}${t('min')}</button>`
  ).join('');
  createModal(`
    <div class="sheet-title">${lang==='he'?'הזז את כל היום':'Shift entire day'}</div>
    <div class="chip-group" style="margin-bottom:14px">${chips}</div>
    <input type="number" id="shift-custom-input" placeholder="${lang==='he'?'דקות מותאמות אישית':'custom minutes'}"
      oninput="[${presets.join(',')}].forEach(n=>{const id='shift-chip-'+(n<0?'n'+Math.abs(n):'p'+n);document.getElementById(id)?.classList.remove('active');})"
      style="width:100%;background:var(--bg3);border:0.5px solid var(--border);border-radius:var(--radius-sm);padding:9px 12px;font-size:14px;color:var(--text);font-family:inherit;box-sizing:border-box;margin-bottom:10px">
    <button class="btn btn-primary" onclick="applyDayShift('${dateStr}',parseInt(document.getElementById('shift-custom-input').value))">
      ${lang==='he'?'אישור':'Confirm'}
    </button>
    <button class="btn btn-secondary" onclick="closeModal()">${t('cancel')}</button>
  `);
}

function selectShiftChip(n) {
  const presets = [-30, -15, -10, -5, 5, 10, 15, 30];
  presets.forEach(p => {
    const id = 'shift-chip-' + (p < 0 ? 'n'+Math.abs(p) : 'p'+p);
    document.getElementById(id)?.classList.toggle('active', p === n);
  });
  const input = document.getElementById('shift-custom-input');
  if (input) input.value = n;
}

async function applyDayShift(dateStr, offsetMins) {
  if (!offsetMins || isNaN(offsetMins)) return;
  const daySessions = sessionsForDate(dateStr);
  if (!daySessions.length) { closeModal(); return; }
  const batch = db.batch();
  daySessions.forEach(s => {
    batch.update(db.collection('sessions').doc(s.id), {
      startTime: addMins(s.startTime, offsetMins),
      endTime:   addMins(s.endTime,   offsetMins)
    });
  });
  await batch.commit();
  logActivity('SHIFT_DAY', `${dateStr} ${offsetMins > 0 ? '+' : ''}${offsetMins}min`);
  closeModal();
}

// ─── MOVE DAY ─────────────────────────────────────────────
function openMoveDayModal(dateStr) {
  if (!isAdmin()) return;
  createModal(`
    <div class="sheet-title">${lang==='he'?'העבר יום לתאריך אחר':'Move day to another date'}</div>
    <div class="form-group">
      <label class="form-label">${t('date')}</label>
      <div class="day-strip" id="move-day-target-pick-strip"></div><div id="move-day-target-pick" hidden></div>
      <button type="button" class="link-btn" onclick="toggleMonthPicker('move-day-target-pick')">${t('fullCalendar')}</button>
    </div>
    <div id="move-day-warning" style="display:none;color:var(--orange);font-size:13px;margin-bottom:10px">
      ${lang==='he'?'לתאריך הנבחר כבר יש אימונים.':'Target date already has sessions.'}
    </div>
    <button class="btn btn-primary" style="margin-top:4px" onclick="confirmMoveDayTo('${dateStr}')">
      ${lang==='he'?'העבר':'Move'}
    </button>
    <button id="move-day-force-btn" class="btn" style="display:none;background:var(--orange);color:#fff;margin-top:4px"
      onclick="_executeMoveDay('${dateStr}',dpGetDates('move-day-target-pick')[0])">
      ${lang==='he'?'העבר בכל זאת':'Proceed anyway'}
    </button>
    <button class="btn btn-secondary" onclick="closeModal()">${t('cancel')}</button>
  `);
  pickDay('move-day-target-pick', dateStr);
}

function confirmMoveDayTo(sourceDateStr) {
  const targetDateStr = dpGetDates('move-day-target-pick')[0];
  if (!targetDateStr || targetDateStr === sourceDateStr) return;
  const targetSessions = sessionsForDate(targetDateStr);
  if (targetSessions.length > 0) {
    document.getElementById('move-day-warning').style.display = '';
    document.getElementById('move-day-force-btn').style.display = '';
    return;
  }
  _executeMoveDay(sourceDateStr, targetDateStr);
}

async function _executeMoveDay(sourceDateStr, targetDateStr) {
  if (!targetDateStr || targetDateStr === sourceDateStr) return;
  const daySessions = sessionsForDate(sourceDateStr);
  if (!daySessions.length) { closeModal(); return; }
  const batch = db.batch();
  daySessions.forEach(s =>
    batch.update(db.collection('sessions').doc(s.id), { date: targetDateStr })
  );
  calDate = parseDate(targetDateStr);
  await batch.commit();
  logActivity('MOVE_DAY', `${sourceDateStr} → ${targetDateStr}`);
  closeModal();
  renderCalendar();
}

// ─── SUMMARY NAVIGATION ───────────────────────────────────
function goToCalendarDay(dateStr) {
  calDate = parseDate(dateStr);
  calView = 'day';
  showScreen('calendar');
}

function openSummarySession(sessionId) {
  const s = sessions.find(x => x.id === sessionId);
  if (!s) return;
  goToCalendarDay(s.date);
  setTimeout(() => openSessionModal(s.date, s.startTime, s.id), 50);
}
