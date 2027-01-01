# CoachHours — Developer Guide

## Always Do First

- **Invoke the `frontend-design` skill** before writing any frontend code, every session, no exceptions.

---

## Git / Workflow Rules

- **Do not push to GitHub after every change.** Only push when the user explicitly asks to push. The user decides when changes are ready to go live.

---

## Architecture

- **PWA**: Code split across `index.html` (markup), `css/main.css` (styles), `js/modules/*.js` + `js/main.js` (logic). No build step, no backend server, no ES module imports — scripts are loaded globally in dependency order.
- **Storage**: Firebase Firestore (database) + Firebase Auth. Data is shared across all origins — GitHub Pages and Live Server both read/write the same cloud data.
- **Multi-user**: Coaches register via the login screen (email + password). Admin can view/manage other coaches from Settings.
- **Offline**: Service worker (`sw.js`) caches the app shell. Firestore offline persistence (`db.enablePersistence()`) caches data for offline reads.
- **Deployment**: GitHub Pages (public repo). No server-side code.

---

## Firebase Setup

- **Project**: `coachhours-49524` — Firebase Console at https://console.firebase.google.com
- **Auth**: Email/Password sign-in enabled
- **Firestore**: Production mode, security rules enforce per-user data isolation
- **Authorized domains**: `ministeru.github.io` + `localhost` (added in Auth → Settings)
- **firebaseConfig** is embedded directly in `index.html` (safe — it is a public API key, security is enforced by Firestore rules and authorized domains)

---

## Firestore Data Structure

**Per-user subcollections** (`{ data: value }`-wrapped, isolated per coach):
```
/users/{uid}                        — profile: { username, email, role, createdAt, removed? }
/users/{uid}/data/ch_history        — { data: [...] }
/users/{uid}/data/ch_deleted        — { data: [...] }
/users/{uid}/data/ch_settings       — { data: {...} }   ← rates (admin-edited)
/users/{uid}/data/ch_received       — { data: {...} }
/users/{uid}/data/ch_groups         — { data: {...} }
```

**Shared top-level collections** (admin-writable, all-coach-readable):
```
/sessions/{id}   — { name, type, date, startTime, endTime, groupId?, assignedPlayerName?,
                     assignedCoachId?, notes?, cancelled, attendance?, recurring? }
                   type ∈ private | group | double | camp
/groups/{id}     — { id, name, players: [name, ...] }
/players/{id}    — { id, name, createdAt }   ← individual private players
/events/{id}     — { id, name, type: camp|tournament,
                     dates: ['YYYY-MM-DD', ...],        ← custom day selection (daypicker.js)
                     startDate, endDate,                ← derived min/max of dates (range fallback for old events)
                     roster: [name, ...],
                     attendance: { 'YYYY-MM-DD': { <groupId>: { present: [name], savedAt } } },
                     coaches: [{ id, name, coachId|null }],   ← camp: generic slot until assigned a real coach
                     coachIds: [uid, ...],              ← flat list of assigned coach uids — Firestore rules gate writes on this
                     groups:  [{ id, name, players: [name], coachSlotId|null }],  ← camp: roster split per coach
                     createdBy, createdAt }   ← camps/tournaments (Events tab)
/meta/firstUser  — { uid }   ← marks the first registrant as admin
```

All `/users/.../data/*` documents use a `{ data: value }` wrapper to keep the shape consistent.

Session attendance is stored directly on each session object (not in a separate Firestore document):
```javascript
session.attendance = { present: ['Name1', 'Name2'], savedAt: 'HH:MM' }
```
Event attendance is keyed by **date → group** on the event object: `event.attendance['YYYY-MM-DD'][groupId] = { present, savedAt }`. Events with no camp groups use the pseudo-group id `'all'` (the whole roster). The old flat shape (`{ present, savedAt }` directly under the date) is migrated to `{ all: {...} }` on next save — see `dayAtt()` / `accessibleGroups()` in `events.js`. Each coach marks only their assigned group; admins mark any. Group **and camp** *sessions* (calendar) also track attendance against a roster — see `isAttendanceType()`.

---

## Security Architecture

### Firestore Security Rules

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isAdmin() {
      return request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    match /users/{uid} {
      allow read: if request.auth.uid == uid || isAdmin();
      allow create: if request.auth.uid == uid;
      allow update: if request.auth.uid == uid || isAdmin();
      allow delete: if isAdmin();
    }

    match /users/{uid}/data/{doc} {
      allow read, write: if request.auth.uid == uid;
      allow read: if isAdmin();
    }

    match /sessions/{sessionId} {
      allow read: if request.auth != null &&
        (isAdmin() || resource.data.assignedCoachId == request.auth.uid);
      allow create, delete: if isAdmin();
      allow update: if isAdmin() ||
        (request.auth != null && resource.data.assignedCoachId == request.auth.uid);
    }

    match /groups/{groupId} {
      allow read: if request.auth != null;
      allow write: if isAdmin();
    }

    match /players/{playerId} {
      allow read: if request.auth != null;
      allow write: if isAdmin();
    }

    match /events/{eventId} {
      allow read: if request.auth != null;
      allow create, delete: if isAdmin();
      allow update: if isAdmin() ||
        (request.auth != null && request.auth.uid in resource.data.coachIds);
    }

    match /meta/{doc} {
      allow read, write: if request.auth != null;
    }

  }
}
```

**Note**: Admins can READ another coach's data subcollection but not write it. Admin "View" mode is read-only for saves; in-memory edits still work but will not persist to the viewed coach's Firestore.

**Rules live in the Firebase Console** (not in the repo) — there is no `firestore.rules` file. When you add a new top-level collection in code, you MUST add a matching rule in Console → Firestore → Rules, or all reads/writes silently fail with permission-denied. `groups`, `players`, and `events` all follow the same pattern: read for any signed-in user, write admin-only.

> **Future (multi-coach Events):** when coaches get to mark attendance on events assigned to them, loosen the `events` write rule to mirror `sessions` (allow a coach to `update` an event they're assigned to), instead of admin-only write.

### What's Implemented

| Mechanism | Where in code |
|---|---|
| Firebase Auth (email + password) | `submitAuth()` |
| Per-user Firestore data isolation | Firestore rules + `activeUid()` |
| Authorization guard | `requireAuth()` — called at top of sensitive functions |
| HTML injection prevention (XSS) | `escH()` — applied to all user-supplied values in `innerHTML` |
| Global error handler | `window.onerror` / `window.onunhandledrejection` |
| Activity logging | `logActivity()` — visible in admin Settings panel |
| Removed user check | `onAuthStateChanged` checks `removed` flag — blocks login |

### What is N/A

- **CORS**: Not applicable — single-origin static file, no custom API.
- **Server-side rate limiting**: Firebase Auth has built-in brute-force protection.
- **Password hashing**: Handled by Firebase Auth internally. The old FNV-1a `hashPwd()` is removed.
- **Session TTL**: Managed by Firebase Auth. No manual TTL check needed.
- **Database indexes**: Not applicable — Firestore queries are simple per-user reads.

### XSS Prevention — `escH()` vs `escQ()`

- **`escH(s)`** — HTML-escapes `& < > "`. Use for any user-supplied string going into an `innerHTML` template.
- **`escQ(s)`** — Escapes single-quotes and backslashes. Use for strings going into `onclick="..."` attribute values.
- When you add new `innerHTML` template code with user-supplied data, always wrap with `escH()`.

---

## Key Functions

| Function | Description |
|---|---|
| `saveUD(key, val)` | Fire-and-forget Firestore write to `/users/{activeUid()}/data/{key}` |
| `loadUserState()` | **async** — loads all 5 data docs in parallel via `Promise.all` |
| `activeUid()` | Returns `viewingUserId || currentUser?.id` — admin view override |
| `auth.onAuthStateChanged` | Startup entry point — fires on page load and on login/logout |
| `submitAuth()` | **async** — handles login and registration via Firebase Auth |
| `renderAdminPanel()` | **async** — reads all users from Firestore |
| `adminView(userId)` | **async** — sets `viewingUserId`, loads coach's data |
| `adminExitView()` | **async** — clears `viewingUserId`, reloads own data |

---

## Rollback Strategy

**Git / GitHub Desktop** is the rollback mechanism for code changes.

- Revert commits in GitHub Desktop to restore a previous version of `index.html`.
- User data is in **Firestore** (not git). To recover data, use the Firebase Console or the in-app Export feature.
- Export/Import JSON is available in Settings — backs up all data keys to a `.json` file.

---

## Frontend Design Guardrails

When writing or modifying any UI in `index.html`:

- **Colors:** Never use generic defaults. Derive from the existing app palette (`--bg`, `--accent`, `--text`, etc.). Do not introduce arbitrary new colors.
- **Shadows:** Avoid flat shadows. Use layered, color-tinted shadows with low opacity where depth is needed.
- **Typography:** Respect the existing font stack and size scale. Apply tight tracking on large headings, generous line-height on body text.
- **Animations:** Only animate `transform` and `opacity`. Never use `transition: all`. Use smooth, natural easing.
- **Interactive states:** Every clickable element needs hover, focus-visible, and active states. No exceptions.
- **Spacing:** Use the existing CSS variable spacing tokens. Do not introduce random one-off values.
- **Depth:** UI surfaces should feel layered (base → elevated → floating), not flat.

### Hard Rules

- Do not add sections, features, or content the user did not ask for.
- Do not "improve" existing UI that wasn't part of the request — match and extend the existing style.
- Do not use `transition: all` or `transition-all`.
- Do not introduce new external libraries or CDN dependencies without asking.

---

## Security Checklist for Future Changes

When modifying `index.html`, verify:

1. Any new `innerHTML` template with user data uses `escH()` on each user-supplied variable.
2. Any new onclick attribute with user data uses `escQ()` for string parameters.
3. Any new write to user state calls `requireAuth()` first.
4. Any new auth-sensitive function logs to `logActivity()`.
5. Never hardcode credentials, hashes, or secrets in source (repo is public).
6. The `firebaseConfig` API key is safe to be public — it is locked down by Firestore rules and authorized domains.


---

## Pay rules and contract (2027)

- `js/modules/pay.js` is the only place money is calculated (`computeMonth()`). Contract rates apply to the signed-in coach from 2027-01-01 (`settings.contractOn`, default on for admin); earlier dates use the old rates.
- `session.big` records "more than 4 players" (the higher group rate), set by a button; unset falls back to the group roster, or the last answer for the same name (`isBigGroup()`). Bonuses live in `/users/{uid}/data/ch_bonuses`.
- `js/modules/contract.js` stores the contract pages in `/users/{uid}/data/ch_contract*`. Never commit the contract to this repo.
- `js/modules/picker.js` holds the day strip, time picker and light/dark theme; use `timeFieldHtml()` and `pickDay()` instead of native time/date inputs.
- `js/modules/plan.js` is the monthly schedule: the weekly pattern is derived from sessions (no new collection) and copying a month writes ordinary sessions.
- `js/modules/clients.js`: private clients in `/users/{uid}/data/ch_clients` (phone numbers, never commit any), WhatsApp click-to-chat messages (the coach presses send) and on-device reading of pasted messages.
