// ─── SUMMARY ──────────────────────────────────────────────
let summaryDate = new Date();

const FULL_DAY_KEYS = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];

function isSummaryMonthPast() {
  const today = new Date();
  const sy = summaryDate.getFullYear(), sm = summaryDate.getMonth();
  return sy < today.getFullYear() || (sy === today.getFullYear() && sm < today.getMonth());
}

function summaryPrefix() { return dateISO(summaryDate).slice(0, 7); }

function statusText(status) {
  return status === 'rainPaid' ? '🌧 ' + t('rainPaid')
    : status === 'rain' ? '🌧 ' + t('rainWhole')
    : status === 'partial' ? '🌧 ' + t('rainFrom')
    : status === 'cancelled' ? '✕ ' + t('cancelGeneral') : '';
}

function groupByDay(items) {
  const days = [];
  items.forEach(i => {
    const last = days[days.length - 1];
    if (last && last.date === i.date) last.items.push(i);
    else days.push({ date: i.date, items: [i] });
  });
  return days;
}

function renderSummary() {
  const year = summaryDate.getFullYear();
  const month = summaryDate.getMonth();
  document.getElementById('summary-h1').textContent = t('summary');
  document.getElementById('summary-subtitle').textContent = t('summarySubtitle');

  const m = computeMonth(summaryPrefix());
  const types = SESSION_TYPES.filter(x => m.byType[x.id]);

  const nav = `<div class="month-nav">
    <button class="cal-nav" onclick="summaryPrev()">‹</button>
    <div>${monthName(month)} ${year}</div>
    <button class="cal-nav" onclick="summaryNext()">›</button>
  </div>`;

  const line = (color, label, detail, value) => `<div class="sum-typrow">
    <span class="sum-typswatch" style="background:${color}"></span>
    <span class="sum-typlabel">${label}</span>
    <span class="sum-typtxt">${detail}</span>
    <span class="sum-typamt">${value}</span>
  </div>`;

  const rows = [
    ...types.map(x => line(x.color, t(x.id), `${m.byType[x.id].count}${SEP}${fmtHoursDecimal(m.byType[x.id].hours)}`, money(m.byType[x.id].amount))),
    m.travel ? line('var(--text3)', t('transportBonus'), `${m.workDays} ${t('workDays')}`, money(m.travel)) : '',
    m.bonusTotal ? line('var(--accent)', t('bonuses'), '', money(m.bonusTotal)) : '',
    m.counts.rainPaid ? line('var(--blue)', '🌧 ' + t('rainPaid'), '', m.counts.rainPaid) : '',
    m.counts.partial ? line('var(--orange)', '🌧 ' + t('partialSessions'), '', m.counts.partial) : '',
    m.counts.rain ? line('var(--text3)', '🌧 ' + t('rainCancelledSessions'), '', m.counts.rain) : '',
    m.counts.cancelled ? line('var(--text3)', '✕ ' + t('cancelledSessions'), '', m.counts.cancelled) : '',
  ].join('');

  const stack = m.hours > 0
    ? `<div class="sum-stack">${types.map(x => `<div class="sum-seg" style="width:${(m.byType[x.id].hours / m.hours * 100).toFixed(1)}%;background:${x.color}"></div>`).join('')}</div>` : '';

  const hero = `<div class="card sum-balance">
    <div class="sum-balance-label">${t('totalEarnings')}</div>
    <div class="sum-balance-amount">${money(m.total)}</div>
    <div class="sum-balance-stats">
      <div class="sum-stat"><span>${t('totalHours')}</span><strong>${fmtHoursDecimal(m.hours)}</strong></div>
      <div class="sum-stat"><span>${t('sessionsWord')}</span><strong>${m.count}</strong></div>
      <div class="sum-stat"><span>${t('workDays')}</span><strong>${m.workDays}</strong></div>
    </div>
    ${rows ? `<div class="sum-breakdown">${stack}<div class="sum-typelist">${rows}</div></div>` : ''}
  </div>`;

  const bonusCard = viewingUserId || !contractEnabled() ? '' : `<div class="card">
    <div class="card-head"><strong>${t('bonuses')}</strong><button class="btn-add" onclick="openBonusModal()">${t('addBonus')}</button></div>
    ${m.bonuses.map(b => `<div class="sum-typrow">
      <span class="sum-typlabel">${t('bonus_' + b.kind)}${b.note ? SEP + escH(b.note) : ''}</span>
      <span class="sum-typtxt">${b.qty}${SEP}${b.date.slice(8)}/${b.date.slice(5, 7)}</span>
      <span class="sum-typamt">${money(bonusAmount(b))}</span>
      <button class="icon-btn" onclick="deleteBonus('${escQ(b.id)}')" aria-label="${t('delete')}">×</button>
    </div>`).join('')}
  </div>`;

  const extras = `${bonusCard}
    <div class="summary-actions">
      <button id="summary-pdf-btn" class="btn btn-secondary" onclick="generateMonthlyPDF()">↓ ${t('exportPDF')}</button>
      ${contractEnabled() && contractMeta ? `<button class="btn btn-secondary" onclick="openContract()">${t('myContract')}</button>` : ''}
    </div>
    ${contractEnabled() ? `<p class="hint payday">${t('payday')}</p>` : ''}`;

  const days = groupByDay(m.items).map(({ date, items }) => {
    const [y, mo, d] = date.split('-').map(Number);
    const rowsHtml = items.map(i => {
      const click = i.isEvent ? '' : isAdmin() ? `onclick="openSummarySession('${escQ(i.sessionId)}')"` : `onclick="goToCalendarDay('${date}')"`;
      const off = i.status === 'rain' || i.status === 'cancelled';
      return `<div class="day-row${off ? ' off' : ''}" ${click}>
        <span class="day-dot" style="background:${typeInfo(i.type).color}"></span>
        <div class="day-main">
          <div class="day-name">${escH(i.name)}</div>
          <div class="day-meta">${t(i.type)}${SEP}${i.start} – ${i.end}${i.paying != null ? SEP + i.paying + ' ' + t('paying') : ''}${i.status !== 'ok' ? SEP + statusText(i.status) : ''}</div>
        </div>
        <div class="day-amt">${off ? '' : money(i.amount)}<small>${fmtHoursDecimal(i.hours)}</small></div>
      </div>`;
    }).join('');
    const total = items.reduce((sum, i) => sum + i.amount, 0);
    return `<div class="card day-card">
      <div class="card-head" onclick="goToCalendarDay('${date}')">
        <strong>${t(FULL_DAY_KEYS[new Date(y, mo - 1, d).getDay()])} ${d}/${mo}</strong>
        <span class="day-total">${money(total)}</span>
      </div>
      ${rowsHtml}
    </div>`;
  }).join('');

  document.getElementById('summary-body').innerHTML =
    nav +
    `<div class="sum-grid">
      <div class="sum-left">${hero}${extras}</div>
      <div class="sum-right"><div class="section-divider">${t('monthlySummary')}</div>${days || `<div class="empty">${t('noSessions')}</div>`}</div>
    </div>`;
}

function summaryPrev() {
  summaryDate = new Date(summaryDate.getFullYear(), summaryDate.getMonth()-1, 1);
  renderSummary();
}
function summaryNext() {
  summaryDate = new Date(summaryDate.getFullYear(), summaryDate.getMonth()+1, 1);
  renderSummary();
}

// ─── BONUSES ──────────────────────────────────────────────
let _bonusKind = 'signup';

function openBonusModal() {
  if (!requireAuth() || viewingUserId) return;
  _bonusKind = 'signup';
  const today = dateISO(new Date());
  const date = today.startsWith(summaryPrefix()) ? today : summaryPrefix() + '-01';
  createModal(`
    <div class="sheet-title">${t('bonuses')}</div>
    <div class="form-group">
      <label class="form-label">${t('bonusKind')}</label>
      <div class="chip-group">${Object.keys(BONUS_KINDS).map(k => `<button class="chip${k === _bonusKind ? ' active' : ''}" id="bonus-${k}" onclick="setBonusKind('${k}')">${t('bonus_' + k)}</button>`).join('')}</div>
      <p class="hint" id="bonus-hint" style="margin-top:6px">${t('hint_signup')}</p>
    </div>
    <div>
      <div class="form-group"><label class="form-label">${t('quantity')}</label><input type="number" id="bonus-qty" min="1" value="1" inputmode="numeric"></div>
      <div class="form-group"><label class="form-label">${t('date')}</label><div class="day-strip" id="bonus-date-strip"></div><div id="bonus-date" hidden></div></div>
    </div>
    <div class="form-group"><label class="form-label">${t('notes')}</label><input type="text" id="bonus-note"></div>
    <button class="btn btn-primary" onclick="saveBonus()">${t('save')}</button>
    <button class="btn btn-secondary" onclick="closeModal()">${t('cancel')}</button>
  `);
  pickDay('bonus-date', date);
}

function setBonusKind(kind) {
  _bonusKind = kind;
  Object.keys(BONUS_KINDS).forEach(k => document.getElementById('bonus-' + k)?.classList.toggle('active', k === kind));
  document.getElementById('bonus-hint').textContent = t('hint_' + kind);
}

function saveBonus() {
  if (!requireAuth() || viewingUserId) return;
  const qty = parseInt(document.getElementById('bonus-qty').value, 10);
  const date = dpGetDates('bonus-date')[0];
  if (!date || !(qty > 0)) return;
  bonuses = [...bonuses, { id: 'b' + Date.now(), kind: _bonusKind, qty, date, note: document.getElementById('bonus-note').value.trim() }];
  saveUD('ch_bonuses', bonuses);
  logActivity('ADD_BONUS', _bonusKind);
  closeModal();
  renderSummary();
}

function deleteBonus(id) {
  if (!requireAuth() || viewingUserId) return;
  showConfirmModal(t('confirmDeleteMsg'), () => {
    bonuses = bonuses.filter(b => b.id !== id);
    saveUD('ch_bonuses', bonuses);
    closeModal();
    renderSummary();
  });
}

let _pdfContentHtml = '';
let _pdfFileName    = '';
let _pdfDirAttr     = 'ltr';

function generateMonthlyPDF() {
  const year = summaryDate.getFullYear();
  const month = summaryDate.getMonth();
  const prefix = summaryPrefix();
  const m = computeMonth(prefix);

  _pdfDirAttr = lang === 'he' ? 'rtl' : 'ltr';
  _pdfFileName = `summary-${prefix}.pdf`;

  const td = (txt, extra='') => `<td style="font-size:13px;padding:7px 0;border-bottom:0.5px solid #eee${extra}">${txt}</td>`;
  const row = (label, value) => `<tr>${td(label)}${td(value, ';text-align:end;font-weight:500')}</tr>`;
  const summaryRows = [
    ...SESSION_TYPES.filter(x => m.byType[x.id]).map(x =>
      row(escH(t(x.id)), `${m.byType[x.id].count}${SEP}${escH(fmtHoursDecimal(m.byType[x.id].hours))}${SEP}${money(m.byType[x.id].amount)}`)),
    m.travel ? row(`${escH(t('transportBonus'))}${SEP}${m.workDays} ${escH(t('workDays'))}`, money(m.travel)) : '',
    ...m.bonuses.map(b => row(`${escH(t('bonus_' + b.kind))}${b.note ? SEP + escH(b.note) : ''}`, `${b.qty}${SEP}${money(bonusAmount(b))}`)),
    m.counts.rainPaid ? row('🌧 ' + escH(t('rainPaid')), m.counts.rainPaid) : '',
    m.counts.rain ? row('🌧 ' + escH(t('rainCancelledSessions')), m.counts.rain) : '',
    m.counts.cancelled ? row('✕ ' + escH(t('cancelledSessions')), m.counts.cancelled) : '',
  ].join('');

  const dayBlocksHtml = groupByDay(m.items).map(({ date, items }) => {
    const [y, mo, d] = date.split('-').map(Number);
    const rows = items.map(i => {
      const off = i.status === 'rain' || i.status === 'cancelled';
      return `<tr style="${off ? 'opacity:0.45;' : ''}">
        <td style="padding:6px 0;font-size:13px;font-weight:500;width:100%">
          ${escH(i.name)}
          <div style="font-size:11px;color:#666;font-weight:400;margin-top:2px">${escH(t(i.type))}${SEP}${i.start} – ${i.end}${i.paying != null ? SEP + i.paying + ' ' + escH(t('paying')) : ''}${i.status !== 'ok' ? SEP + escH(statusText(i.status)) : ''}</div>
        </td>
        <td style="padding:6px 0;font-size:12px;text-align:end;white-space:nowrap;vertical-align:top">
          ${escH(fmtHoursDecimal(i.hours))}${off ? '' : `<br><span style="color:#999;font-size:11px">${money(i.amount)}</span>`}
        </td>
      </tr>`;
    }).join('');
    return `<div class="pdf-block" style="border:1px solid #ddd;border-radius:8px;padding:10px 14px;margin-bottom:10px">
      <div style="font-size:13px;font-weight:700;margin-bottom:6px;padding-bottom:6px;border-bottom:0.5px solid #eee">${escH(t(FULL_DAY_KEYS[new Date(y, mo - 1, d).getDay()]))} ${d}/${mo}</div>
      <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">${rows}</table>
    </div>`;
  }).join('');

  _pdfContentHtml = `
    <div style="font-size:22px;font-weight:700;letter-spacing:-0.5px;margin-bottom:4px">${escH(monthName(month))} ${year}</div>
    <div style="font-size:12px;color:#666;margin-bottom:18px">${escH(currentUser?.username || '')}${SEP}${escH(t('monthlySummary'))}</div>
    <div class="pdf-block" style="border:1px solid #ddd;border-radius:8px;padding:12px 14px;margin-bottom:18px">
      <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">
        ${summaryRows}
        <tr><td style="font-size:14px;font-weight:700;padding:9px 0 5px">${escH(t('totalHours'))}</td><td style="font-size:14px;font-weight:700;text-align:end;padding:9px 0 5px">${escH(fmtHoursDecimal(m.hours))}</td></tr>
        <tr><td style="font-size:14px;font-weight:700;padding:5px 0">${escH(t('totalEarnings'))}</td><td style="font-size:14px;font-weight:700;text-align:end;padding:5px 0;color:#16a34a">${money(m.total)}</td></tr>
      </table>
    </div>
    ${dayBlocksHtml || `<div style="color:#888;font-size:13px;padding:12px 0">${escH(t('noSessions'))}</div>`}
  `;

  const canShare = !!navigator.canShare;
  const overlay = document.createElement('div');
  overlay.id = 'pdf-preview-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:var(--bg)';
  overlay.innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:0.5px solid var(--border);flex-shrink:0">
      <button onclick="document.getElementById('pdf-preview-overlay').remove()" style="background:none;border:none;font-size:22px;line-height:1;cursor:pointer;color:var(--text2);padding:0;font-family:inherit">×</button>
      <span style="font-size:15px;font-weight:600;color:var(--text)">${escH(monthName(month))} ${year}</span>
    </div>
    <div style="flex:1;overflow-y:auto;padding:20px 16px;direction:${_pdfDirAttr};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#111;background:#fff">
      ${!isSummaryMonthPast() ? `<div style="background:#fff3cd;border:1px solid #f59e0b;border-radius:8px;padding:10px 14px;margin-bottom:16px;font-size:13px;color:#92400e">${lang==='he'?'שים לב: החודש טרם הסתיים — ייתכן שחסרות פגישות.':'Heads up: this month isn\'t over yet — some sessions may still be missing.'}</div>` : ''}
      ${_pdfContentHtml}
    </div>
    <div style="display:flex;gap:10px;padding:12px 16px;border-top:0.5px solid var(--border);flex-shrink:0;background:var(--bg)">
      <button id="pdf-action-download" onclick="_exportPDF('download')" style="flex:1;background:var(--accent);color:#111;border:none;border-radius:var(--radius-sm);padding:12px;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit">↓ ${lang==='he'?'הורד PDF':'Download PDF'}</button>
      ${canShare ? `<button id="pdf-action-share" onclick="_exportPDF('share')" style="flex:1;background:var(--bg3);border:0.5px solid var(--border);border-radius:var(--radius-sm);padding:12px;font-size:14px;font-weight:500;cursor:pointer;font-family:inherit;color:var(--text)">${lang==='he'?'שתף':'Share'}</button>` : ''}
    </div>
  `;
  document.body.appendChild(overlay);
}

async function _exportPDF(action) {
  const dlBtn    = document.getElementById('pdf-action-download');
  const shareBtn = document.getElementById('pdf-action-share');
  if (dlBtn)    { dlBtn.textContent    = '...'; dlBtn.style.pointerEvents    = 'none'; }
  if (shareBtn) { shareBtn.textContent = '...'; shareBtn.style.pointerEvents = 'none'; }

  const container = document.createElement('div');
  container.style.cssText = `position:fixed;top:0;left:-9999px;width:600px;background:#fff;padding:28px 32px;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#111;direction:${_pdfDirAttr}`;
  container.innerHTML = _pdfContentHtml;
  document.body.appendChild(container);

  // Measure block positions before canvas capture (reading offsetTop forces layout)
  const blocks = Array.from(container.querySelectorAll('.pdf-block'));
  const blockMeasurements = blocks.map(b => ({ top: b.offsetTop, height: b.offsetHeight }));
  const containerCSSWidth = container.offsetWidth || 600;

  try {
    const canvas = await html2canvas(container, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
    document.body.removeChild(container);

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    // Page geometry (with margins)
    const marginX = 10, marginY = 12;
    const usableW = 210 - marginX * 2;   // mm
    const usableH = 297 - marginY * 2;   // mm

    // Scale: canvas pixels → mm
    const mmPerPx    = usableW / canvas.width;
    const pageHtPx   = usableH / mmPerPx;              // page height in canvas pixels
    const scaleFactor = canvas.width / containerCSSWidth; // CSS px → canvas px

    // Calculate page-break positions that avoid splitting any .pdf-block
    const pageStarts = [0];
    let pageEnd = pageHtPx;

    for (const { top, height } of blockMeasurements) {
      const blockTop = top * scaleFactor;
      const blockBot = (top + height) * scaleFactor;

      if (blockBot <= pageEnd) continue; // fits on current page — no action needed

      if (blockTop >= pageEnd) {
        // Gap between page end and block start — advance pages naturally
        while (blockTop >= pageEnd) { pageStarts.push(pageEnd); pageEnd += pageHtPx; }
      } else {
        // Block straddles the boundary — start a new page at the block's top
        pageStarts.push(blockTop);
        pageEnd = blockTop + pageHtPx;
        // If the block itself is taller than one page, slice through it
        while (blockBot > pageEnd) { pageStarts.push(pageEnd); pageEnd += pageHtPx; }
      }
    }

    // Render each page slice onto the PDF
    for (let i = 0; i < pageStarts.length; i++) {
      if (i > 0) pdf.addPage();
      const startPx  = Math.round(pageStarts[i]);
      const endPx    = i + 1 < pageStarts.length ? Math.round(pageStarts[i + 1]) : canvas.height;
      const sliceHPx = Math.min(endPx - startPx, canvas.height - startPx);
      if (sliceHPx <= 0) continue;

      const slice = document.createElement('canvas');
      slice.width  = canvas.width;
      slice.height = sliceHPx;
      const ctx = slice.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(canvas, 0, startPx, canvas.width, sliceHPx, 0, 0, canvas.width, sliceHPx);

      pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', marginX, marginY, usableW, sliceHPx * mmPerPx);
    }

    const pdfBlob = pdf.output('blob');
    const pdfFile = new File([pdfBlob], _pdfFileName, { type: 'application/pdf' });

    if (action === 'share' && navigator.canShare?.({ files: [pdfFile] })) {
      await navigator.share({ files: [pdfFile], title: _pdfFileName });
    } else {
      const url = URL.createObjectURL(pdfBlob);
      const a   = document.createElement('a');
      a.href = url; a.download = _pdfFileName;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    document.getElementById('pdf-preview-overlay')?.remove();
  } catch(e) {
    console.error('PDF export error:', e);
    if (container.parentNode) document.body.removeChild(container);
    if (dlBtn)    { dlBtn.textContent    = lang==='he'?'הורד PDF':'Download PDF'; dlBtn.style.pointerEvents    = ''; }
    if (shareBtn) { shareBtn.textContent = lang==='he'?'שתף':'Share';             shareBtn.style.pointerEvents = ''; }
  }
}
