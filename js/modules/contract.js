// ─── MY CONTRACT ──────────────────────────────────────────
// The contract is private, so it never goes into the (public) code. Each page is stored
// as an image under the signed-in coach's own data: /users/{uid}/data/ch_contract_*
const CONTRACT_MAX_PAGES = 12;
const CONTRACT_MAX_CHARS = 900000; // Firestore documents are capped at 1 MB

let contractMeta = null; // { pages, uploadedAt }

const contractDoc = id => db.collection('users').doc(currentUser.id).collection('data').doc(id);

async function loadContractMeta() {
  contractMeta = null;
  try {
    const snap = await contractDoc('ch_contract').get();
    if (snap.exists) contractMeta = snap.data().data;
  } catch (e) { console.error('[CoachHours] loadContractMeta error:', e); }
}

// Scanned PDFs hold each page as a JPEG, which can be lifted out without a PDF library
function jpegsFromPdf(buffer) {
  const bytes = new Uint8Array(buffer);
  const text = new TextDecoder('latin1').decode(bytes);
  const found = [];
  const re = /\/DCTDecode[\s\S]{0,300}?stream\r?\n/g;
  let m;
  while ((m = re.exec(text))) {
    const start = m.index + m[0].length;
    const end = text.indexOf('endstream', start);
    if (end < 0) break;
    if (bytes[start] === 0xFF && bytes[start + 1] === 0xD8) {
      found.push(new Blob([bytes.subarray(start, end)], { type: 'image/jpeg' }));
    }
    re.lastIndex = end;
  }
  return found;
}

async function toPageImage(blob) {
  const bmp = await createImageBitmap(blob);
  if (bmp.width < 500) return null; // logos and stamps, not a page
  let width = Math.min(bmp.width, 1400), quality = 0.82, out;
  do {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = Math.round(bmp.height * width / bmp.width);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    out = canvas.toDataURL('image/jpeg', quality);
    quality -= 0.1;
    if (quality < 0.5) { quality = 0.75; width = Math.round(width * 0.8); }
  } while (out.length > CONTRACT_MAX_CHARS);
  return out;
}

async function uploadContract(input) {
  if (!requireAuth() || viewingUserId) return;
  const files = [...input.files];
  input.value = '';
  if (!files.length) return;
  const status = document.getElementById('contract-status');
  const say = msg => { if (status) status.textContent = msg; };
  say(t('contractReading'));
  try {
    const blobs = [];
    for (const f of files) {
      if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) blobs.push(...jpegsFromPdf(await f.arrayBuffer()));
      else blobs.push(f);
    }
    const pages = [];
    for (const b of blobs) {
      const page = await toPageImage(b);
      if (page) pages.push(page);
    }
    if (!pages.length) { say(t('contractNoPages')); return; }
    if (pages.length > CONTRACT_MAX_PAGES) { say(t('contractTooLong')); return; }

    const oldPages = contractMeta?.pages || 0;
    for (let i = 0; i < pages.length; i++) await contractDoc('ch_contract_p' + i).set({ data: pages[i] });
    const meta = { pages: pages.length, uploadedAt: dateISO(new Date()) };
    await contractDoc('ch_contract').set({ data: meta });
    for (let i = pages.length; i < oldPages; i++) await contractDoc('ch_contract_p' + i).delete();
    contractMeta = meta;
    logActivity('UPLOAD_CONTRACT', pages.length + ' pages');
    renderSettings();
    openContract();
  } catch (e) {
    console.error('[CoachHours] uploadContract error:', e);
    say(t('contractFailed'));
  }
}

async function openContract() {
  if (!requireAuth() || !contractMeta || viewingUserId) return;
  document.getElementById('contract-viewer')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'contract-viewer';
  overlay.className = 'viewer';
  overlay.innerHTML = `
    <div class="viewer-bar">
      <button class="icon-btn" onclick="document.getElementById('contract-viewer').remove()" aria-label="${t('cancel')}">×</button>
      <strong>${t('myContract')}</strong>
      <button class="icon-btn" onclick="document.getElementById('contract-viewer').classList.toggle('zoomed')" aria-label="${t('zoom')}">⤢</button>
    </div>
    <div class="viewer-pages"><div class="empty">${t('loading')}</div></div>`;
  document.body.appendChild(overlay);
  const box = overlay.querySelector('.viewer-pages');
  try {
    const snaps = await Promise.all(Array.from({ length: contractMeta.pages }, (_, i) => contractDoc('ch_contract_p' + i).get()));
    box.innerHTML = '';
    snaps.forEach((snap, i) => {
      if (!snap.exists) return;
      const img = document.createElement('img');
      img.src = snap.data().data;
      img.alt = `${t('myContract')} ${i + 1}`;
      img.onclick = () => overlay.classList.toggle('zoomed');
      box.appendChild(img);
    });
  } catch (e) {
    console.error('[CoachHours] openContract error:', e);
    box.innerHTML = `<div class="empty">${t('contractFailed')}</div>`;
  }
}

function contractCardHtml() {
  if (viewingUserId) return '';
  const pick = `<input type="file" id="contract-file" accept="application/pdf,image/*" multiple hidden onchange="uploadContract(this)">`;
  const choose = `document.getElementById('contract-file').click()`;
  return `
    <div class="section-divider">${t('myContract')}</div>
    <div class="card">
      ${contractMeta ? `
        <button class="btn btn-primary" style="margin-top:0" onclick="openContract()">${t('viewContract')}</button>
        <button class="btn btn-secondary" onclick="${choose}">${t('replaceContract')}</button>` : `
        <p class="hint">${t('contractHint')}</p>
        <button class="btn btn-primary" onclick="${choose}">${t('uploadContract')}</button>`}
      ${pick}
      <p class="hint" id="contract-status" style="margin-top:8px">${contractMeta ? `${contractMeta.pages} ${t('pages')}${SEP}${contractMeta.uploadedAt}` : ''}</p>
    </div>`;
}
