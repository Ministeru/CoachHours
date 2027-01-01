// ─── SETTINGS ─────────────────────────────────────────────
const APP_URL = 'https://ministeru.github.io/CoachHours/';

function isStandalonePWA() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function appQrSvg() {
  try {
    const qr = qrcode(0, 'M');
    qr.addData(APP_URL);
    qr.make();
    const svg = qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
    // The library's "scalable" mode omits width/height, relying on the SVG's intrinsic sizing —
    // several mobile browsers don't scale that down to fit the container and instead render it
    // at a large default size, so force it to fill its box via CSS explicitly.
    return svg.replace('<svg ', '<svg style="width:100%;height:100%;display:block" ');
  } catch (e) {
    console.error('[CoachHours] QR generation failed:', e);
    return '';
  }
}

function renderInstallSection() {
  if (isStandalonePWA()) return '';
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const action = deferredInstallPrompt
    ? `<button class="btn btn-primary" style="margin-top:0" onclick="promptInstallApp()">${t('installBtn')}</button>`
    : `<p style="font-size:13px;color:var(--text2)">${isIOS ? t('iosInstallHint') : t('genericInstallHint')}</p>`;
  return `
    <div class="section-divider">${t('installApp')}</div>
    <div class="card">
      <div style="font-size:13px;color:var(--text2);margin-bottom:12px">${t('installAppDesc')}</div>
      ${action}
      <div style="display:flex;align-items:center;gap:14px;margin-top:14px;padding-top:14px;border-top:0.5px solid var(--border)">
        <div style="width:96px;height:96px;flex-shrink:0;background:#fff;border-radius:8px;padding:6px;box-sizing:border-box">${appQrSvg()}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:12px;color:var(--text2);margin-bottom:8px">${t('scanToInstall')}</div>
          <div style="display:flex;align-items:center;gap:8px">
            <input type="text" readonly value="${APP_URL}" style="flex:1;font-size:11px;padding:8px 10px" dir="ltr" onclick="this.select()">
            <button onclick="copyAppLink()" style="background:var(--bg3);border:0.5px solid var(--border);border-radius:8px;padding:8px 12px;font-size:12px;color:var(--text);cursor:pointer;font-family:inherit;white-space:nowrap;flex-shrink:0">${t('copyLink')}</button>
            ${navigator.share ? `<button onclick="shareAppLink()" style="background:var(--bg3);border:0.5px solid var(--border);border-radius:8px;padding:8px 12px;font-size:12px;color:var(--text);cursor:pointer;font-family:inherit;white-space:nowrap;flex-shrink:0">${t('shareLink')}</button>` : ''}
          </div>
        </div>
      </div>
      <div id="install-copy-msg" style="display:none;color:var(--green);font-size:12px;margin-top:8px">${t('copiedToClipboard')}</div>
    </div>`;
}

async function promptInstallApp() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  renderSettings();
}

async function copyAppLink() {
  try { await navigator.clipboard.writeText(APP_URL); } catch(e) {}
  const el = document.getElementById('install-copy-msg');
  if (el) { el.style.display = 'block'; setTimeout(() => { if (el) el.style.display = 'none'; }, 2000); }
}

async function shareAppLink() {
  try { await navigator.share({ title: 'CoachHours', url: APP_URL }); } catch(e) {}
}

function renderSettings() {
  const accountRole = isAdmin() ? `${t('adminCoach')}${SEP}${t('coach')}` : t('coach');

  document.getElementById('settings-body').innerHTML = `
    ${renderInstallSection()}
    ${contractCardHtml()}
    ${contractTermsHtml()}
    <div class="section-divider">${t('language')}</div>
    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <span style="font-size:14px">${t('language')}</span>
        <div class="type-toggle" style="width:auto">
          <button class="type-btn${lang==='he'?' act-group':''}" style="padding:8px 16px;font-size:13px" onclick="setLang('he')">עברית</button>
          <button class="type-btn${lang==='en'?' act-private':''}" style="padding:8px 16px;font-size:13px" onclick="setLang('en')">English</button>
        </div>
      </div>
    </div>
    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <span style="font-size:14px">${t('theme')}</span>
        <div class="chip-group" style="margin:0">
          ${['light','dark'].map(x => `<button class="chip${document.documentElement.dataset.theme===x?' active':''}" onclick="setTheme('${x}')">${t(x)}</button>`).join('')}
        </div>
      </div>
    </div>
    <div class="section-divider">${t('account')}</div>
    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div>
          <div style="font-size:14px;font-weight:500">${escH(currentUser?.username||'')}</div>
          <div style="font-size:12px;color:var(--text2);margin-top:2px">${escH(currentUser?.email||'')}${SEP}${accountRole}</div>
        </div>
        <button onclick="logoutUser()" style="background:var(--red-bg);color:var(--red);border:0.5px solid var(--red);border-radius:8px;padding:8px 14px;font-size:13px;cursor:pointer;font-family:inherit">${t('signOut')}</button>
      </div>
      <div style="border-top:0.5px solid var(--border);margin-top:12px;padding-top:10px">
        <button onclick="toggleChangePwd()" style="background:none;border:none;color:var(--text2);font-size:13px;cursor:pointer;font-family:inherit;padding:0;display:flex;align-items:center;gap:6px">
          <span id="change-pwd-arrow" style="font-size:10px;display:inline-block;transition:transform 0.2s">▶</span>${t('changePassword')}
        </button>
        <div id="change-pwd-section" style="display:none;margin-top:12px">
          <div id="change-pwd-error" class="error-box" style="margin-bottom:10px"></div>
          <div style="margin-bottom:10px">
            <label class="form-label">${t('newPassword')}</label>
            <input type="password" id="pwd-new" style="width:100%" dir="ltr">
          </div>
          <div style="margin-bottom:12px">
            <label class="form-label">${t('confirmPassword')}</label>
            <input type="password" id="pwd-confirm" style="width:100%" dir="ltr">
          </div>
          <button onclick="changePassword()" style="background:var(--bg3);color:var(--text);border:0.5px solid var(--border);border-radius:8px;padding:9px 14px;font-size:13px;cursor:pointer;font-family:inherit;width:100%">${t('updatePassword')}</button>
          <div id="change-pwd-ok" style="display:none;color:var(--green);font-size:13px;margin-top:8px;text-align:center">${t('passwordUpdated')}</div>
        </div>
      </div>
    </div>
  `;
}

function contractTermsHtml() {
  if (viewingUserId) return '';
  const on = contractEnabled();
  const per = k => k === 'travel' ? t('perDay') : ['camp','tournament','marketing'].includes(k) ? t('per60min') : t('per45min');
  const label = k => k === 'travel' ? t('transportBonus') : t(k);
  return `
    <div class="section-divider">${t('contractTerms')}</div>
    <div class="card">
      <label class="rate-row"><span style="flex:1">${t('useContract')}</span>
        <input type="checkbox" class="switch" ${on?'checked':''} onchange="setContractOn(this.checked)"></label>
      ${on ? Object.keys(CONTRACT_DEFAULTS).map(k => `
        <div class="rate-row">
          <label for="contract-${k}">${label(k)}</label>
          <input type="number" id="contract-${k}" min="0" inputmode="decimal" value="${contractRate(k)}" onchange="setContractRate('${k}', this.value)">
          <span class="rate-suffix">${per(k)}</span>
        </div>`).join('') : ''}
    </div>`;
}

function setContractOn(on) {
  if (!requireAuth() || viewingUserId) return;
  settings.contractOn = on;
  saveUD('ch_settings', settings);
  renderSettings();
}

function setContractRate(key, value) {
  if (!requireAuth() || viewingUserId) return;
  const v = parseFloat(value);
  settings.contract = { ...(settings.contract || {}), [key]: isNaN(v) ? CONTRACT_DEFAULTS[key] : v };
  saveUD('ch_settings', settings);
}

function toggleChangePwd() {
  const section = document.getElementById('change-pwd-section');
  const arrow   = document.getElementById('change-pwd-arrow');
  const open = section.style.display !== 'none';
  section.style.display = open ? 'none' : '';
  if (arrow) arrow.style.transform = open ? '' : 'rotate(90deg)';
}

async function changePassword() {
  if (!requireAuth()) return;
  const newPwd  = document.getElementById('pwd-new')?.value;
  const confPwd = document.getElementById('pwd-confirm')?.value;
  const errEl   = document.getElementById('change-pwd-error');
  const okEl    = document.getElementById('change-pwd-ok');
  if (errEl) errEl.style.display = 'none';
  if (okEl) okEl.style.display = 'none';
  if (!newPwd || newPwd.length < 6) { if (errEl) { errEl.textContent = t('passwordTooShort'); errEl.style.display = 'block'; } return; }
  if (newPwd !== confPwd) { if (errEl) { errEl.textContent = t('passwordMismatch'); errEl.style.display = 'block'; } return; }
  try {
    await auth.currentUser.updatePassword(newPwd);
    if (document.getElementById('pwd-new')) document.getElementById('pwd-new').value = '';
    if (document.getElementById('pwd-confirm')) document.getElementById('pwd-confirm').value = '';
    if (okEl) okEl.style.display = 'block';
    logActivity('CHANGE_PASSWORD', currentUser?.username);
  } catch(e) {
    if (errEl) {
      errEl.textContent = e.code === 'auth/requires-recent-login' ? t('recentLoginRequired') : t('passwordUpdateError');
      errEl.style.display = 'block';
    }
  }
}
