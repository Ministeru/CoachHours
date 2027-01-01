// ─── DAY + TIME PICKERS ───────────────────────────────────
// Everything is one tap: a scrolling row of days, then hour, minutes and length.

document.documentElement.dataset.theme = localStorage.getItem('ch_theme') || 'light';
function setTheme(theme) {
  localStorage.setItem('ch_theme', theme);
  document.documentElement.dataset.theme = theme;
  renderSettings();
}

const _tp = {}; // id → { start, mins }

function timeFieldHtml(id, start, mins) {
  _tp[id] = { start, mins };
  return `<div class="tp" id="tp-${id}">${tpInner(id)}</div>
    <input type="hidden" id="${id}-start" value="${start}">
    <input type="hidden" id="${id}-end" value="${addMins(start, mins)}">`;
}

// The start times this coach actually uses, most frequent first
function usualTimes() {
  const n = {};
  sessions.forEach(s => { n[s.startTime] = (n[s.startTime] || 0) + 1; });
  return Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 5).sort();
}

function tpInner(id) {
  const { start, mins } = _tp[id];
  const [h, m] = start.split(':');
  const pad = v => String(v).padStart(2, '0');
  const chip = (on, label, patch) => `<button type="button" class="tp-chip${on ? ' on' : ''}" onclick="tpSet('${id}',${patch})">${label}</button>`;
  const hours = [...new Set([...Array.from({ length: 19 }, (_, i) => pad(i + 5)), h])].sort();
  const minutes = [...new Set(['00', '15', '30', '45', m])].sort();
  const longest = id.startsWith('ev') ? 720 : Math.max(180, mins);
  const usual = usualTimes();
  return `
    <div class="tp-read" dir="ltr">
      <button type="button" class="tp-step" onclick="tpNudge('${id}',-5)" aria-label="-5">−</button>
      <strong id="tp-read-${id}">${start}<span>–</span>${addMins(start, mins)}</strong>
      <button type="button" class="tp-step" onclick="tpNudge('${id}',5)" aria-label="+5">+</button>
    </div>
    ${usual.length ? `<div class="tp-label">${t('usualTimes')}</div><div class="tp-row" dir="ltr">${usual.map(u => chip(u === start, u, `{start:'${u}'}`)).join('')}</div>` : ''}
    <div class="tp-label">${t('hourLabel')}</div>
    <div class="tp-grid" dir="ltr">${hours.map(x => chip(x === h, x, `{start:'${x}:${m}'}`)).join('')}</div>
    <div class="tp-label">${t('minutesLabel')}</div>
    <div class="tp-row" dir="ltr">${minutes.map(x => chip(x === m, ':' + x, `{start:'${h}:${x}'}`)).join('')}</div>
    <div class="tp-label tp-label-row">${t('duration')}<output class="tp-len" id="tp-len-${id}">${mins} ${t('min')}</output></div>
    <input type="range" class="tp-range" dir="ltr" min="15" max="${longest}" step="5" value="${mins}" aria-label="${t('duration')}" oninput="tpLength('${id}', this.value)">`;
}

// Updates in place: redrawing would drop the slider mid-drag
function tpLength(id, value) {
  const { start } = _tp[id];
  const mins = _tp[id].mins = Number(value);
  document.getElementById('tp-len-' + id).textContent = mins + ' ' + t('min');
  document.getElementById('tp-read-' + id).innerHTML = `${start}<span>&ndash;</span>${addMins(start, mins)}`;
  document.getElementById(id + '-end').value = addMins(start, mins);
}
function tpSet(id, patch) {
  if (!_tp[id]) return;
  Object.assign(_tp[id], patch);
  const box = document.getElementById('tp-' + id);
  if (!box) return;
  box.innerHTML = tpInner(id);
  document.getElementById(id + '-start').value = _tp[id].start;
  document.getElementById(id + '-end').value = addMins(_tp[id].start, _tp[id].mins);
}

function tpNudge(id, by) {
  const next = Math.min(23 * 60 + 55, Math.max(5 * 60, timeToMins(_tp[id].start) + by));
  tpSet(id, { start: addMins('00:00', next) });
}

// ── Day strip (keeps its choice in the day-picker state, so dpGetDates() still works) ──
function dayStripHtml(id) {
  const chosen = dpGetDates(id)[0];
  const base = parseDate(chosen);
  const today = dateISO(new Date());
  return Array.from({ length: 35 }, (_, i) => {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - 7 + i);
    const iso = dateISO(d);
    return `<button type="button" class="day-pill${iso === chosen ? ' on' : ''}${iso === today ? ' today' : ''}" onclick="pickDay('${id}','${iso}')">
      <small>${t(DAY_KEYS[d.getDay()])}</small><strong>${d.getDate()}</strong><small>${d.getMonth() + 1}</small></button>`;
  }).join('');
}

function showChosenDay(id) {
  const strip = document.getElementById(id + '-strip');
  if (!strip) return;
  // Arrow buttons, because a mouse can't swipe sideways
  if (!strip.parentElement.classList.contains('strip-wrap')) {
    const wrap = document.createElement('div');
    wrap.className = 'strip-wrap';
    wrap.dir = 'ltr';
    strip.before(wrap);
    strip.dir = document.documentElement.dir || 'rtl';
    wrap.append(strip);
    [[-1, '&lsaquo;', 'afterbegin'], [1, '&rsaquo;', 'beforeend']].forEach(([way, mark, where]) => {
      wrap.insertAdjacentHTML(where, `<button type="button" class="strip-nav">${mark}</button>`);
      wrap[way < 0 ? 'firstElementChild' : 'lastElementChild'].onclick = () => strip.scrollBy({ left: way * 230, behavior: 'smooth' });
    });
    strip.addEventListener('wheel', e => {
      e.preventDefault();
      strip.scrollLeft += (strip.dir === 'rtl' ? -1 : 1) * (e.deltaY || e.deltaX);
    }, { passive: false });
  }
  strip.innerHTML = dayStripHtml(id);
  strip.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
}

function pickDay(id, iso) {
  dpInit(id, [iso], { single: true, onPick: () => showChosenDay(id) });
  if (!document.getElementById(id).hidden) dpRender(id);
  showChosenDay(id);
}

function toggleMonthPicker(id) {
  const c = document.getElementById(id);
  c.hidden = !c.hidden;
  if (!c.hidden) dpRender(id);
}
