// ─── PAY RULES ────────────────────────────────────────────
// One place that turns sessions, events and bonuses into money. The summary screen,
// the PDF and the calendar all read from here so their numbers always agree.

const CONTRACT_START = '2027-01-01';

// Values from the 2027 work agreement. Editable in Settings (stored in settings.contract).
const CONTRACT_DEFAULTS = {
  groupSmall: 60,   // 45 min, up to 4 players
  groupBig: 75,     // 45 min, 5 or more players
  private: 90,      // 45 min
  double: 100,      // 45 min
  enrich: 70,       // 45 min
  enrich2: 80,      // 45 min
  multi: 120,       // 45 min unit
  camp: 70,         // 60 min
  tournament: 70,   // 60 min
  marketing: 70,    // 60 min
  travel: 15,       // per work day
};

// unit = minutes a rate buys
const SESSION_TYPES = [
  { id: 'group',      unit: 45, color: '#2b7fd8' },
  { id: 'private',    unit: 45, color: '#1f9d55' },
  { id: 'double',     unit: 45, color: '#7c53d6' },
  { id: 'enrich',     unit: 45, color: '#0f8f84' },
  { id: 'enrich2',    unit: 45, color: '#c9377f' },
  { id: 'multi',      unit: 45, color: '#a87908' },
  { id: 'camp',       unit: 60, color: '#d0600f' },
  { id: 'tournament', unit: 60, color: '#cf3b3b' },
  { id: 'marketing',  unit: 60, color: '#64748b' },
];

const BONUS_KINDS = {
  signup:   { each: 70 },
  internal: { each: 30, freeFirst: 9 }, // paid from the 10th child at an internal tournament
  regional: { each: 1000 },
  national: { each: 2000 },
};

const typeInfo = id => SESSION_TYPES.find(x => x.id === id) || SESSION_TYPES[0];
const isPlayerType = id => ['private', 'double', 'enrich', 'enrich2'].includes(id);
const isGroupType = id => ['group', 'camp', 'multi'].includes(id);

// The contract belongs to the signed-in coach's own account. It is on by default for the
// admin account and can be switched in Settings.
function contractEnabled() {
  if (viewingUserId) return false;
  return settings.contractOn ?? (currentUser?.role === 'admin');
}
function isContractDate(date) { return contractEnabled() && date >= CONTRACT_START; }
function contractRate(key) {
  const v = settings.contract?.[key];
  return typeof v === 'number' && !isNaN(v) ? v : CONTRACT_DEFAULTS[key];
}

// More than 4 players pays the bigger group rate. The button on a session wins;
// otherwise the group's roster decides.
// A group known only by name remembers the last answer given for that name.
function defaultBig(s) {
  if (s.groupId) return (groups[s.groupId]?.players.length || 0) > 4;
  const last = sessions.filter(x => !x.groupId && x.type === 'group' && x.name === s.name && x.big != null && x.date <= s.date)
    .sort((a, b) => a.date.localeCompare(b.date)).pop();
  return !!last?.big;
}
function isBigGroup(s) { return s.big ?? defaultBig(s); }
function scheduledMinutes(s) { return Math.max(0, timeToMins(s.endTime) - timeToMins(s.startTime)); }

// ok | partial | rainPaid | rain | cancelled
function sessionStatus(s) {
  const c = s.cancelled;
  if (!c) return 'ok';
  if (c.general) return 'cancelled';
  if (c.whole || c.from) {
    // Contract: rain days on fixed weekly group sessions are paid in full (travel excluded)
    if (s.type === 'group' && isContractDate(s.date)) return 'rainPaid';
    return c.whole ? 'rain' : 'partial';
  }
  return 'ok';
}

function paidMinutes(s) {
  const st = sessionStatus(s);
  if (st === 'rain' || st === 'cancelled') return 0;
  if (st === 'partial') return Math.max(0, timeToMins(s.cancelled.from) - timeToMins(s.startTime));
  return scheduledMinutes(s);
}

function payFor(type, minutes, date, big) {
  if (isContractDate(date)) {
    const key = type === 'group' ? (big ? 'groupBig' : 'groupSmall') : type;
    return (minutes / typeInfo(type).unit) * contractRate(key);
  }
  // Before the contract: the rates the app always used
  if (type === 'private') return (minutes / 45) * (settings.ratePrivate || 0);
  if (type === 'double') return (minutes / 45) * (settings.rateDouble || 0);
  if (type === 'camp') return (minutes / 60) * (settings.rateCamp || 0);
  if (type === 'group' || !type) return (minutes / 60) * (settings.rateGroup || 0);
  return (minutes / typeInfo(type).unit) * contractRate(type);
}

function sessionPay(s) { return payFor(s.type, paidMinutes(s), s.date, isBigGroup(s)); }

function bonusAmount(b) {
  const k = BONUS_KINDS[b.kind];
  if (!k) return 0;
  return Math.max(0, (b.qty || 0) - (k.freeFirst || 0)) * k.each;
}

// Sessions that count toward the signed-in (or viewed) coach's pay
function paySessions(prefix) {
  return getCalendarSessions().filter(s => s.date.startsWith(prefix) &&
    (!isContractDate(s.date) || !s.assignedCoachId || s.assignedCoachId === currentUser?.id));
}

function computeMonth(prefix) {
  const items = paySessions(prefix).map(s => {
    const status = sessionStatus(s);
    return {
      date: s.date, name: s.name, type: s.type || 'private', start: s.startTime,
      end: status === 'partial' ? s.cancelled.from : s.endTime,
      status, hours: paidMinutes(s) / 60, amount: sessionPay(s), sessionId: s.id,
    };
  });

  const uid = viewingUserId || currentUser?.id;
  events.forEach(ev => {
    if (!isAdmin() && !(ev.coaches || []).some(c => c.coachId === uid)) return;
    if (!ev.startTime || !ev.endTime) return;
    const mins = timeToMins(ev.endTime) - timeToMins(ev.startTime);
    if (mins <= 0) return;
    const type = ev.type === 'tournament' ? 'tournament' : 'camp';
    eventDates(ev).filter(d => d.startsWith(prefix)).forEach(d => items.push({
      date: d, name: ev.name, type, start: ev.startTime, end: ev.endTime, status: 'ok',
      hours: mins / 60, amount: payFor(isContractDate(d) ? type : 'camp', mins, d), isEvent: true,
    }));
  });
  items.sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));

  const byType = {};
  const counts = { partial: 0, rain: 0, rainPaid: 0, cancelled: 0 };
  const workDays = new Set();
  let hours = 0, sessionsTotal = 0, count = 0;
  items.forEach(i => {
    if (i.status !== 'ok') counts[i.status]++;
    if (i.status === 'rain' || i.status === 'cancelled') return;
    // Rain-paid days earn the session but no travel
    if (i.status !== 'rainPaid') workDays.add(i.date);
    const row = byType[i.type] || (byType[i.type] = { count: 0, hours: 0, amount: 0 });
    row.count++; row.hours += i.hours; row.amount += i.amount;
    count++; hours += i.hours; sessionsTotal += i.amount;
  });

  let travel = 0;
  workDays.forEach(d => { travel += isContractDate(d) ? contractRate('travel') : (settings.transportBonus || 0); });

  const monthBonuses = viewingUserId ? [] : bonuses.filter(b => b.date.startsWith(prefix));
  const bonusTotal = monthBonuses.reduce((sum, b) => sum + bonusAmount(b), 0);

  return {
    items, byType, counts, hours, count, workDays: workDays.size, travel,
    bonuses: monthBonuses, bonusTotal, total: sessionsTotal + travel + bonusTotal,
  };
}

const money = n => '₪' + Math.round(n).toLocaleString('en-US');
