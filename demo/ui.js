'use strict';
// CircuLink keeps all demo data in memory. Calculation is delegated to solver.js.
const $ = (id) => document.getElementById(id);
const format = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const n = (v) => format.format(v),
  rp = (v) => 'Rp' + n(v),
  kg = (v) => n(v) + ' kg';
const sum = (arr, k) => arr.reduce((a, v) => a + v[k], 0);
const rowsCopy = () => inventory.map((r) => ({ ...r }));
const pages = {
  dasbor: 'Dasbor',
  rencana: 'Perencanaan',
  lot: 'Persediaan lot',
  terima: 'Penerimaan',
  panduan: 'Panduan',
  istilah: 'Glosarium',
};
const navname = { rencana: 'Rencana', lot: 'Lot PET', terima: 'Terima' };
const palette = [
  '#087f62',
  '#a3d951',
  '#4ab1c0',
  '#faa564',
  '#9480db',
  '#4575b1',
  '#dc7190',
  '#ecca50',
];
const scenarios = [
  {
    label: 'Pesanan awal',
    d: 1000,
    q: 95,
    t: 5000,
    e: 0,
    why: 'Pilih dua lot untuk memenuhi pesanan 1.000 kg.',
  },
  {
    label: 'Jarak lebih pendek',
    d: 500,
    q: 95,
    t: 2500,
    e: 2,
    why: 'Bandingkan toleransi 0% dan 2% untuk pesanan 500 kg.',
  },
  {
    label: 'Stok tidak cukup',
    d: 3000,
    q: 95,
    t: 5000,
    e: 0,
    why: 'Lihat mengapa pesanan 3.000 kg kekurangan 350 kg.',
  },
];
const definitions = [
  [
    'PET',
    'Polietilena tereftalat, jenis plastik yang sering dipakai untuk botol minuman. Contoh ini hanya membahas botol PET bening.',
  ],
  [
    'Lot',
    'Satu kelompok bahan dengan satu kode pelacakan. Misalnya, PET-01 berisi 400 kg botol bekas. Satu pemasok bisa menawarkan lebih dari satu lot.',
  ],
  [
    'Mutu minimum',
    'Batas mutu yang diminta pembeli untuk setiap lot. Jika batasnya 95%, lot dengan hasil uji 94% akan ditahan seluruhnya. Persentase di sini adalah contoh, tanpa uji laboratorium.',
  ],
  [
    'Margin mutu',
    'Pengurang untuk mengantisipasi perbedaan mutu saat barang tiba. Mutu 98% dikurangi margin 1 poin persentase menjadi 97%. Ini berbeda dari diskon harga.',
  ],
  [
    'Batas bawah',
    'Mutu penawaran setelah dikurangi margin mutu. Sebelum dipilih, lot harus memiliki bukti dan batas bawah yang mencapai mutu minimum.',
  ],
  [
    'Jarak PP',
    'Jarak pulang-pergi dari pengolah ke titik pengambilan. Setiap lot yang dipilih memerlukan satu perjalanan terpisah.',
  ],
  [
    'Toleransi biaya',
    'Tambahan maksimum di atas total biaya termurah. Misalnya, toleransi 2% dari Rp1.800.000 menghasilkan batas Rp1.836.000. Sistem mencari jarak terpendek di dalam batas itu.',
  ],
  [
    'Paspor material',
    'Catatan yang menghubungkan satu kode lot dengan stok, mutu, pesanan, dan hasil timbang. Kode QR hanya memuat identitas simulasi.',
  ],
  [
    'Bukti mutu',
    'Penanda bahwa pemasok menyertakan dokumen mutu. Aplikasi ini menggunakan penanda contoh dan belum memverifikasi dokumen.',
  ],
  [
    'Ditahan',
    'Berat yang tiba tetapi belum lolos pemeriksaan mutu. Bahan ini perlu diperiksa lagi sebelum bisa digunakan.',
  ],
  [
    'Selisih timbang',
    'Berat pesanan dikurangi berat yang benar-benar tiba, termasuk yang ditahan. Contohnya, 400 kg dipesan dan 360 kg tiba berarti selisihnya 40 kg.',
  ],
  [
    'Cadangan',
    'Usulan pasokan dari lot yang belum dipesan. Jumlah yang dicari adalah berat yang ditahan ditambah selisih timbang. Usulan ini belum dihitung sebagai bahan yang diterima.',
  ],
  [
    'CSV',
    'Berkas tabel yang bisa dibuka di Excel. Saat mengimpor, pilih pemisah koma. Catatan penerimaan membedakan hasil timbang dari usulan pengganti.',
  ],
];
let rows = rowsCopy(),
  config = { ...scenarios[0] },
  ok,
  cap,
  p,
  base,
  near,
  receipt = null,
  events = [];
let route = '',
  metric = 'biaya',
  filter = 'semua',
  search = '',
  draft = null,
  edited = false,
  callback = null,
  toastTimer;
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const action = (key, title, ic = '', cls = 'btn', attrs = '') =>
  `<button type="button" class="${cls}" data-act="${key}" ${attrs}>${ic ? icon(ic, 17) : ''}${title}</button>`;
const jump = (id, title, cls = 'btn', extra = '') =>
  `<a class="${cls}" href="#${id}" ${extra}>${title}</a>`;
const info = (i) =>
  action(
    'term:' + i,
    '',
    'help',
    'explain',
    `aria-label="Penjelasan ${definitions[i][0]}" title="${definitions[i][0]}"`,
  );
const lot = (id) => action('pass:' + id, id, '', 'lotlink', `aria-label="Buka paspor ${id}"`);
const tag = (s, variant = '') => `<span class="tag ${variant}">${s}</span>`;
const labelIcon = (name, c = '') => `<span class="glyph ${c}">${icon(name, 21)}</span>`;
const stat = (k, v) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`;
const row = (k, v) => `<div class="pair"><span>${k}</span><b>${v}</b></div>`;
const notice = (s, warning = false) =>
  `<div class="notice ${warning ? 'warning' : ''}">${icon(warning ? 'bad' : 'info', 18)}<div>${s}</div></div>`;
const dot = (c) => `<i class="dot" style="background:${c}"></i>`;
const head = (h, sub = '', act = '') =>
  `<div class="head"><div><h2>${h}</h2>${sub ? '<p>' + sub + '</p>' : ''}</div>${act}</div>`;
function calculate() {
  const { d, q, t, e } = config;
  ok = eligible(rows, q);
  cap = sum(ok, 'stok_kg');
  p = optimize(ok, d, t, e);
  base = plan(ok, d, t);
  near = plan(ok, d, t, 'km_pp');
  events = p ? p.items.map((r) => ({ id: r.id, w: r.x, g: r.mutu_persen })) : [];
  draft = null;
  receipt = null;
  edited = false;
  metric = 'biaya';
  filter = 'semua';
  search = '';
}
function toast(s) {
  clearTimeout(toastTimer);
  $('toast').innerHTML = icon('good', 18) + esc(s);
  $('toast').hidden = false;
  toastTimer = setTimeout(() => ($('toast').hidden = true), 3200);
}
function modal(title, body, cls = '') {
  const m = $('modal');
  m.className = cls;
  m.innerHTML = `<div class="modhead"><h2 id="dialogtitle">${title}</h2>${action('close', '', 'close', 'plain', 'aria-label="Tutup"')}</div><div class="modbody">${body}</div>`;
  if (!m.open) m.showModal();
  m.scrollTop = 0;
  m.querySelector('button').focus({ preventScroll: true });
}
function confirmChange(fn, reason, force = false) {
  if (!force && !edited && !receipt && !draft) {
    fn();
    return;
  }
  callback = fn;
  modal(
    'Ganti data simulasi?',
    `<p>${reason} Isian yang belum disimpan dan catatan penerimaan saat ini akan dihapus. Unduh CSV dulu jika catatan masih diperlukan.</p><div class="actions">${action('close', 'Batal')}${action('confirm', 'Lanjutkan', '', 'btn primary')}</div>`,
    'compact',
  );
}
function setScenario(i, to = route) {
  const use = () => {
    rows = rowsCopy();
    config = { ...scenarios[i] };
    calculate();
    go(to, true);
    toast('Skenario aktif · ' + config.label);
  };
  confirmChange(
    use,
    'Skenario menggunakan delapan penawaran asli.',
    !scenarios.some((v) => v.label === config.label),
  );
}
function nav(id, mini = false) {
  return jump(
    id,
    icon(id, mini ? 21 : 19) + '<span>' + (mini ? navname[id] || pages[id] : pages[id]) + '</span>',
    'navitem',
    route === id ? 'aria-current="page"' : '',
  );
}
function shell() {
  const keys = Object.keys(pages);
  $('sidebar').innerHTML = `
 <a href="#dasbor" class="brand"><img alt="" src="assets/mark.svg"><span>Circu<span>Link</span></span></a>
 <nav aria-label="Utama"><div class="navcap">Ruang kerja</div>${keys
   .slice(0, 4)
   .map((k) => nav(k))
   .join('')}
 <div class="navcap">Bantuan</div>${keys
   .slice(4)
   .map((k) => nav(k))
   .join('')}</nav>
 <div class="bottom">${action('reset', 'Atur ulang simulasi', 'undo', 'navitem reset')}
 <div class="team"><strong>CV</strong><span>CUVAVE<small>Tim pengembang</small></span></div></div>`;
  $('mobile').innerHTML = keys
    .slice(0, 5)
    .map((k) => nav(k, true))
    .join('');
  $('top').innerHTML = `<div class="barwrap">
 <div class="identity"><a class="mobbrand" href="#dasbor" aria-label="Dasbor CircuLink"><img src="assets/mark.svg" alt=""></a><h1>${pages[route]}</h1></div>
 <div class="tools">${action('about', '<i></i>Mode simulasi', '', 'mode')}${action('tour:0', '', 'help', 'plain quick', 'aria-label="Buka panduan singkat" title="Panduan singkat"')}
 ${action('downloads', '<span>Ekspor CSV</span>', 'download', 'btn export', 'aria-label="Ekspor CSV"')}</div></div>`;
  document.title = pages[route] + ' · CircuLink PET';
}
function go(id, replace = false) {
  if (replace || route === id) {
    history.replaceState(null, '', '#' + id);
    render();
  } else location.hash = id;
}
function render() {
  const hash = location.hash.slice(1);
  if (hash === 'content') {
    $('content').focus();
    return;
  }
  route = Object.hasOwn(pages, hash) ? hash : 'dasbor';
  if ($('modal').open) $('modal').close();
  shell();
  $('view').innerHTML = {
    dasbor: dashboard,
    rencana: planning,
    lot: stockView,
    terima: arrival,
    panduan: guide,
    istilah: glossary,
  }[route]();
  if (route === 'rencana' && draft) markDraft();
  if (route !== 'rencana' && draft)
    $('view').insertAdjacentHTML(
      'afterbegin',
      notice(
        'Isian perencanaan belum dihitung. Data masih mengikuti rencana sebelumnya. ' +
          jump('rencana', 'Kembali ke isian', 'textlink'),
        true,
      ),
    );
  if (route === 'lot') renderStock();
  window.scrollTo(0, 0);
  $('content').focus({ preventScroll: true });
}
function scenarioButton() {
  return action('scenarios', esc(config.label) + icon('down', 16), 'filter', 'btn select');
}
function difference() {
  const diff = base.total - p.total;
  return diff ? rp(Math.abs(diff)) + (diff > 0 ? ' lebih hemat' : ' lebih mahal') : 'Biaya sama';
}
function metricCard(ic, color, label, value, sub, target) {
  return jump(
    target,
    `<div class="cardlabel">${labelIcon(ic, color)}<span>${label}</span></div><strong>${value}</strong><small>${sub}</small>`,
    'card kpi',
  );
}
function dashboard() {
  const { d, q } = config;
  return `
 <section class="hero">
  <div class="hero-text"><div class="over">${icon('leaf', 17)} Ekonomi sirkular</div>
  <h2>Rencanakan pasokan PET</h2>
  <p>Pilih lot botol plastik bening sesuai kebutuhan, bandingkan total biaya, lalu periksa berat saat kiriman tiba.</p>
  <div class="buttons">${jump('rencana', 'Mulai simulasi ' + icon('right', 18), 'btn lime')}${action('tour:0', 'Panduan singkat', 'play', 'ghost')}</div></div>
  <img src="assets/pet.svg" alt="" class="art">
 </section>
 ${head('Ringkasan pengadaan', '', scenarioButton())}
 <div class="kpis">
 ${metricCard('lot', '', 'Target pesanan', kg(d), 'Mutu minimum ' + q + '%', 'rencana')}
 ${metricCard('stack', 'blue', 'Stok layak', kg(cap), ok.length + ' dari ' + rows.length + ' lot memenuhi syarat', 'lot')}
 ${metricCard('cost', 'violet', 'Estimasi biaya', p ? rp(p.total) : '—', p ? 'Bahan dan angkutan' : 'Belum ada rencana', 'rencana')}
 ${metricCard('route', 'orange', 'Jarak tempuh', p ? n(p.km) + ' km' : '—', p ? p.items.length + ' perjalanan pulang-pergi' : 'Belum ada rencana', 'rencana')}</div>
 ${p ? `<div class="dashgrid"><section class="panel" id="compare">${compare()}</section>${allocation()}</div>` : shortage()}
 <section class="panel flow">${head('Coba alur pengadaan', 'Ikuti satu pesanan dari pemilihan lot sampai pemeriksaan berat.', jump('panduan', 'Lihat panduan ' + icon('right', 16), 'link'))}
 <div class="three">${[
   ['lot', 'Kenali persediaan', 'Lihat mengapa satu lot bisa dipilih atau ditolak.'],
   ['rencana', 'Susun rencana', 'Tentukan berat, mutu, dan tarif perjalanan.'],
   [
     'terima',
     'Periksa kiriman',
     receipt
       ? 'Lihat hasil timbang dan sisa kebutuhan.'
       : 'Coba contoh kiriman yang kurang dari pesanan.',
   ],
 ]
   .map(([k, t, s], i) =>
     jump(
       k,
       '<b>0' +
         (i + 1) +
         '</b><span><strong>' +
         t +
         '</strong><small>' +
         s +
         '</small></span>' +
         icon('next', 16),
       'step',
     ),
   )
   .join('')}</div></section>
 ${receipt ? receiptResult() : ''}`;
}
function shortage() {
  return `<section class="panel empty">${labelIcon('bad', 'orange')}<h2>Pasokan kurang ${kg(config.d - cap)}</h2><p>Hanya ${kg(cap)} dari ${ok.length} lot yang memenuhi syarat. Pesanan ${kg(config.d)} harus terpenuhi seluruhnya sebelum rencana bisa dibuat.</p><div class="buttons">${jump('rencana', 'Sesuaikan pesanan', 'btn primary')}${jump('lot', 'Periksa lot', 'btn')}</div></section>`;
}
function compare() {
  const cost = metric === 'biaya',
    list = [
      ['CircuLink', p],
      ['Harga terendah', base],
      ['Jarak terdekat', near],
    ],
    key = cost ? 'total' : 'km';
  const peak = Math.max(...list.map(([, o]) => o[key]));
  const txt = cost
    ? difference() + ' dibanding membeli bahan termurah lebih dulu.'
    : (base.km === p.km
        ? 'Jarak sama'
        : n(Math.abs(base.km - p.km)) + ' km lebih ' + (base.km > p.km ? 'pendek' : 'jauh')) +
      ' dibanding memilih berdasarkan harga bahan.';
  const buttons =
    '<div class="switch">' +
    ['biaya', 'jarak']
      .map((k, i) =>
        action(
          'metric:' + k,
          i ? 'Jarak' : 'Biaya',
          '',
          'chip',
          'aria-pressed="' + (metric === k) + '"',
        ),
      )
      .join('') +
    '</div>';
  return (
    head('Perbandingan strategi', '', buttons) +
    `<div class="chart">${list
      .map(
        ([label, o], i) => `
  <button data-act="strategy:${i}" class="barline" aria-label="Rincian ${label}"><span>${label} ${icon('next', 13)}</span><b>${cost ? rp(o.total) : o.km + ' km'}</b>
  <span class="track"><span style="width:${(o[key] * 100) / peak}%"></span></span></button>`,
      )
      .join('')}</div>
  <div class="insight">${icon('chart', 17)}<span>${txt}</span></div>`
  );
}
function allocation() {
  let pos = 0;
  const fills = p.items
    .map((a, i) => {
      const from = pos;
      pos += (a.x * 100) / config.d;
      return palette[i] + ' ' + from + '% ' + pos + '%';
    })
    .join(',');
  return `<section class="panel allocation">${head('Alokasi lot ' + info(1), '', jump('lot', 'Semua lot ' + icon('next', 16), 'link'))}
 <div class="split"><div class="ring" style="background:conic-gradient(${fills})"><span><b>${n(config.d)}</b>kg</span></div>
 <div class="legend">${p.items.map((a, i) => action('pass:' + a.id, dot(palette[i]) + '<span>' + a.id + '</span><b>' + kg(a.x) + '</b>' + icon('next', 14), '', 'legendline')).join('')}</div></div>
 <div class="allocfoot">${receipt ? jump('terima', 'Diterima ' + kg(receipt.accepted) + ' · Lihat hasil ' + icon('right', 16), 'link') : jump('terima', 'Periksa penerimaan ' + icon('right', 16), 'link')}</div></section>`;
}

function input(id, label, val, min, max, unit = '', help = '', step = 1, aria = '') {
  return `<label class="inputlabel" for="${id}">${label}</label>
 <div class="inputbox"><input type="number" id="${id}" value="${esc(val)}" min="${min}" max="${max}" step="${step}" required ${aria ? 'aria-label="' + aria + '"' : ''}>${unit ? '<span>' + unit + '</span>' : ''}</div>
 ${help ? '<small class="hint">' + help + '</small>' : ''}`;
}
function planning() {
  const { d, q, t, e } = draft || config;
  return `
 ${head('Rencana pengadaan', 'Tentukan kebutuhan pembeli. CircuLink akan membandingkan kombinasi lot yang memenuhi syarat.', scenarioButton())}
 <div class="planlayout"><form id="params" class="panel">
 ${head('Kebutuhan pembeli', '', action('defaults', 'Atur ulang', 'undo', 'link'))}
 <div class="fields">
 <div>${input('qty', 'Berat pesanan', d, 1, 100000, 'kg', 'Masukkan jumlah yang ingin dibeli dalam kilogram utuh.')}</div>
 <div>${input('pur', 'Mutu minimum ' + info(2), q, 0, 100, '%', 'Setiap lot harus memenuhi batas ini setelah margin dikurangi.')}</div>
 <div>${input('rate', 'Tarif angkut ' + info(5), t, 0, 1000000, 'Rp/km', 'Satu perjalanan pulang-pergi untuk setiap lot.')}</div>
 <fieldset><legend>Toleransi biaya ${info(6)}</legend><div class="choices">${[0, 2, 5].map((v) => `<label><input type="radio" name="eps" value="${v}" ${Number(e) === v ? 'checked' : ''}><span>${v}%</span></label>`).join('')}</div>
 <small class="hint">Pilih 0% untuk biaya minimum. Toleransi lebih besar memberi ruang untuk perjalanan lebih pendek.</small></fieldset></div>
 <button class="btn primary wide" id="calc">Hitung rencana ${icon('right', 17)}</button></form>
 <div class="stack" id="planout" aria-live="polite">
 ${
   p
     ? `<section class="panel tally">
 <span>Estimasi biaya total</span><strong>${rp(p.total)}</strong><p>${p.items.length} lot · ${kg(config.d)} · ${p.km} km PP</p>
 <div class="stats">${stat('Bahan', rp(p.material))}${stat('Angkut', rp(p.angkut))}${stat('Batas biaya', rp(p.cap))}</div></section>
 <section class="panel pick">${head('Lot yang dipilih', 'Buka kode lot untuk melihat paspor material.', action('strategy:0', 'Rincian', '', 'link'))}
 ${p.items.map((a, i) => `<div class="chosen">${dot(palette[i])}${lot(a.id)}<span>${kg(a.x)} × ${rp(a.harga_rp_kg)}/kg</span><b>${rp(a.x * a.harga_rp_kg)}</b></div>`).join('')}
 <div class="buttons">${action('example', 'Coba selisih timbang', 'test', 'btn', 'id="demo"')}${jump('terima', (receipt ? 'Lihat hasil' : 'Catat penerimaan') + ' ' + icon('right', 16), 'btn primary', 'id="receive"')}</div></section>
 <section class="panel" id="compare">${compare()}</section>`
     : shortage()
 }
 </div></div>
 ${head('Persediaan pemasok', 'Pilih kode untuk memeriksa mutu, bukti, dan riwayat lot.', jump('lot', 'Kelola lot ' + icon('right', 17), 'btn'))}
 <div class="panel stockpanel">${stockTable(rows)}</div>`;
}
function readDraft() {
  const v = {
    d: $('qty').value,
    q: $('pur').value,
    t: $('rate').value,
    e: document.querySelector('[name=eps]:checked').value,
  };
  return Object.keys(v).some((k) => v[k] !== String(config[k])) ? v : null;
}
function markDraft() {
  const pane = $('planout');
  if (draft) {
    if (!$('stale'))
      pane.insertAdjacentHTML(
        'afterbegin',
        '<div id="stale">' +
          notice(
            'Isian berubah. Tekan <b>Hitung rencana</b> untuk memakai nilai baru, atau ' +
              action('discard', 'batalkan perubahan', '', 'textlink') +
              '.',
            true,
          ) +
          '</div>',
      );
    for (const el of pane.children) if (el.id !== 'stale') el.inert = true;
  } else {
    $('stale')?.remove();
    for (const el of pane.children) el.inert = false;
  }
}
function submitPlan() {
  const v = readDraft();
  const update = () => {
    if (v) {
      config = { d: +v.d, q: +v.q, t: +v.t, e: +v.e, label: 'Pesanan khusus' };
      calculate();
    }
    render();
    toast(p ? 'Rencana dihitung · ' + rp(p.total) : 'Stok yang memenuhi syarat belum cukup');
    if (innerWidth < 1000) $('planout').scrollIntoView({ block: 'start' });
  };
  if (v && (edited || receipt)) confirmChange(update, 'Parameter baru akan mengganti rencana aktif.');
  else update();
}
function state(r) {
  const selected = p?.items.find((x) => x.id === r.id);
  if (!r.bukti) return ['gagal', 'Bukti belum ada', 'amber'];
  if (r.mutu_persen - r.margin_poin < config.q) return ['gagal', 'Mutu kurang', 'amber'];
  return selected ? ['pilih', 'Dipilih · ' + kg(selected.x), ''] : ['layak', 'Layak', 'muted'];
}
function stockView() {
  return `${head('Persediaan botol PET', 'Satu lot adalah satu kelompok bahan dengan kode unik. Pilih kode untuk membuka paspornya.', action('edit', 'Ubah penawaran', 'edit', 'btn primary', 'id="edit"'))}
 <div class="stocksummary panel">${stat('Total stok', kg(sum(rows, 'stok_kg')))}${stat('Stok layak', kg(cap))}${stat('Mutu minimum', config.q + '%')}${stat('Lot dipilih', (p?.items.length || 0) + ' dari ' + rows.length)}</div>
 <section class="panel stockpanel">
 <div class="filters"><label class="search">${icon('search', 17)}<input id="query" placeholder="Cari kode lot" aria-label="Cari kode lot" type="search" value="${esc(search)}"></label>
 <div class="switch">${[
   ['semua', 'Semua'],
   ['pilih', 'Dipilih'],
   ['layak', 'Layak'],
   ['gagal', 'Terkendala'],
 ]
   .map(([k, t]) => action('filter:' + k, t, '', 'chip', 'aria-pressed="' + (filter === k) + '"'))
   .join('')}</div></div>
 <div id="list"></div></section>
 ${notice('<b>Syarat pemilihan</b><br>Setiap lot memerlukan bukti mutu. Kurangi mutu penawaran dengan margin untuk memperoleh batas bawah. Lot yang mencapai ' + config.q + '% masuk dalam pilihan, tetapi hanya sebagian yang mungkin diperlukan.')}
 <div class="actions">${action('term:3', 'Apa itu margin?', 'help', 'link')}${jump('rencana', 'Susun rencana ' + icon('right', 17), 'btn primary')}</div>`;
}
function renderStock() {
  const filtered = rows.filter(
    (r) =>
      r.id.toLowerCase().includes(search.toLowerCase().trim()) &&
      (filter === 'semua' || state(r)[0] === filter || (filter === 'layak' && state(r)[0] === 'pilih')),
  );
  $('list').innerHTML = filtered.length
    ? stockTable(filtered)
    : '<div class="empty"><h3>Tidak ada lot yang cocok</h3><p>Coba kode lain atau tampilkan semua lot.</p>' +
      action('clear', 'Hapus filter') +
      '</div>';
}
function stockTable(data) {
  const headers = [
    'Kode lot',
    'Stok',
    'Harga/kg',
    'Jarak PP',
    'Mutu',
    'Margin',
    'Batas bawah',
    'Status',
  ];
  return `<table class="stock"><thead><tr>${headers.map((h, i) => '<th scope="col">' + h + ([3, 5, 6].includes(i) ? info({ 3: 5, 5: 3, 6: 4 }[i]) : '') + '</th>').join('')}</tr></thead><tbody>
 ${data
   .map((r) => {
     const [, s, c] = state(r);
     return (
       '<tr>' +
       [
         lot(r.id),
         kg(r.stok_kg),
         rp(r.harga_rp_kg),
         r.km_pp + ' km',
         r.mutu_persen + '%',
         r.margin_poin + ' poin',
         r.mutu_persen - r.margin_poin + '%',
         tag(s, c),
       ]
         .map((v, i) => '<td data-title="' + headers[i] + '">' + v + '</td>')
         .join('') +
       '</tr>'
     );
   })
   .join('')}
 </tbody></table>`;
}
function passport(id) {
  const r = rows.find((r) => r.id === id),
    a = p?.items.find((v) => v.id === id),
    rec = receipt?.records.find((v) => v.id === id),
    extra = receipt?.extra?.items.find((v) => v.id === id);
  const [, s, c] = state(r);
  const why = !r.bukti
    ? 'Dokumen mutu belum tersedia. Lot ini dikeluarkan sebelum biaya dihitung.'
    : r.mutu_persen - r.margin_poin < config.q
      ? 'Batas bawah ' +
        (r.mutu_persen - r.margin_poin) +
        '% kurang dari syarat ' +
        config.q +
        '%. Harga murah tidak menggugurkan syarat mutu.'
      : a
        ? 'Lot ini dipakai sebanyak ' +
          kg(a.x) +
          '. Nilai bahan ' +
          rp(a.x * r.harga_rp_kg) +
          ' dan ongkos perjalanan ' +
          rp(r.km_pp * config.t) +
          '.'
        : !p
          ? 'Lot ini layak, tetapi total stok layak belum cukup untuk memenuhi seluruh pesanan.'
          : 'Lot ini layak. Kombinasi yang dipilih sudah mencukupi tanpa lot ini.';
  modal(
    'Paspor material',
    `<div class="passport"><img src="data:image/png;base64,${codes[id]}" alt="QR simulasi ${id}"><div><h3>${id}</h3><p>Botol PET bening · Unit ${id.slice(-2)}</p>${tag(s, c)}</div></div>
 <p>Kode QR hanya berisi identitas lot simulasi.</p><div class="why">${why}</div>
 ${row('Bukti mutu', r.bukti ? 'Ada (simulasi)' : 'Belum tersedia')}
 ${row('Mutu − margin', r.mutu_persen + '% − ' + r.margin_poin + ' poin = ' + (r.mutu_persen - r.margin_poin) + '%')}
 ${row('Syarat pembeli', config.q + '%')}${row('Stok awal', kg(r.stok_kg))}${row('Harga dan jarak PP', rp(r.harga_rp_kg) + '/kg · ' + r.km_pp + ' km')}${row('Dipesan', kg(a?.x || 0))}${row('Belum dialokasikan', kg(r.stok_kg - (a?.x || 0)))}
 ${rec ? '<h3>Pemeriksaan saat tiba</h3>' + row('Tiba dan mutu uji', kg(rec.timbang) + ' · ' + n(rec.mutu) + '%') + row('Diterima', kg(rec.terima)) + row('Ditahan', kg(rec.tahan)) + row('Selisih timbang', kg(rec.selisih)) : notice(extra ? 'Cadangan ' + kg(extra.x) + ' masih berupa usulan.' : 'Belum ada hasil penerimaan untuk lot ini.')}
 <div class="actions">${action('edit:' + id, 'Ubah lot', 'edit')}${action('close', 'Tutup', '', 'btn primary')}</div>`,
  );
}
const fields = [
  ['stok_kg', 'Stok', 'kg', 1, 100000],
  ['harga_rp_kg', 'Harga per kg', 'Rp', 1, 1000000],
  ['km_pp', 'Jarak PP', 'km', 1, 5000],
  ['mutu_persen', 'Mutu', '%', 0, 100],
  ['margin_poin', 'Margin', 'poin', 0, 100],
];
function editStock(id) {
  const data = id ? rows.filter((r) => r.id === id) : rows;
  modal(
    'Ubah penawaran',
    `<p>Ubah satu atau beberapa lot untuk melihat pengaruhnya pada rencana aktif. Margin tidak boleh melebihi mutu.</p>
 <form id="offers">${data
   .map(
     (r) => `<fieldset class="editrow" data-id="${r.id}"><legend>${r.id}</legend>
 ${fields.map(([k, l, u, min, max]) => '<div>' + input(k + r.id, l, r[k], min, max, u, '', 1, l + ' ' + r.id) + '</div>').join('')}
 <label class="checkbox"><input type="checkbox" id="doc${r.id}" ${r.bukti ? 'checked' : ''}>Bukti mutu</label></fieldset>`,
   )
   .join('')}
 <div class="actions pin">${action('close', 'Batal')}<button class="btn primary">Terapkan dan hitung ulang</button></div></form>`,
    id ? '' : 'wide-modal',
  );
}
function submitStock() {
  const copy = rows.map((a) => ({ ...a }));
  for (const set of document.querySelectorAll('.editrow')) {
    const id = set.dataset.id,
      r = copy.find((v) => v.id === id);
    fields.forEach(([k]) => (r[k] = +$(k + id).value));
    if (r.margin_poin > r.mutu_persen) {
      const el = $('margin_poin' + id);
      el.setCustomValidity('Margin tidak boleh melebihi mutu penawaran.');
      el.reportValidity();
      return;
    }
    r.bukti = +$('doc' + id).checked;
  }
  $('modal').close();
  if (JSON.stringify(rows) === JSON.stringify(copy)) return;
  confirmChange(() => {
    rows = copy;
    config.label = 'Penawaran khusus';
    calculate();
    render();
    toast('Penawaran diperbarui. Rencana dihitung ulang.');
  }, 'Mengubah penawaran akan menghitung ulang pesanan.');
}

function arrival() {
  if (!p)
    return (
      head('Pemeriksaan penerimaan', 'Buat rencana yang dapat dipenuhi sebelum mencatat kiriman.') +
      shortage()
    );
  return `${head('Periksa kiriman', 'Masukkan hasil timbang dan mutu saat bahan tiba. Angka awal mengikuti pesanan.', action('example', 'Coba selisih timbang', 'test', 'btn', 'id="miss"'))}
 <section class="panel">
 ${head('Hasil timbang per lot ' + info(1), 'Pesanan ' + kg(config.d) + ' · Mutu minimum ' + config.q + '%', jump('rencana', 'Lihat rencana ' + icon('next', 16), 'link'))}
 <form id="dock">
 ${p.items
   .map((r, i) => {
     const a = receipt?.records[i];
     return `<div class="weightrow">
 <div>${lot(r.id)}<small>Pesanan ${kg(r.x)}</small></div>
 <div>${input('w' + i, 'Berat tiba', events[i].w, 0, r.x, 'kg', '', 1, 'Tiba ' + r.id)}</div>
 <div>${input('g' + i, 'Mutu uji', events[i].g, 0, 100, '%', '', 0.1, 'Mutu ' + r.id)}</div>
 <div class="outval">${stat('Diterima', a ? kg(a.terima) : '—')}${stat('Ditahan', a ? kg(a.tahan) : '—')}</div></div>`;
   })
   .join('')}
 <div class="actions">${action('asplanned', 'Isi sesuai pesanan', 'undo', 'link')}<button class="btn primary">${icon('check', 18)}Periksa dan hitung kekurangan</button></div></form></section>
 <div id="check" aria-live="polite">${receipt ? receiptResult() : arrivalHint()}</div>`;
}
function arrivalHint() {
  return notice(
    'Jika mutu uji di bawah ' +
      config.q +
      '%, seluruh berat yang tiba dari lot itu ditahan untuk diperiksa. Tekan <b>Periksa dan hitung kekurangan</b> untuk memperbarui hasil.',
  );
}
function receiptResult() {
  const { accepted, held, missing, gap, extra } = receipt;
  return `<section class="results" id="result">
 <div class="panel tally"><div class="head"><h2>Hasil penerimaan</h2>${action('csv:dock', 'Unduh catatan CSV', 'download', 'link')}</div>
 <div class="stats">${stat('Diterima', kg(accepted))}${stat('Ditahan ' + info(9), kg(held))}${stat('Selisih timbang ' + info(10), kg(missing))}${stat('Kekurangan', kg(gap))}</div>
 <div class="meter" aria-hidden="true">${[accepted, held, missing].map((v, i) => '<span style="width:' + (100 * v) / config.d + '%;background:' + ['#c4f477', '#ffbd6e', '#c2d8d4'][i] + '"></span>').join('')}</div>
 <p>${kg(accepted)} lolos pemeriksaan dari ${kg(config.d)} yang dipesan. Kekurangan mencakup bahan yang ditahan dan yang belum tiba.</p></div>
 ${
   gap
     ? `<section class="panel">${head('Usulan cadangan ' + info(11), 'Hanya lot di luar pesanan awal yang dipertimbangkan.')}
 ${
   extra
     ? `${extra.items.map((a) => '<div class="chosen">' + lot(a.id) + '<span>' + kg(a.x) + ' × ' + rp(a.harga_rp_kg) + '/kg</span><b>' + rp(a.harga_rp_kg * a.x) + '</b></div>').join('')}
 ${row('Ongkos angkut · ' + extra.km + ' km', rp(extra.angkut))}${row('Estimasi tambahan', rp(extra.total))}
 ${notice('Cadangan ' + kg(gap) + ' masih berupa usulan. Berat yang diterima tetap <b>' + kg(accepted) + '</b> sampai ada kiriman baru yang lolos pemeriksaan.')}`
     : notice(
         'Stok cadangan yang memenuhi syarat tidak mencukupi. Periksa ketersediaan lot lain sebelum membuat pesanan baru.',
         true,
       )
 }</section>`
     : notice('<b>Pesanan terpenuhi.</b> Semua bahan lolos pemeriksaan. Tidak perlu mencari cadangan.')
 }</section>`;
}
function check(preview = false) {
  const data = events.map((v) => ({ id: v.id, w: +v.w, g: +v.g }));
  receipt = reconcile(rows, p, config.q, config.t, config.e, data);
  edited = false;
  go('terima', true);
  if (innerWidth < 760 || p.items.length > 3) $('result').scrollIntoView({ block: 'start' });
  toast(preview ? 'Contoh selisih ' + kg(receipt.missing) + ' diterapkan' : 'Hasil timbang diperiksa');
}
function sample(miss) {
  const apply = () => {
    events = p.items.map((v, i) => ({
      id: v.id,
      w: miss && !i ? Math.max(0, v.x - 40) : v.x,
      g: v.mutu_persen,
    }));
    edited = false;
    receipt = null;
    if (miss) check(true);
    else {
      go('terima', true);
      toast('Berat dan mutu mengikuti pesanan');
    }
  };
  if (edited || receipt) {
    callback = apply;
    modal(
      'Ganti isian penerimaan?',
      `<p>Contoh ini akan mengganti semua berat dan mutu uji yang sudah diisi. Rencana dan persediaan tetap sama.</p><div class="actions">${action('close', 'Batal')}${action('confirm', 'Gunakan contoh', '', 'btn primary')}</div>`,
      'compact',
    );
  } else apply();
}
const lessons = [
  [
    'lot',
    'Apa yang disebut lot?',
    'Satu lot adalah satu kelompok bahan dengan kode yang bisa dilacak. Di Persediaan lot, pilih PET-04. Mutu 95% dikurangi margin 3 poin menjadi 92%. Pada batas awal 95%, lot itu tersisih meski murah.',
    'Buka persediaan',
  ],
  [
    'rencana',
    'Bagaimana memilih pasokan?',
    'Di Perencanaan, isi berat 1.000 kg, mutu 95%, tarif Rp5.000/km, dan toleransi 0%. Tekan Hitung rencana. Dengan data awal, PET-01 dan PET-03 terpilih dengan total Rp3.730.000.',
    'Buka perencanaan',
  ],
  [
    'terima',
    'Bagaimana jika kiriman kurang?',
    'Di Penerimaan, tekan Coba selisih timbang. Pada pesanan awal, PET-01 hanya tiba 360 kg dari 400 kg. Bersama 600 kg dari PET-03, bahan yang diterima mencapai 960 kg.',
    'Buka penerimaan',
  ],
  [
    'dasbor',
    'Apa yang perlu dilaporkan?',
    'Pengganti 40 kg dari PET-08 masih berupa usulan senilai Rp190.000. Catat 960 kg sebagai penerimaan. Pilih Unduh catatan CSV untuk menyimpan hasil pemeriksaan sebelum memuat ulang halaman.',
    'Ke dasbor',
  ],
];
function tour(i) {
  const [id, title, body, label] = lessons[i];
  modal(
    'Panduan singkat',
    `<div class="tour"><div class="steps">${lessons.map((v, j) => '<i class="' + (j <= i ? 'done' : '') + '"></i>').join('')}</div>
 <div class="over">${icon(id)} Langkah ${i + 1} dari 4</div><h3>${title}</h3><p>${body}</p>
 ${jump(id, label + ' ' + icon('right', 16), 'link')}</div>
 <div class="actions">${i ? action('tour:' + (i - 1), 'Kembali', 'back', 'link') : action('close', 'Tutup', '', 'link')}
 ${i === 3 ? action('guided', 'Coba contoh 1.000 kg', 'play', 'btn primary') : action('tour:' + (i + 1), 'Lanjut ' + icon('right', 16), '', 'btn primary')}</div>`,
    'compact',
  );
}
function guide() {
  return (
    head(
      'Cara menggunakan CircuLink',
      'Ikuti contoh ini untuk memahami keputusan pembeli dan petugas timbang.',
      action('guided', 'Coba contoh 1.000 kg', 'play', 'btn primary'),
    ) +
    `<div class="guidegrid"><section class="panel lessons">${lessons.map(([id, h, s, l], i) => `<article><b>${i + 1}</b><div><h3>${h}</h3><p>${s}</p>${jump(id, l + ' ' + icon('right', 16), 'link')}</div></article>`).join('')}</section>
 <div class="stack"><aside class="panel">${head('Percobaan lain', 'Gunakan delapan lot contoh untuk mencoba kasus berikut.')}
 ${scenarios
   .slice(1)
   .map((s, i) =>
     action(
       'try:' + (i + 1),
       '<span><b>' + s.label + '</b><small>' + s.why + '</small></span>' + icon('next', 18),
       '',
       'option',
     ),
   )
   .join('')}</aside>
 <aside class="panel"><h3>Kenali istilahnya</h3><p>Apa bedanya margin, mutu minimum, dan selisih timbang?</p>${jump('istilah', 'Buka glosarium ' + icon('right', 16), 'link')}</aside>
 <aside class="panel"><h3>Tentang simulasi</h3><p>Semua lot dan transaksi adalah contoh. Tidak ada pesanan yang dikirim. Unduh CSV sebelum menutup atau memuat ulang halaman.</p>${action('reset', 'Atur ulang simulasi', 'undo', 'link')}</aside></div></div>`
  );
}
function glossary() {
  return (
    head(
      'Glosarium',
      'Pilih istilah untuk menampilkan arti dan contoh penggunaannya.',
      jump('panduan', icon('back', 16) + ' Panduan', 'btn'),
    ) +
    `<section class="panel glossary"><label class="search">${icon('search', 18)}<input type="search" id="termsearch" placeholder="Cari, misalnya margin" aria-label="Cari istilah"></label>
 ${definitions.map(([t, s], i) => `<details ${i === 1 ? 'open' : ''}><summary>${t} ${icon('down', 17)}</summary><p>${s}</p></details>`).join('')}<p id="none" hidden>Istilah belum ditemukan. Coba kata lain.</p></section>`
  );
}
function strategy(i) {
  const obj = [p, base, near][i],
    title = ['CircuLink', 'Harga terendah', 'Jarak terdekat'][i];
  const s = [
    'Cari biaya total minimum. Dari pilihan dalam batas biaya, ambil jarak terpendek. Jika jarak sama, pilih biaya terendah.',
    'Ambil bahan dengan harga per kilogram terendah terlebih dahulu. Biaya angkut tetap dibayar.',
    'Pilih lokasi terdekat lebih dahulu, lalu lanjutkan sampai pesanan terpenuhi.',
  ][i];
  modal(
    title,
    `<p>${s}</p>${obj.items.map((r) => row(r.id + ' · ' + kg(r.x) + ' · ' + r.km_pp + ' km', rp(r.x * r.harga_rp_kg))).join('')}${row('Total bahan', rp(obj.material))}${row('Angkut · ' + obj.km + ' km × ' + rp(config.t), rp(obj.angkut))}${row('Total rencana', rp(obj.total))}${!i ? notice('Biaya minimum ' + rp(p.min) + '. Toleransi ' + config.e + '% memberi batas ' + rp(p.cap) + '.') : ''}<div class="actions">${action('close', 'Tutup', '', 'btn primary')}</div>`,
  );
}
function download(type) {
  const first = type === 'plan';
  if (first ? !p : !receipt) return;
  const data = first
    ? [
        [
          'lot',
          'pesan_kg',
          'harga_rp_kg',
          'km_pp',
          'mutu_bawah_pct',
          'tarif_rp_km',
          'biaya_rp',
          'mutu_min',
          'toleransi_pct',
        ],
        ...p.items.map((v) => [
          v.id,
          v.x,
          v.harga_rp_kg,
          v.km_pp,
          v.mutu_persen - v.margin_poin,
          config.t,
          v.x * v.harga_rp_kg + v.km_pp * config.t,
          config.q,
          config.e,
        ]),
      ]
    : [
        [
          'lot',
          'pesan_kg',
          'timbang_kg',
          'mutu_uji_pct',
          'terima_kg',
          'tahan_kg',
          'selisih_kg',
          'status',
        ],
        ...receipt.records.map((v) => [
          v.id,
          v.pesan,
          v.timbang,
          v.mutu,
          v.terima,
          v.tahan,
          v.selisih,
          'diperiksa',
        ]),
        ...(receipt.extra?.items || []).map((v) => [v.id, v.x, '', '', '', '', '', 'usulan_pengganti']),
      ];
  const url = URL.createObjectURL(
    new Blob([data.map((v) => v.join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = 'CircuLink-simulasi-' + (first ? 'rencana' : 'penerimaan') + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  $('modal').close();
}
function downloads() {
  modal(
    'Ekspor CSV',
    `<p>Unduh tabel untuk dibuka di Excel. Gunakan pemisah koma saat mengimpor.</p>
 ${draft ? notice('Parameter baru belum dihitung. Berkas mengikuti rencana aktif terakhir.', true) : ''}
 ${action('csv:plan', '<span><b>Unduh rencana CSV</b><small>' + (p ? kg(config.d) + ' · ' + rp(p.total) : 'Belum ada rencana yang layak') + '</small></span>' + icon('download', 18), '', 'option', p ? '' : 'disabled')}
 ${action('csv:dock', '<span><b>Unduh catatan CSV</b><small>' + (receipt ? kg(receipt.accepted) + ' diterima · ' + kg(receipt.gap) + ' kurang' : 'Periksa kiriman terlebih dahulu') + '</small></span>' + icon('download', 18), '', 'option', receipt ? '' : 'disabled')}
 ${!receipt ? jump(p ? 'terima' : 'rencana', (p ? 'Periksa penerimaan' : 'Sesuaikan rencana') + ' ' + icon('next', 16), 'link') : ''}`,
    'compact',
  );
}

document.addEventListener('click', (ev) => {
  const link = ev.target.closest('a[href^="#"]');
  if (link) {
    if ($('modal').open) $('modal').close();
    if (link.hash === '#' + route) {
      ev.preventDefault();
      render();
    }
    return;
  }
  const b = ev.target.closest('[data-act]');
  if (!b) return;
  const [act, arg] = b.dataset.act.split(':');
  switch (act) {
    case 'close':
      $('modal').close();
      break;
    case 'confirm':
      $('modal').close();
      callback?.();
      callback = null;
      break;
    case 'downloads':
      downloads();
      break;
    case 'csv':
      download(arg);
      break;
    case 'pass':
      passport(arg);
      break;
    case 'edit':
      editStock(arg);
      break;
    case 'example':
      sample(true);
      break;
    case 'asplanned':
      sample(false);
      break;
    case 'discard':
      draft = null;
      render();
      break;
    case 'reset':
      $('modal').close();
      confirmChange(
        () => {
          config = { ...scenarios[0] };
          rows = rowsCopy();
          calculate();
          go('dasbor', true);
          toast('Simulasi awal dipulihkan');
        },
        'Semua penawaran dan parameter kembali ke contoh 1.000 kg.',
        true,
      );
      break;
    case 'tour':
      tour(+arg);
      break;
    case 'defaults':
      setScenario(0, 'rencana');
      break;
    case 'guided':
      $('modal').close();
      setScenario(0, 'rencana');
      break;
    case 'metric':
      metric = arg;
      $('compare').innerHTML = compare();
      $('compare').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      break;
    case 'strategy':
      strategy(+arg);
      break;
    case 'clear':
      search = '';
      $('query').value = '';
      filter = 'semua';
      renderStock();
      syncFilter();
      break;
    case 'filter':
      filter = arg;
      renderStock();
      syncFilter();
      break;
    case 'term':
      modal(
        definitions[arg][0],
        '<p>' +
          definitions[arg][1] +
          '</p>' +
          jump('istilah', 'Semua istilah ' + icon('right', 16), 'link'),
        'compact',
      );
      break;
    case 'about':
      modal(
        'Mode simulasi',
        '<p>CircuLink adalah purwarupa tim CUVAVE. Delapan lot botol PET bening, bukti mutu, dan seluruh transaksi di sini merupakan contoh. Tidak ada pesanan yang dikirim ke pemasok.</p><p>Data hanya tersimpan selama halaman terbuka. Ekspor CSV sebelum memuat ulang.</p>' +
          jump('panduan', 'Pelajari cara kerja ' + icon('right', 16), 'link'),
        'compact',
      );
      break;
    case 'scenarios':
      modal(
        'Pilih skenario',
        '<p>Setiap skenario memakai delapan penawaran awal. Pilih satu untuk menghitung ulang rencana.</p>' +
          scenarios
            .map((s, i) =>
              action(
                'preset:' + i,
                '<span><b>' +
                  s.label +
                  '</b><small>' +
                  s.why +
                  '</small></span>' +
                  icon(s.label === config.label ? 'check' : 'next', 18),
                '',
                'option',
              ),
            )
            .join(''),
        'compact',
      );
      break;
    case 'preset':
      $('modal').close();
      setScenario(+arg);
      break;
    case 'try':
      setScenario(+arg, 'rencana');
      break;
  }
});
function syncFilter() {
  document
    .querySelectorAll('[data-act^="filter:"]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.act === 'filter:' + filter));
}
document.addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (ev.target.id === 'params') submitPlan();
  if (ev.target.id === 'offers') submitStock();
  if (ev.target.id === 'dock') check();
});
document.addEventListener(
  'invalid',
  (ev) => {
    const el = ev.target;
    if (!el.matches('input[type=number]')) return;
    if (el.validationMessage.startsWith('Margin tidak boleh')) return;
    el.setCustomValidity('');
    if (el.validity.valueMissing || el.validity.badInput)
      el.setCustomValidity('Masukkan angka yang valid.');
    else if (el.validity.rangeOverflow || el.validity.rangeUnderflow)
      el.setCustomValidity('Masukkan nilai antara ' + el.min + ' dan ' + n(el.max) + '.');
    else if (el.validity.stepMismatch)
      el.setCustomValidity(
        el.step === '0.1' ? 'Gunakan maksimal satu angka desimal.' : 'Gunakan bilangan bulat.',
      );
  },
  true,
);
document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.matches('input')) el.setCustomValidity('');
  if (el.closest('#params')) {
    draft = readDraft();
    markDraft();
  }
  if (el.closest('#offers'))
    el.closest('.editrow').querySelector('[id^="margin_poin"]').setCustomValidity('');
  if (el.closest('#dock')) {
    edited = true;
    receipt = null;
    events = p.items.map((a, i) => ({ id: a.id, w: $('w' + i).value, g: $('g' + i).value }));
    document.querySelectorAll('.outval b').forEach((v) => (v.textContent = '—'));
    $('check').innerHTML = arrivalHint();
  }
  if (el.id === 'query') {
    search = el.value;
    renderStock();
  }
  if (el.id === 'termsearch') {
    const query = el.value.trim().toLowerCase();
    let count = 0;
    document.querySelectorAll('details').forEach((d) => {
      d.hidden = !d.textContent.toLowerCase().includes(query);
      if (!d.hidden) {
        d.open = !!query;
        count++;
      }
    });
    $('none').hidden = !!count;
  }
});
$('modal').addEventListener('click', (e) => {
  if (e.target === $('modal')) {
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      e.target.close();
  }
});
window.addEventListener('hashchange', render);
calculate();
render();
