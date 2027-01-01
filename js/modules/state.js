// ─── STATE ────────────────────────────────────────────────
let currentUser    = null;   // { id, username, role }
let viewingUserId  = null;   // admin "view-as" override
let registering    = false;

let sessions       = [];     // real-time from /sessions/
let groups         = {};     // { id: { id, name, players } }
let players        = {};     // { id: { id, name } } — individual private players
let events         = [];     // special occasions: camps, tournaments (own roster + per-day attendance)
let bonuses        = [];     // one-off contract bonuses, own account only
let allCoaches     = [];     // cached for session-assignment dropdown
let settings       = { ratePrivate: 80, rateGroup: 50 };

let sessionsUnsub  = null;
let groupsUnsub    = null;
let playersUnsub   = null;
let eventsUnsub    = null;

let calView = 'day';
let calDate = new Date();

let deferredInstallPrompt = null; // captured 'beforeinstallprompt' event, replayed by the Settings install button
