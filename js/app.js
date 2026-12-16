/* Titik awal: navigasi, tema, render, PWA */
(function (FT) {
  const TABS = [['home', 'home', 'Beranda'], ['transactions', 'receipt_long', 'Transaksi'], ['calculator', 'calculate', 'Kalkulator'],
    ['reports', 'bar_chart', 'Laporan'], ['settings', 'settings', 'Pengaturan']];
  const nav = document.getElementById('nav'), view = document.getElementById('view');
  const panes = {}, scroll = {};
  const dark = window.matchMedia('(prefers-color-scheme: dark)');

  function applyLook() {
    const { theme, font } = FT.store.prefs;
    const isDark = theme === 'dark' || (theme === 'system' && dark.matches);
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    document.querySelector('meta[name=theme-color]').content = isDark ? '#111418' : '#f5f6f8';
    const known = FT.FONTS.some((f) => f[0] && f[0] === font);
    if (known) document.documentElement.style.setProperty('--font', `${font}, system-ui, sans-serif`);
    else document.documentElement.style.removeProperty('--font');
  }

  FT.render = () => {
    const top = view.scrollTop;
    FT.pages[FT.current](panes[FT.current]);
    view.scrollTop = top;
  };

  FT.go = (tab) => {
    if (FT.current) { scroll[FT.current] = view.scrollTop; panes[FT.current].hidden = true; }
    FT.current = tab;
    panes[tab].hidden = false;
    nav.querySelectorAll('button').forEach((b) => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    FT.render();
    view.scrollTop = scroll[tab] || 0;
  };

  FT.store.load();
  nav.innerHTML = TABS.map(([id, icon, label]) => `<button data-tab="${id}"><span class="pill">${FT.icon(icon)}</span><span class="ellipsis">${label}</span></button>`).join('');
  nav.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) FT.go(b.dataset.tab); });
  TABS.forEach(([id]) => {
    const pane = document.createElement('section');
    pane.hidden = true;
    if (id === 'calculator') pane.style.height = '100%';
    view.appendChild(pane);
    panes[id] = pane;
    FT.actions(pane, FT.pages[`${id}Actions`]);
  });

  let shown = FT.store.sheetId();
  function redraw() {
    const switched = shown !== FT.store.sheetId();
    shown = FT.store.sheetId();
    if (switched) { FT.resetFilter(); Object.keys(scroll).forEach((k) => delete scroll[k]); }
    applyLook();
    FT.render();
    FT.refreshLayers();
    if (switched) view.scrollTop = 0;
  }
  FT.store.onChange(redraw);
  const reload = () => { FT.store.load(); redraw(); };
  window.addEventListener('storage', reload); // sinkron antar tab
  dark.addEventListener('change', applyLook);
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    // Tidak merender ulang saat mengetik (keyboard HP mengubah ukuran layar).
    resizeTimer = setTimeout(() => { if (!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) FT.render(); }, 150);
  });
  // Segarkan tanggal/sapaan saat aplikasi dibuka lagi
  document.addEventListener('visibilitychange', () => { if (!document.hidden) FT.render(); });

  applyLook();
  FT.go('home');
  if (FT.store.broken) FT.toast('Data tersimpan rusak. Restore backup atau hapus data di Pengaturan.');

  const splash = document.getElementById('splash');
  setTimeout(() => { splash.classList.add('hide'); setTimeout(() => splash.remove(), 400); }, 1200);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})(window.FT);
