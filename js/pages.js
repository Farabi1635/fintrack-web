/* ===== transaction-form.js ===== */
/* Form tambah / edit transaksi */
(function (FT) {
  FT.openTxForm = ({ type, id, amount }) => {
    const tx = id != null ? FT.store.transaction(id) : null;
    if (tx) type = tx.type;
    const inc = type === 'income', tone = inc ? 'income' : 'expense';
    const start = tx ? tx.amount : amount;
    let catId = tx ? tx.category_id : null;
    const sheetId = FT.store.sheetId();

    const screen = FT.screen(`${tx ? 'Edit' : 'Tambah'} ${inc ? 'Pemasukan' : 'Pengeluaran'}`, {
      extra: tx ? `<button class="icon-btn" data-act="del" aria-label="Hapus">${FT.icon('delete_outline')}</button>` : '',
    });
    screen.body.innerHTML = `<form novalidate>
      <label class="label" for="f-amount" style="margin-top:0">Nominal</label>
      <div class="field"><span class="muted">${FT.esc(FT.currency.label)}</span>
        <input id="f-amount" class="${tone}" inputmode="numeric" autocomplete="off" placeholder="0" value="${start ? FT.digits(start) : ''}" style="font-size:26px;font-weight:800"></div>
      <p class="error" id="e-amount" hidden>Masukkan nominal lebih dari 0</p>
      <span class="label">Kategori</span>
      <div class="chips wrap">${FT.store.categories(type).map((c) =>
        `<button type="button" class="chip" data-act="cat" data-id="${Number(c.id)}" aria-pressed="${c.id === catId}">${FT.catIcon(c.icon)}${FT.esc(c.name)}</button>`).join('')}</div>
      <p class="error" id="e-cat" hidden>Pilih kategori</p>
      <label class="label" for="f-date">Tanggal</label>
      <div class="field">${FT.icon('calendar_today')}<input id="f-date" type="date" min="2000-01-01" max="2100-12-31" value="${FT.esc(tx ? tx.transaction_date : FT.key(FT.today()))}"></div>
      <p class="muted" id="f-datetext" style="font-size:12.5px;margin-top:6px"></p>
      <label class="label" for="f-note">Catatan (opsional)</label>
      <div class="field"><textarea id="f-note" rows="2" maxlength="120" placeholder="Tulis catatan...">${FT.esc(tx ? tx.note : '')}</textarea></div>
      <button class="btn ${tone}-bg gap">${tx ? 'Simpan Perubahan' : 'Simpan'}</button></form>`;

    const $ = (s) => screen.body.querySelector(s);
    FT.bindAmountInput($('#f-amount'));
    const showDate = () => { $('#f-datetext').textContent = FT.isKey($('#f-date').value) ? FT.dateLong($('#f-date').value) : ''; };
    $('#f-date').addEventListener('input', showDate);
    showDate();

    FT.actions(screen.el, {
      cat: (el) => {
        catId = Number(el.dataset.id);
        screen.body.querySelectorAll('[data-act=cat]').forEach((b) => b.setAttribute('aria-pressed', b === el));
        $('#e-cat').hidden = true;
      },
      del: async () => {
        if (!(await FT.confirm('Hapus transaksi?', 'Saldo akan diperbarui otomatis.'))) return;
        if (FT.store.sheetId() !== sheetId) return FT.toast('Halaman sudah berubah. Buka ulang form ini.');
        if (FT.attempt(() => FT.store.deleteTx(tx.id))) { screen.close(); FT.toast('Transaksi dihapus'); }
      },
    });
    $('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const value = FT.parseAmount($('#f-amount').value), date = $('#f-date').value;
      $('#e-amount').hidden = value > 0;
      $('#e-cat').hidden = catId != null;
      if (!FT.isKey(date)) return FT.toast('Isi tanggal yang valid');
      if (value <= 0 || catId == null) return;
      if (FT.store.sheetId() !== sheetId) return FT.toast('Halaman sudah berubah. Buka ulang form ini.');
      const now = FT.nowIso();
      const saved = FT.attempt(() => FT.store.saveTx({
        id: tx ? tx.id : undefined, type, amount: value, category_id: catId, transaction_date: date,
        note: $('#f-note').value.trim(), created_at: tx ? tx.created_at : now, updated_at: now,
      }));
      if (saved) { screen.close(); FT.toast(tx ? 'Transaksi diperbarui' : 'Transaksi berhasil disimpan'); }
    });
    if (!tx && !amount) $('#f-amount').focus();
  };
})(window.FT);

/* ===== dashboard.js ===== */
/* Beranda */
(function (FT) {
  FT.pages = FT.pages || {};
  const PERIODS = [['day', 'Hari'], ['week', 'Minggu'], ['month', 'Bulan'], ['year', 'Tahun']];
  const THIS = { day: 'hari ini', week: 'minggu ini', month: 'bulan ini', year: 'tahun ini' };
  const greeting = () => { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };

  FT.pages.home = (root) => {
    const s = FT.store, { hide, period } = s.prefs;
    const txs = s.transactions(), balance = FT.balance(s.initialBalance(), txs);
    const [a, b] = FT.periodRange(period), inPeriod = FT.inRange(txs, FT.key(a), FT.key(b));
    const money = (n, dots) => FT.esc(hide ? `${FT.currency.label} ${dots}` : FT.money(n));
    const stat = (type, label, icon) => `<div class="card"><span class="badge small ${type}">${FT.icon(icon)}</span>
      <div class="muted" style="font-size:12px;margin-top:10px">${label} ${THIS[period]}</div>
      <div class="stat-value ${type}">${money(FT.sum(inPeriod, type), '••••')}</div></div>`;

    root.innerHTML = `<div class="page">
      <header class="row"><img src="assets/logo.svg" alt="" width="44" height="44">
        <div class="grow"><div class="muted">${greeting()},</div><div class="ellipsis" style="font-size:22px;font-weight:800">${FT.esc(s.userName())}</div></div></header>
      <div class="card gap" style="padding:20px"><div class="row"><span class="muted grow ellipsis">Total saldo${s.sheets().length > 1 ? ` · ${FT.esc(s.sheetName())}` : ''}</span>
        <button class="icon-btn muted" data-act="hide" aria-label="${hide ? 'Tampilkan saldo' : 'Sembunyikan saldo'}">${FT.icon(hide ? 'visibility_off' : 'visibility')}</button></div>
        <div class="balance ${balance < 0 ? 'expense' : ''}">${money(balance, '••••••••')}</div></div>
      <div class="chips gap">${FT.chips('period', PERIODS, period)}</div>
      <div class="grid-2 gap-s">${stat('income', 'Pemasukan', 'south_west')}${stat('expense', 'Pengeluaran', 'north_east')}</div>
      <div class="card gap"><div class="row"><span class="bold grow">Grafik keuangan</span>
        <span class="legend"><span><i class="dot income"></i>Masuk</span><span><i class="dot expense"></i>Keluar</span></span></div>
        <div class="chart-scroll" id="home-chart"></div></div>
      <div class="grid-2 gap">
        <button class="btn income-bg" data-act="add" data-type="income">${FT.icon('add')}Pemasukan</button>
        <button class="btn expense-bg" data-act="add" data-type="expense">${FT.icon('remove')}Pengeluaran</button></div>
      <div class="row" style="margin-top:22px"><h3 class="grow" style="font-size:17px">Transaksi terbaru</h3>
        <button class="btn text" data-act="all">Lihat semua</button></div>
      <div class="stack">${txs.length ? txs.slice(0, 5).map((t) => FT.txCard(t, { showDate: true })).join('')
        : '<div class="card empty">Belum ada transaksi. Mulai catat pemasukan atau pengeluaran pertama Anda.</div>'}</div></div>`;
    FT.barChart(root.querySelector('#home-chart'), FT.dashboardBuckets(txs, period));
  };

  FT.pages.homeActions = {
    hide: () => FT.store.setPref('hide', !FT.store.prefs.hide),
    period: (el) => FT.store.setPref('period', el.dataset.value),
    add: (el) => FT.openTxForm({ type: el.dataset.type }),
    open: (el) => FT.openTxForm({ id: Number(el.dataset.id) }),
    all: () => FT.go('transactions'),
  };
})(window.FT);

/* ===== transactions.js ===== */
/* Daftar transaksi: cari, filter, geser untuk hapus */
(function (FT) {
  const filter = { q: '', type: '', cat: '', from: '', to: '' };
  let root;
  FT.resetFilter = () => Object.assign(filter, { q: '', type: '', cat: '', from: '', to: '' });

  function list() {
    const q = filter.q.toLowerCase();
    return FT.store.transactions().filter((t) => {
      if (filter.type && t.type !== filter.type) return false;
      if (filter.cat && t.category_id !== Number(filter.cat)) return false;
      if (filter.from && t.transaction_date < filter.from) return false;
      if (filter.to && t.transaction_date > filter.to) return false;
      const c = FT.store.category(t.category_id);
      return !q || (t.note || '').toLowerCase().includes(q) || !!(c && c.name.toLowerCase().includes(q));
    });
  }

  function renderList() {
    let last = '';
    const html = list().map((t) => {
      const head = t.transaction_date !== last ? `<div class="day-head"><span>${FT.esc(FT.dateLong((last = t.transaction_date)))}</span></div>` : '';
      return `${head}<div class="swipe" data-id="${Number(t.id)}"><div class="swipe-bg">${FT.icon('delete')}</div>${FT.txCard(t)}</div>`;
    }).join('');
    root.querySelector('#tx-list').innerHTML = html
      || `<div class="empty">${FT.store.transactions().length ? 'Tidak ada transaksi yang cocok' : 'Belum ada transaksi'}</div>`;
  }

  function renderFilters() {
    const cats = FT.store.categories(filter.type);
    if (!cats.some((c) => c.id === Number(filter.cat))) filter.cat = '';
    const range = filter.from ? `${FT.dateShort(filter.from)} - ${FT.dateShort(filter.to)}` : 'Tanggal';
    root.querySelector('#tx-chips').innerHTML = FT.chips('type', [['', 'Semua'], ['income', 'Pemasukan'], ['expense', 'Pengeluaran']], filter.type)
      + `<button class="chip" data-act="range" aria-pressed="${!!filter.from}">${FT.icon('date_range')}${FT.esc(range)}</button>`
      + (filter.from ? `<button class="icon-btn" data-act="clear" aria-label="Hapus filter tanggal">${FT.icon('close')}</button>` : '');
    root.querySelector('#tx-cat').innerHTML = '<option value="">Semua kategori</option>' + cats.map((c) =>
      `<option value="${Number(c.id)}" ${Number(filter.cat) === c.id ? 'selected' : ''}>${FT.esc(c.name)}${filter.type ? '' : c.type === 'income' ? ' (masuk)' : ' (keluar)'}</option>`).join('');
  }
  const refresh = () => { renderFilters(); renderList(); };

  const askDelete = async (id) => {
    if (await FT.confirm('Hapus transaksi?', 'Saldo akan diperbarui otomatis.')) {
      if (FT.attempt(() => FT.store.deleteTx(id))) FT.toast('Transaksi dihapus');
      return true;
    }
    return false;
  };

  function bindSwipe(box) {
    let drag = null, swiped = false;
    const reset = (d) => { d.card.style.transform = ''; d.wrap.classList.remove('active'); };
    box.addEventListener('pointerdown', (e) => {
      const wrap = e.target.closest('.swipe');
      swiped = false;
      if (wrap) drag = { wrap, card: wrap.querySelector('.card'), x: e.clientX, y: e.clientY, dx: 0, on: false };
    });
    box.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) {
        if (Math.abs(dy) > 10) drag = null;
        else if (dx < -10) { drag.on = true; drag.wrap.classList.add('active'); drag.card.setPointerCapture(e.pointerId); }
        return;
      }
      drag.dx = Math.min(0, dx);
      drag.card.style.transform = `translateX(${drag.dx}px)`;
    });
    const end = async (e) => {
      const d = drag;
      drag = null;
      if (!d || !d.on) return;
      swiped = true;
      if (e.type === 'pointerup' && -d.dx > d.wrap.offsetWidth * 0.35) await askDelete(Number(d.wrap.dataset.id));
      reset(d);
    };
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
    box.addEventListener('click', (e) => { if (swiped) { e.stopPropagation(); swiped = false; } }, true);
  }

  FT.pages.transactions = (el) => {
    if (el.querySelector('#tx-list')) { root = el; el.querySelector('#tx-q').value = filter.q; return refresh(); } // pertahankan fokus kotak cari
    root = el;
    el.innerHTML = `<div class="page"><h1 class="page-title">Transaksi</h1>
      <div class="field">${FT.icon('search')}<input id="tx-q" type="search" placeholder="Cari kategori atau catatan" aria-label="Cari" value="${FT.esc(filter.q)}"></div>
      <div class="chips gap-s" id="tx-chips"></div>
      <div class="field gap-s">${FT.icon('category')}<select id="tx-cat" aria-label="Kategori"></select></div>
      <div class="stack" id="tx-list"></div></div>`;
    el.querySelector('#tx-q').addEventListener('input', (e) => { filter.q = e.target.value; renderList(); });
    el.querySelector('#tx-cat').addEventListener('change', (e) => { filter.cat = e.target.value; renderList(); });
    bindSwipe(el.querySelector('#tx-list'));
    refresh();
  };

  FT.pages.transactionsActions = {
    open: (el) => FT.openTxForm({ id: Number(el.dataset.id) }),
    type: (el) => { filter.type = el.dataset.value; filter.cat = ''; refresh(); },
    clear: () => { filter.from = filter.to = ''; refresh(); },
    range: () => FT.pickRange(filter.from, filter.to, (from, to) => { filter.from = from; filter.to = to; refresh(); }),
  };

  /** Sheet pemilih rentang tanggal (dipakai juga oleh laporan). */
  FT.pickRange = (from, to, done) => {
    const today = FT.key(FT.today());
    const sheet = FT.sheet(`<h3>Pilih rentang tanggal</h3><form>
      <label class="label" for="r-from" style="margin-top:0">Dari</label><div class="field"><input id="r-from" type="date" required min="2000-01-01" max="2100-12-31" value="${FT.esc(from || today)}"></div>
      <label class="label" for="r-to">Sampai</label><div class="field"><input id="r-to" type="date" required min="2000-01-01" max="2100-12-31" value="${FT.esc(to || today)}"></div>
      <button class="btn gap">Terapkan</button></form>`);
    sheet.el.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      let a = sheet.el.querySelector('#r-from').value, b = sheet.el.querySelector('#r-to').value;
      if (!FT.isKey(a) || !FT.isKey(b)) return FT.toast('Isi tanggal yang valid');
      if (a > b) [a, b] = [b, a];
      sheet.close();
      done(a, b);
    });
  };
})(window.FT);

/* ===== calculator.js ===== */
/* Kalkulator */
(function (FT) {
  const KEYS = ['C', '⌫', '%', '/', '7', '8', '9', '*', '4', '5', '6', '-', '1', '2', '3', '+', '000', '0', '.', '='];
  const LABEL = { '/': '÷', '*': '×', '-': '−', '.': ',' };
  const isOp = (k) => k.length === 1 && '+-*/'.includes(k);
  const calc = { expr: '', done: false, prev: '' };
  let root;

  const lastNum = () => (calc.expr.match(/\d+\.?\d*$/) || [''])[0];
  const plain = (v) => {
    if (v === null || Math.abs(v) >= 1e15) return null;
    if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v) || 0);
    return v.toFixed(8).replace(/0+$/, '').replace(/\.$/, '');
  };
  const pretty = (raw) => (raw || '0')
    .replace(/\d+\.?\d*/g, (m) => { const [i, d] = m.split('.'); const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return d === undefined ? g : `${g},${d}`; })
    .replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−');
  const amount = () => { const v = FT.evaluate(calc.expr); const n = v === null ? 0 : Math.round(v); return n >= 1 && n < 1e12 ? n : null; };

  function press(k) {
    if (k === 'C') Object.assign(calc, { expr: '', prev: '', done: false });
    else if (k === '⌫') Object.assign(calc, { expr: calc.expr.slice(0, -1), prev: '', done: false });
    else if (k === '=') {
      const t = plain(FT.evaluate(calc.expr));
      if (t !== null) Object.assign(calc, { prev: calc.expr, expr: t, done: true });
    } else {
      if (calc.done) {
        if (!isOp(k) && k !== '%') calc.expr = '';
        calc.done = false;
        calc.prev = '';
      }
      const e = calc.expr, n = lastNum();
      if (isOp(k)) {
        if (!e) calc.expr = k === '-' ? '-' : '';
        else if (e !== '-') calc.expr = isOp(e.slice(-1)) ? e.slice(0, -1) + k : e + k;
      } else if (e.length >= 40) return;
      else if (k === '%') { if (/[0-9%]$/.test(e)) calc.expr += '%'; }
      else if (e.endsWith('%')) return;
      else if (k === '.') { if (!n.includes('.')) calc.expr += n ? '.' : '0.'; }
      else if (k === '000') { if (n && n !== '0') calc.expr += '000'; }
      else calc.expr = n === '0' ? e.slice(0, -1) + k : e + k;
    }
    update();
  }

  const fit = (el, size) => {
    el.style.fontSize = `${size}px`;
    const max = el.parentElement.clientWidth - 32;
    if (el.scrollWidth > max) el.style.fontSize = `${Math.floor((size * max) / el.scrollWidth)}px`;
  };

  function update() {
    const preview = !calc.done && /[+\-*/%]/.test(calc.expr.replace(/^-/, '')) ? plain(FT.evaluate(calc.expr)) : null;
    const small = root.querySelector('.calc-small'), big = root.querySelector('.calc-big');
    small.textContent = calc.done ? `${pretty(calc.prev)} =` : preview !== null ? pretty(calc.expr) : ' ';
    big.textContent = pretty(calc.done || preview === null ? calc.expr : preview);
    fit(small, 16);
    fit(big, 44);
    root.querySelectorAll('[data-act=toTx]').forEach((b) => { b.disabled = amount() === null; });
  }

  FT.pages.calculator = (el) => {
    root = el;
    el.innerHTML = `<div class="calc"><h1 class="page-title">Kalkulator</h1>
      <div class="card calc-screen" aria-live="polite"><div class="calc-small"></div><div class="calc-big"></div></div>
      <div class="grid-2">
        <button class="btn income-bg" style="min-height:46px" data-act="toTx" data-type="income">${FT.icon('add')}Pemasukan</button>
        <button class="btn expense-bg" style="min-height:46px" data-act="toTx" data-type="expense">${FT.icon('remove')}Pengeluaran</button></div>
      <div class="keys">${KEYS.map((k) => `<button class="key ${k === '=' ? 'eq' : isOp(k) ? 'op' : ['C', '⌫', '%'].includes(k) ? 'util' : ''}"
        data-act="key" data-value="${k}" aria-label="${k === '⌫' ? 'Hapus satu angka' : LABEL[k] || k}">${k === '⌫' ? FT.icon('backspace') : LABEL[k] || k}</button>`).join('')}</div></div>`;
    update();
  };

  FT.pages.calculatorActions = {
    key: (el) => press(el.dataset.value),
    toTx: (el) => { const a = amount(); if (a !== null) FT.openTxForm({ type: el.dataset.type, amount: a }); },
  };

  // Keyboard fisik (komputer)
  window.addEventListener('keydown', (e) => {
    if (FT.current !== 'calculator' || document.getElementById('layers').children.length || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter' && e.target.closest('button:not(.key)')) return;
    const k = { Enter: '=', Backspace: '⌫', Delete: 'C', ',': '.', x: '*' }[e.key] || e.key;
    if (KEYS.includes(k)) { e.preventDefault(); press(k); }
  });
})(window.FT);

/* ===== reports.js ===== */
/* Laporan per tanggal / bulan / tahun / rentang */
(function (FT) {
  const GREENS = ['#16A34A', '#22C55E', '#4ADE80', '#15803D', '#86EFAC', '#166534', '#BBF7D0', '#14532D'];
  const REDS = ['#DC2626', '#EF4444', '#F87171', '#B91C1C', '#FCA5A5', '#991B1B', '#FECACA', '#7F1D1D'];
  const state = { mode: 'month', date: FT.today(), from: '', to: '' };
  const G = 'var(--report-income)', R = 'var(--report-expense)';
  const rerender = () => FT.render();

  function span() {
    const d = state.date, y = d.getFullYear(), m = d.getMonth();
    if (state.mode === 'day') return [d, FT.addDays(d, 1)];
    if (state.mode === 'month') return [FT.date(y, m, 1), FT.date(y, m + 1, 1)];
    if (state.mode === 'year') return [FT.date(y, 0, 1), FT.date(y + 1, 0, 1)];
    return [FT.parseKey(state.from), FT.addDays(FT.parseKey(state.to), 1)];
  }
  const label = () => ({
    day: () => FT.dateLong(state.date), month: () => FT.monthYear(state.date), year: () => `Tahun ${state.date.getFullYear()}`,
    range: () => `${FT.dateShort(state.from)} - ${FT.dateShort(state.to)}`,
  })[state.mode]();
  const tag = () => ({
    day: () => FT.key(state.date), month: () => FT.key(state.date).slice(0, 7), year: () => `${state.date.getFullYear()}`,
    range: () => `${state.from}_${state.to}`,
  })[state.mode]();

  function nav() {
    if (state.mode === 'range') {
      return `<button class="card row" data-act="pick">${FT.icon('date_range')}<span class="grow bold">${FT.esc(label())}</span>${FT.icon('edit_calendar')}</button>
        <div class="chips wrap gap-s">${FT.chips('preset', [['30d', '30 hari terakhir'], ['3m', '3 bulan terakhir'], ['year', 'Tahun ini']], '')}</div>`;
    }
    return `<div class="row"><button class="icon-btn" data-act="shift" data-value="-1" aria-label="Sebelumnya">${FT.icon('chevron_left')}</button>
      <button class="grow bold" style="font-size:17px;padding:10px 0" data-act="pick">${FT.esc(label())}</button>
      <button class="icon-btn" data-act="shift" data-value="1" aria-label="Berikutnya">${FT.icon('chevron_right')}</button></div>`;
  }

  const box = (name, value, color) => `<div class="card"><div class="muted" style="font-size:12px">${name}</div>
    <div class="stat-value" style="color:${color};font-size:17px">${FT.esc(value)}</div></div>`;

  function categorySection(title, rows, total, palette) {
    if (!rows.length) return `<h3 class="section-title">${title}</h3><div class="card empty">Tidak ada data pada periode ini</div>`;
    return `<h3 class="section-title">${title}</h3><div class="stack"><div class="card">${FT.donut(rows.map(([, v], i) => [v, palette[i % palette.length]]))}</div>
      ${rows.map(([id, v], i) => {
        const c = FT.store.category(id);
        return `<div class="card row" style="gap:8px"><i class="dot" style="color:${palette[i % palette.length]}"></i>${FT.catIcon(c && c.icon)}
          <span class="grow bold">${FT.esc(c ? c.name : '-')}</span><span class="muted">${((v * 100) / total).toFixed(0)}%</span><b>${FT.esc(FT.money(v))}</b></div>`;
      }).join('')}</div>`;
  }

  FT.pages.reports = (root) => {
    const [start, end] = span(), a = FT.key(start), b = FT.key(end);
    const all = FT.store.transactions(), list = FT.inRange(all, a, b), initial = FT.store.initialBalance();
    const inc = FT.sum(list, 'income'), exp = FT.sum(list, 'expense'), net = inc - exp;
    const closing = FT.balance(initial, all, b);
    const buckets = FT.reportBuckets(list, start, end);
    const shown = list.slice(0, 200);

    let last = '';
    const rows = shown.map((t) => {
      let head = '';
      if (t.transaction_date !== last) {
        last = t.transaction_date;
        const day = list.filter((x) => x.transaction_date === last), di = FT.sum(day, 'income'), de = FT.sum(day, 'expense');
        head = `<div class="day-head"><span>${FT.esc(FT.dateLong(last))}</span>
          ${di ? `<span style="color:${G}">+${FT.esc(FT.money(di))}</span>` : ''}${de ? `<span style="color:${R}">-${FT.esc(FT.money(de))}</span>` : ''}</div>`;
      }
      return head + FT.txCard(t, { report: true });
    }).join('');

    root.innerHTML = `<div class="page"><h1 class="page-title">Laporan</h1>
      <p class="muted gap-s" style="margin:-8px 0 12px">Halaman: ${FT.esc(FT.store.sheetName())}</p>
      <div class="chips">${FT.chips('mode', [['day', 'Tanggal'], ['month', 'Bulan'], ['year', 'Tahun'], ['range', 'Rentang']], state.mode)}</div>
      <div class="gap-s">${nav()}</div>
      <div class="grid-2 gap-s">${box('Pemasukan', FT.money(inc), G)}${box('Pengeluaran', FT.money(exp), R)}
        ${box('Selisih', FT.signed(net), net >= 0 ? G : R)}${box('Jumlah transaksi', String(list.length), 'var(--text)')}</div>
      <div class="card gap-s"><div class="row"><span class="muted grow">Saldo awal periode</span><b>${FT.esc(FT.money(FT.balance(initial, all, a)))}</b></div>
        <div class="row" style="margin-top:8px"><span class="muted grow">Saldo akhir periode</span>
        <b style="font-size:18px;${closing < 0 ? `color:${R}` : ''}">${FT.esc(FT.money(closing))}</b></div></div>
      <div class="grid-2 gap"><button class="btn outline" data-act="pdf">${FT.icon('picture_as_pdf')}Ekspor PDF</button>
        <button class="btn outline" data-act="csv">${FT.icon('table_chart')}Ekspor CSV</button></div>
      <h3 class="section-title">Pemasukan vs pengeluaran per ${buckets.unit}</h3>
      <div class="card"><div class="legend"><span><i class="dot" style="color:${G}"></i>Pemasukan</span><span><i class="dot" style="color:${R}"></i>Pengeluaran</span></div>
        <div class="chart-scroll" id="report-chart"></div></div>
      ${categorySection('Pemasukan per kategori', FT.byCategory(list, 'income'), inc, GREENS)}
      ${categorySection('Pengeluaran per kategori', FT.byCategory(list, 'expense'), exp, REDS)}
      <h3 class="section-title">Daftar transaksi (${list.length})</h3>
      <div class="stack">${rows || '<div class="card empty">Tidak ada transaksi pada periode ini</div>'}</div>
      ${list.length > shown.length ? `<p class="muted gap-s">Menampilkan ${shown.length} dari ${list.length} transaksi. Ekspor PDF/CSV untuk data lengkap.</p>` : ''}</div>`;
    FT.barChart(root.querySelector('#report-chart'), buckets.list, { height: 190, minWidth: buckets.width, income: G, expense: R });
  };

  function pick() {
    const y = state.date.getFullYear();
    if (state.mode === 'range') return FT.pickRange(state.from, state.to, (a, b) => { state.from = a; state.to = b; rerender(); });
    if (state.mode === 'day') {
      const sheet = FT.sheet(`<h3>Pilih tanggal</h3><form><div class="field"><input type="date" required min="2000-01-01" max="2100-12-31" value="${FT.key(state.date)}" aria-label="Tanggal"></div><button class="btn gap">Terapkan</button></form>`);
      sheet.el.querySelector('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const v = sheet.el.querySelector('input').value;
        if (!FT.isKey(v)) return;
        state.date = FT.parseKey(v); sheet.close(); rerender();
      });
      return;
    }
    let year = y;
    const sheet = FT.sheet('');
    const body = sheet.el.querySelector('.sheet');
    const draw = () => {
      if (state.mode === 'month') {
        body.innerHTML = `<div class="row"><button class="icon-btn" data-act="prev" aria-label="Tahun sebelumnya">${FT.icon('chevron_left')}</button>
          <h3 class="grow" style="text-align:center;margin:0">${year}</h3><button class="icon-btn" data-act="next" aria-label="Tahun berikutnya">${FT.icon('chevron_right')}</button></div>
          <div class="chips wrap gap-s">${FT.chips('month', FT.MONTHS.map((m, i) => [i, m]), year === y ? state.date.getMonth() : -1)}</div>`;
      } else {
        const now = FT.today().getFullYear();
        const first = Math.min(y, now - 20), lastY = Math.max(y, now + 5);
        body.innerHTML = `<h3>Pilih tahun</h3><div class="chips wrap">${FT.chips('year', Array.from({ length: lastY - first + 1 }, (_, i) => [first + i, first + i]), y)}</div>`;
      }
    };
    draw();
    const done = (d) => { state.date = d; sheet.close(); rerender(); };
    FT.actions(sheet.el, {
      prev: () => { year--; draw(); }, next: () => { year++; draw(); },
      month: (el) => done(FT.date(year, Number(el.dataset.value), 1)),
      year: (el) => done(FT.date(Number(el.dataset.value), 0, 1)),
    });
  }

  FT.pages.reportsActions = {
    mode: (el) => {
      state.mode = el.dataset.value;
      if (state.mode === 'range' && !state.from) { state.from = FT.key(FT.addDays(FT.today(), -29)); state.to = FT.key(FT.today()); }
      rerender();
    },
    shift: (el) => {
      const n = Number(el.dataset.value), d = state.date;
      if (state.mode === 'day') state.date = FT.addDays(d, n);
      if (state.mode === 'month') state.date = FT.date(d.getFullYear(), d.getMonth() + n, 1);
      if (state.mode === 'year') state.date = FT.date(d.getFullYear() + n, 0, 1);
      rerender();
    },
    preset: (el) => {
      const t = FT.today();
      const from = { '30d': FT.addDays(t, -29), '3m': FT.date(t.getFullYear(), t.getMonth() - 2, 1), year: FT.date(t.getFullYear(), 0, 1) }[el.dataset.value];
      state.from = FT.key(from); state.to = FT.key(t); rerender();
    },
    pick,
    pdf: () => {
      try {
        const [a, b] = span();
        FT.download(`fintrack_${FT.fileName(FT.store.sheetName())}_${tag()}.pdf`, FT.toPdf(FT.key(a), FT.key(b), label()));
        FT.toast('Laporan PDF diunduh');
      } catch (e) { FT.toast(`Gagal mengekspor: ${e.message}`); }
    },
    csv: () => {
      const [a, b] = span();
      FT.download(`fintrack_${FT.fileName(FT.store.sheetName())}_${tag()}.csv`, FT.toCsv(FT.inRange(FT.store.transactions(), FT.key(a), FT.key(b))), 'text/csv;charset=utf-8');
      FT.toast('Laporan CSV diunduh');
    },
  };
})(window.FT);

/* ===== categories.js ===== */
/* Kelola kategori */
(function (FT) {
  async function edit(type, cat) {
    let icon = cat ? cat.icon : 'other', name = '';
    const ok = await FT.dialog({
      title: cat ? 'Ubah kategori' : 'Kategori baru', ok: 'Simpan',
      body: `<div class="field"><input id="c-name" maxlength="24" placeholder="Nama kategori" aria-label="Nama kategori" value="${FT.esc(cat ? cat.name : '')}"></div>
        <div class="icon-grid">${Object.keys(FT.CATEGORY_ICONS).map((k) => `<button type="button" data-act="icon" data-value="${k}" aria-label="${k}" aria-pressed="${k === icon}">${FT.catIcon(k)}</button>`).join('')}</div>`,
      setup: (el) => {
        const input = el.querySelector('#c-name');
        name = input.value;
        input.addEventListener('input', () => { name = input.value; });
        FT.actions(el, { icon: (b) => {
          icon = b.dataset.value;
          el.querySelectorAll('[data-act=icon]').forEach((x) => x.setAttribute('aria-pressed', x === b));
        } });
      },
    });
    if (ok && name.trim()) FT.attempt(() => FT.store.saveCategory({ id: cat && cat.id, name: name.trim(), type, icon }));
  }

  FT.openCategories = () => {
    let type = 'income';
    const screen = FT.screen('Kategori', { after: '<div class="tabs"></div>' });
    screen.el.appendChild(FT.h(`<button class="btn fab" data-act="new">${FT.icon('add')}Kategori</button>`));
    screen.refresh = () => {
      screen.el.querySelector('.tabs').innerHTML = [['income', 'Pemasukan'], ['expense', 'Pengeluaran']]
        .map(([v, l]) => `<button data-act="tab" data-value="${v}" aria-pressed="${v === type}">${l}</button>`).join('');
      screen.body.innerHTML = `<div class="stack">${FT.store.categories(type).map((c) => `<div class="card row" style="padding:10px 14px">
        <button class="row grow" style="text-align:left" data-act="edit" data-id="${Number(c.id)}"><span class="badge small ${type}">${FT.catIcon(c.icon)}</span><span class="grow bold">${FT.esc(c.name)}</span></button>
        ${c.is_default ? '' : `<button class="icon-btn" data-act="remove" data-id="${Number(c.id)}" aria-label="Hapus">${FT.icon('delete_outline')}</button>`}</div>`).join('')}</div>`;
    };
    FT.actions(screen.el, {
      tab: (el) => { type = el.dataset.value; screen.refresh(); },
      new: () => edit(type, null),
      edit: (el) => edit(type, FT.store.category(Number(el.dataset.id))),
      remove: async (el) => {
        const id = Number(el.dataset.id);
        if (await FT.confirm('Hapus kategori?', 'Transaksi di kategori ini akan dipindahkan ke "Lainnya".')) FT.attempt(() => FT.store.deleteCategory(id));
      },
    });
    screen.refresh();
  };
})(window.FT);

/* ===== settings.js ===== */
/* Pengaturan */
(function (FT) {
  FT.FONTS = [
    ['', 'Bawaan sistem', 'Mengikuti font perangkat'], ['Poppins', 'Poppins', 'Modern dan membulat'],
    ['Lato', 'Lato', 'Bersih dan netral'], ['Atkinson', 'Atkinson Hyperlegible', 'Sangat mudah dibaca'],
  ];
  const fontLabel = (f) => (FT.FONTS.find((x) => x[0] === f) || FT.FONTS[0])[1];

  const row = (act, icon, title, value = '', danger = false) => `<button class="list-row ${danger ? 'danger' : ''}" data-act="${act}">${FT.icon(icon)}
    <span class="grow">${title}</span>${value ? `<span class="value ellipsis">${FT.esc(value)}</span>` : ''}<span class="muted" style="display:flex">${FT.icon('chevron_right')}</span></button>`;
  const section = (title, rows) => `<h3 class="muted gap" style="font-size:13px;margin-left:4px;margin-bottom:8px">${title}</h3><div class="card list-card">${rows}</div>`;

  FT.pages.settings = (root) => {
    const s = FT.store, c = FT.currency;
    root.innerHTML = `<div class="page"><h1 class="page-title">Pengaturan</h1>
      <div class="card row"><img src="assets/logo.svg" alt="" width="56" height="56">
        <div><div style="font-size:18px;font-weight:800;letter-spacing:2px">FINTRACK</div><div class="muted" style="font-size:13px">Manage Money, Live Better.</div></div></div>
      ${FT.sheetSection()}
      ${section(`Profil &amp; Saldo · halaman ${FT.esc(s.sheetName())}`, row('name', 'person', 'Nama pengguna', s.userName()) + row('balance', 'account_balance_wallet', 'Saldo awal', FT.money(s.initialBalance())) + row('currency', 'payments', 'Mata uang', `${c.code} (${c.label})`))}
      <div class="card gap"><div class="row">${FT.icon('palette')}<b>Tampilan</b></div>
        <div class="segmented">${[['system', 'Sistem'], ['light', 'Terang'], ['dark', 'Gelap']].map(([v, l]) => `<button data-act="theme" data-value="${v}" aria-pressed="${s.prefs.theme === v}">${l}</button>`).join('')}</div></div>
      ${section('Huruf', row('font', 'text_fields', 'Jenis huruf', fontLabel(s.prefs.font)))}
      ${section('Backup &amp; Ekspor', row('backup', 'backup', 'Backup semua halaman (JSON)') + row('restore', 'restore', 'Restore data') + row('csv', 'table_chart', 'Ekspor halaman ini (CSV)'))}
      ${section('Data', row('categories', 'category', 'Kelola kategori') + row('reset', 'delete_forever', 'Hapus seluruh data', '', true))}
      ${section('Tentang', row('about', 'info', 'Informasi aplikasi', 'v2.2.0'))}
      <input type="file" id="restore-file" accept=".json,application/json" hidden></div>`;
    root.querySelector('#restore-file').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(f); });
  };

  async function restore(file) {
    try {
      const data = FT.parseBackup(await file.text());
      const all = data.sheets;
      const n = (all || [data]).reduce((sum, x) => sum + x.transactions.length, 0);
      const ok = all
        ? await FT.confirm('Ganti data dengan backup?', `Backup berisi ${all.length} halaman dan ${n} transaksi. SEMUA halaman saat ini akan DIGANTI dan tidak dapat dikembalikan.`, 'Restore')
        : await FT.confirm('Tambahkan sebagai halaman baru?', `Backup berisi ${n} transaksi. Halaman yang sudah ada tidak diubah.`, 'Tambahkan');
      if (!ok) return;
      FT.store.importAll(data);
      FT.toast(`Restore berhasil: ${n} transaksi dipulihkan`);
    } catch (e) { FT.toast(`Restore gagal: ${e.message}`); }
  }

  async function ask(title, attrs, value, setup) {
    let result = value;
    const ok = await FT.dialog({
      title, ok: 'Simpan', body: `<div class="field">${attrs.prefix || ''}<input ${attrs.input} value="${FT.esc(value)}"></div>`,
      setup: (el) => { const i = el.querySelector('input'); if (setup) setup(i); i.addEventListener('input', () => { result = i.value; }); },
    });
    return ok ? result : null;
  }

  function choose(title, note, options, selected, done) {
    const sheet = FT.sheet(`<h3>${title}</h3>${note ? `<p class="muted" style="font-size:13px;margin-bottom:8px">${note}</p>` : ''}
      ${options.map((o) => `<button class="option" data-act="pick" data-value="${FT.esc(o.value)}" style="${o.style || ''}"><span class="grow"><b style="display:block">${FT.esc(o.title)}</b>
      <span class="muted">${FT.esc(o.sub)}</span></span>${o.value === selected ? FT.icon('check') : ''}</button>`).join('')}`);
    FT.actions(sheet.el, { pick: (el) => { sheet.close(); if (el.dataset.value !== selected) done(el.dataset.value); } });
  }

  FT.pages.settingsActions = {
    name: async () => {
      const v = await ask('Nama pengguna', { input: 'maxlength="24" placeholder="Nama Anda" aria-label="Nama"' }, FT.store.userName() === 'Pengguna' ? '' : FT.store.userName());
      if (v !== null && FT.attempt(() => FT.store.setUserName(v.trim()))) FT.toast('Nama disimpan');
    },
    balance: async () => {
      const current = FT.store.initialBalance();
      const v = await ask('Saldo awal', { prefix: `<span class="muted">${FT.esc(FT.currency.label)}</span>`, input: 'inputmode="numeric" placeholder="0" aria-label="Saldo awal"' },
        current ? FT.digits(current) : '', FT.bindAmountInput);
      if (v !== null && FT.attempt(() => FT.store.setSetting('initial_balance', FT.parseAmount(v)))) FT.toast('Saldo awal disimpan');
    },
    currency: () => choose('Pilih mata uang', 'Hanya mengubah simbol dan format angka. Nominal yang sudah dicatat tidak dikonversi.',
      FT.CURRENCIES.map((c) => ({ value: c.code, title: `${c.code} - ${c.name}`, sub: c.label })), FT.currency.code,
      (code) => { if (FT.attempt(() => FT.store.setSetting('currency', code))) FT.toast(`Mata uang diubah ke ${code}`); }),
    font: () => choose('Pilih jenis huruf', '',
      FT.FONTS.map(([f, label, note]) => ({ value: f, title: label, sub: `${note}  •  ${FT.money(1250000)}  Aa Bb 0123`, style: f ? `font-family:${f}` : '' })), FT.store.prefs.font,
      (f) => { FT.store.setPref('font', f); FT.toast(`Huruf diubah ke ${fontLabel(f)}`); }),
    theme: (el) => FT.store.setPref('theme', el.dataset.value),
    backup: () => {
      if (FT.store.broken) return FT.toast('Data tersimpan rusak, tidak bisa di-backup');
      FT.download(`fintrack_backup_${FT.key(FT.today()).replace(/-/g, '')}.json`, FT.createBackup(), 'application/json');
      FT.toast('Backup diunduh');
    },
    restore: () => document.getElementById('restore-file').click(),
    csv: () => {
      const all = FT.store.transactions();
      if (!all.length) return FT.toast('Belum ada transaksi untuk diekspor');
      FT.download(`fintrack_${FT.fileName(FT.store.sheetName())}.csv`, FT.toCsv(all), 'text/csv;charset=utf-8');
      FT.toast('CSV diunduh');
    },
    categories: () => FT.openCategories(),
    reset: async () => {
      if (await FT.confirm('Hapus seluruh data?', 'Semua halaman, transaksi, kategori kustom, dan pengaturan akan dihapus permanen.', 'Hapus semua')) {
        if (FT.attempt(() => FT.store.reset())) { FT.resetFilter(); FT.toast('Seluruh data telah dihapus'); }
      }
    },
    about: () => FT.dialog({ title: 'FINTRACK 2.2.0', ok: 'Tutup', cancel: '', body: '<p>Manage Money, Live Better.</p><p class="muted gap-s">Seluruh data tersimpan lokal di browser perangkat Anda. Lakukan backup secara berkala.</p>' }),
  };
})(window.FT);

/* ===== sheets.js ===== */
/* Halaman pencatatan (seperti sheet di Excel), dikelola dari Pengaturan */
(function (FT) {
  FT.sheetSection = () => {
    const active = FT.store.sheetId();
    return `<h3 class="muted gap" style="font-size:13px;margin-left:4px;margin-bottom:8px">Halaman pencatatan</h3>
      <div class="card list-card">${FT.store.sheets().map((s) => `<div class="sheet-row">
        <button class="list-row grow" data-act="sheetOpen" data-id="${Number(s.id)}" aria-pressed="${s.id === active}">
          <span class="check">${s.id === active ? FT.icon('check') : ''}</span><span class="grow ellipsis">${FT.esc(s.name)}</span></button>
        <button class="icon-btn muted" data-act="sheetMenu" data-id="${Number(s.id)}" aria-label="Ubah halaman ${FT.esc(s.name)}">${FT.icon('edit')}</button></div>`).join('')}
        <button class="list-row" data-act="sheetAdd">${FT.icon('add')}<span class="grow">Tambah halaman</span></button></div>`;
  };

  /** Dialog nama; tetap diulang bila nama kosong atau sudah dipakai. */
  async function askName(title, ok, initial, save) {
    let name = initial;
    for (;;) {
      const yes = await FT.dialog({
        title, ok,
        body: `<div class="field"><input maxlength="30" placeholder="Contoh: Usaha, Tabungan" aria-label="Nama halaman" value="${FT.esc(name)}"></div>`,
        setup: (el) => { const i = el.querySelector('input'); i.addEventListener('input', () => { name = i.value; }); },
      });
      if (!yes) return false;
      if (FT.attempt(() => save(name))) return true;
    }
  }

  function menu(id) {
    const { name, count } = FT.store.sheets().find((s) => s.id === id);
    const sheet = FT.sheet(`<h3>${FT.esc(name)}</h3>
      <button class="option" data-act="rename">${FT.icon('edit')}Ganti nama</button>
      ${FT.store.sheets().length > 1 ? `<button class="option expense" data-act="remove">${FT.icon('delete_outline')}Hapus halaman</button>` : ''}`);
    FT.actions(sheet.el, {
      rename: () => { sheet.close(); askName('Ganti nama halaman', 'Simpan', name, (n) => FT.store.renameSheet(id, n)); },
      remove: async () => {
        sheet.close();
        if (!(await FT.confirm(`Hapus halaman "${name}"?`, `${count} transaksi di halaman ini akan dihapus permanen. Halaman lain tidak berubah.`))) return;
        if (FT.attempt(() => FT.store.deleteSheet(id))) FT.toast('Halaman dihapus');
      },
    });
  }

  Object.assign(FT.pages.settingsActions, {
    sheetOpen: (el) => {
      const id = Number(el.dataset.id);
      if (id === FT.store.sheetId()) return;
      FT.store.switchSheet(id);
      FT.toast(`Pindah ke halaman ${FT.store.sheetName()}`);
    },
    sheetMenu: (el) => menu(Number(el.dataset.id)),
    sheetAdd: async () => {
      if (await askName('Halaman baru', 'Buat', '', (n) => FT.store.addSheet(n))) FT.toast('Halaman baru dibuat dan dibuka');
    },
  });
})(window.FT);
