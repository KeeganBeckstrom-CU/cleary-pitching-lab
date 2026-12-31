// ---------- Tabs: one view open at a time; links and #hashes open the view that holds their target
(function () {
  const root = document.querySelector('.hm');
  if (!root) return;
  const views = () => [...root.querySelectorAll('.hm-view')];
  const tabs = () => [...root.querySelectorAll('.hm-tab[data-view]')];
  const shown = () => (views().find((v) => !v.hidden) || {}).id;
  let printing = false;

  // opts: keepScroll, push (add a Back stop), params (filters to change at the same time)
  function open(id, opts) {
    const o = opts || {}, vs = views();
    if (!vs.some((v) => v.id === id)) return;
    vs.forEach((v) => { v.hidden = v.id !== id; });
    tabs().forEach((t) => {
      const on = t.dataset.view === id || (id === 'v-deep' && t.dataset.view === 'v-staff');
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    dash.nav({ params: o.params, hash: id, push: o.push });
    window.labPanels.apply();
    if (!o.keepScroll) window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // open whatever page (and section of it) holds the target, then scroll there
  function go(hash, opts) {
    const o0 = opts || {}; let o = o0, id = decodeURIComponent((hash || '').replace(/^#/, ''));
    if (id === 'v-hector') { id = 'v-deep'; o = Object.assign({}, o0, { params: Object.assign({ pitcher: 'Montilla, H.' }, o0.params) }); }   // old links to his separate page
    if (!id) return false;
    const el = document.getElementById(id);
    if (!el || !root.contains(el)) return false;
    const view = el.classList.contains('hm-view') ? el : el.closest('.hm-view');
    if (!view) return false;
    for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    open(view.id, { keepScroll: el !== view, push: o.push, params: Object.assign({}, window.labPanels.paramsFor(el), o.params) });
    if (el !== view) requestAnimationFrame(() => requestAnimationFrame(() => {
      el.scrollIntoView({ block: 'start', behavior: 'instant' });
      if (el.matches('.hm-key > div')) window.labFlash(el);
    }));
    return true;
  }
  window.labGo = go;

  root.addEventListener('click', (ev) => {
    const tab = ev.target.closest('.hm-tab[data-view]');
    if (tab) { open(tab.dataset.view, { push: true }); return; }
    const a = ev.target.closest('a[href^="#"]');
    if (a && go(a.getAttribute('href'), { push: true })) ev.preventDefault();
  });

  // Back / Forward, and a hand-edited address
  window.addEventListener('popstate', () => {
    const id = decodeURIComponent(location.hash.slice(1)) || 'v-staff';
    if (id === shown()) { window.labPanels.apply(); dash.refresh(); } else go(id);
  });
  window.addEventListener('hashchange', () => { if (location.hash.slice(1) !== shown()) go(location.hash); });
  const first = location.hash;
  if (!go(location.hash)) open('v-staff', { keepScroll: true });
  // a link straight to a section: the tables above it fill in after loading, so line it up again
  if (first && !(document.getElementById(decodeURIComponent(first.slice(1))) || root).matches('.hm, .hm-view')) {
    document.addEventListener('lab:rendered', () => setTimeout(() => go(first), 60), { once: true });
  }

  // print every tab, each starting on a new page (the dugout-cards button prints only the cards)
  let before = null, folds = [];
  window.addEventListener('beforeprint', () => {
    if (printing || document.body.classList.contains('print-cards') || document.body.classList.contains('print-osr')) return;
    printing = true;
    before = views().map((v) => [v, v.hidden]);
    views().forEach((v) => { v.hidden = false; v.classList.add('hm-print'); });
    folds = [...root.querySelectorAll('details:not([open])')]; folds.forEach((d) => { d.open = true; });
  });
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('print-cards');
    if (!printing) return;
    printing = false;
    folds.forEach((d) => { d.open = false; });
    (before || []).forEach(([v, h]) => { v.hidden = h; v.classList.remove('hm-print'); });
  });
})();
