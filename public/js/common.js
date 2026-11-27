// Fungsi bersama untuk semua halaman PONTASERA

const API = {
  async req(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin'
    });
    if (res.status === 401 && !location.pathname.endsWith('/login.html')) {
      location.href = '/login.html';
      throw new Error('Silakan masuk terlebih dahulu.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Terjadi kesalahan.');
      err.data = data;
      throw err;
    }
    return data;
  },
  get(url) { return this.req('GET', url); },
  post(url, body) { return this.req('POST', url, body || {}); },
  put(url, body) { return this.req('PUT', url, body || {}); }
};

// Format angka & tanggal Indonesia
const fmtRp = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const fmtKg = (n) => (Number(n) || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' kg';
const fmtDate = (s) => new Date(s + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// Terima "2,5" maupun "2.5"
function parseWeight(s) {
  const t = String(s ?? '').trim().replace(',', '.');
  if (t === '') return NaN;
  return Number(t);
}

// Escape teks sebelum dimasukkan ke HTML
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function showAlert(el, message, type = 'error') {
  el.className = `alert alert-${type}`;
  el.textContent = message;
  el.classList.remove('hidden');
}
function hideAlert(el) { el.classList.add('hidden'); }

// Header, menu, dan banner data demo. Mengembalikan data petugas yang login.
async function initPage(active) {
  const { user } = await API.get('/api/me');
  const links = [
    ['index', 'Beranda', '/index.html'],
    ['batch', 'Input Setoran', '/batch.html'],
    ['member', 'Nasabah', '/member.html'],
    ['recap', 'Rekap', '/recap.html'],
    ['materials', 'Harga Sampah', '/materials.html']
  ];
  const header = document.createElement('div');
  header.innerHTML = `
    <div class="demo-banner">Prototype STACK 2026 · semua nama nasabah, harga, dan transaksi adalah <strong>data contoh (simulasi)</strong></div>
    <header class="topbar">
      <a class="brand" href="/index.html">PONTASERA</a>
      <div class="actions" style="align-items:center">
        <span class="user">${esc(user.name)}</span>
        <button type="button" id="logoutBtn">Keluar</button>
      </div>
    </header>
    <nav class="menu">
      ${links.map(([key, label, href]) => `<a href="${href}" class="${key === active ? 'active' : ''}">${label}</a>`).join('')}
    </nav>`;
  document.body.prepend(header);
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await API.post('/api/logout');
    location.href = '/login.html';
  });
  return user;
}
