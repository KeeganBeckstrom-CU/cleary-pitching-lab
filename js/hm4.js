// ---------- Tabs: one view open at a time; links and #hashes open the view that holds their target
(function () {
  const root = document.querySelector('.hm');
  if (!root) return;
  const views = () => [...root.querySelectorAll('.hm-view')];
  const tabs = () => [...root.querySelectorAll('.hm-tab[data-view]')];
  let printing = false;

  function open(id, opts) {
    const vs = views();
    if (!vs.some((v) => v.id === id)) return;
    vs.forEach((v) => { v.hidden = v.id !== id; });
    tabs().forEach((t) => {
      const on = t.dataset.view === id || (id === 'v-hector' && t.dataset.view === 'v-staff');
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.classList.toggle('on', on);
    });
    dash.setLink(id);
    if (!opts || !opts.keepScroll) window.scrollTo({ top: 0 });
  }

  function go(hash) {
    const id = decodeURIComponent((hash || '').replace(/^#/, ''));
    if (!id) return false;
    const el = document.getElementById(id);
    if (!el || !root.contains(el)) return false;
    const view = el.classList.contains('hm-view') ? el : el.closest('.hm-view');
    if (view) open(view.id, { keepScroll: el !== view });
    requestAnimationFrame(() => requestAnimationFrame(() => { if (el !== view) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); else window.scrollTo(0, 0); }));
    return true;
  }

  root.addEventListener('click', (ev) => {
    const tab = ev.target.closest('.hm-tab[data-view]');
    if (tab) { open(tab.dataset.view); return; }
    const a = ev.target.closest('a[href^="#"]');
    if (a && go(a.getAttribute('href'))) ev.preventDefault();
  });

  root.addEventListener('keydown', (ev) => {
    const tab = ev.target.closest('.hm-tab[data-view]');
    if (!tab || (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft')) return;
    const ts = tabs(), i = ts.indexOf(tab), n = ts[(i + (ev.key === 'ArrowRight' ? 1 : ts.length - 1)) % ts.length];
    n.focus(); open(n.dataset.view);
  });

  window.addEventListener('hashchange', () => go(location.hash));
  if (!go(location.hash)) open('v-staff', { keepScroll: true });

  // print every tab, each starting on a new page (the dugout-cards button prints only the cards)
  let before = null;
  window.addEventListener('beforeprint', () => {
    if (printing || document.body.classList.contains('print-cards')) return;
    printing = true;
    before = views().map((v) => [v, v.hidden]);
    views().forEach((v) => { v.hidden = false; v.classList.add('hm-print'); });
  });
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('print-cards');
    if (!printing) return;
    printing = false;
    (before || []).forEach(([v, h]) => { v.hidden = h; v.classList.remove('hm-print'); });
  });
})();
