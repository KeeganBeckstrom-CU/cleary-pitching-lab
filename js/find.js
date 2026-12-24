// ---------- Search: jump to a player, a section of his report, a stat, an opponent or a page
(function () {
  const HIT = !!window.LAB_SOURCES, WHO = HIT ? 'hitter' : 'pitcher';
  const dlg = document.createElement('dialog');
  dlg.className = 'lab-dlg'; dlg.setAttribute('aria-label', 'Search the lab');
  dlg.innerHTML = '<div class="row"><input type="search" id="lab-q" autocomplete="off" spellcheck="false" aria-label="Search" aria-controls="lab-hits"><button type="button" class="x">Close</button></div><div id="lab-hits" role="listbox" aria-label="Results"></div>';
  document.querySelector('.hm').appendChild(dlg);
  const q = dlg.querySelector('input'), box = dlg.querySelector('#lab-hits');
  q.placeholder = HIT ? 'Try "wesley zones", "chase" or "aquinas"' : 'Try "bloink counts", "FIP" or "aquinas"';
  let items = [], hits = [], at = 0;

  function build() {
    items = [];
    const add = (type, label, kw, run, w) => items.push({ type, label, hay: (label + ' ' + kw).toLowerCase(), low: label.toLowerCase(), run, w });
    const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();
    const secs = [...document.querySelectorAll('#v-staff .lab-secs button')].map((b) => [b.dataset.p, text(b)]);
    const d = dash.data(HIT ? 'h_hitters' : 'staff_pitchers').data;
    const names = d.map((r) => r.name);
    d.forEach((r) => {
      const open = (sec) => () => window.labGo('#v-staff', { push: true, params: { [WHO]: r[WHO], sec, roster: r.group === 'Returning' ? undefined : 'all' } });
      add((HIT ? 'Hitter' : 'Pitcher') + (r.group === 'Returning' ? '' : ' · gone'), r.name, '#' + r.num, open(null), r.group === 'Returning' ? 0 : 1);
      secs.slice(1).forEach(([k, t]) => add('Report', r.name + ' · ' + t, '', open(k), 3));
      if (HIT && r.pa_off >= 10) add('Deep dive', r.name + ' · deep dive', 'extended', () => window.labGo('#v-deep', { push: true, params: { hitter: r.hitter, roster: r.group === 'Returning' ? undefined : 'all' } }), 2);
      if (!HIT && document.getElementById('v-deep')) add('Deep dive', r.name + ' · deep dive', 'extended', () => window.labGo(r.pitcher === 'Montilla, H.' ? '#v-hector' : '#v-deep', { push: true, params: { pitcher: r.pitcher, roster: r.group === 'Returning' ? undefined : 'all' } }), 2);
    });
    if (window.labFall) window.labFall.names.forEach((n) => add('Fall 2026', n + (names.includes(n) ? ' · Fall 2026' : ''), 'fall', () => { window.labFall.show(n); window.labGo('#v-fall', { push: true }); }, names.includes(n) ? 3 : 0));
    document.querySelectorAll('#v-hector .lab-secs button').forEach((b) => add('Deep dive', 'Hector Montilla deep dive · ' + text(b), '', () => window.labGo('#v-hector', { push: true, params: { hsec: b.dataset.p } }), 4));
    const seen = new Set();
    document.querySelectorAll('.hm-tab[data-view]').forEach((t) => {
      if (seen.has(t.dataset.view)) return; seen.add(t.dataset.view);
      add('Page', text(t.querySelector('span, b')), text(t), () => window.labGo('#' + t.dataset.view, { push: true }), 1);
    });
    document.querySelectorAll('#v-staff .lab-panel h3[id]').forEach((h) => add('Section', text(h), '', () => window.labGo('#' + h.id, { push: true }), 2));
    document.querySelectorAll('.hm-key > div[id]').forEach((k) => add('Stat', text(k.querySelector('dt')), k.id.slice(4).replace(/_/g, ' '), () => { window.labClearKey(); window.labGo('#' + k.id, { push: true }); }, 1));
    (window.LAB_RANKS || []).forEach(([id, l, side]) => add('Stat ranks', l + (side ? ' · ' + side : ''), 'rank ranks ranking', () => { location.href = 'ranks.html?stat=' + id; }, side === (HIT ? 'hitting' : 'pitching') ? 2 : 3));
    [...new Set(dash.data(HIT ? 'h_opponents' : 'adv_scouting').data.map((r) => r.team))].filter(Boolean).forEach((t) => add('Opponent', t, 'opponent', () => {
      window.labGo('#v-opp', { push: true });
      setTimeout(() => {
        const rows = [...document.querySelectorAll('#v-opp tbody tr')].filter((r) => r.cells[0].textContent.endsWith(t));
        rows.forEach(window.labFlash);
        if (rows[0]) rows[0].scrollIntoView({ block: 'center', behavior: 'instant' });
      }, 150);
    }, 1));
  }
  function score(it, s, words) {
    if (!words.every((w) => it.hay.includes(w))) return null;
    const starts = words.every((w) => (' ' + it.low.replace(/[^a-z0-9%]+/g, ' ')).includes(' ' + w));
    return (it.low === s ? -20 : it.low.startsWith(s) ? 0 : starts ? 4 : it.low.includes(s) ? 8 : 12) + it.w;
  }
  function draw() {
    const s = q.value.trim().toLowerCase(), words = s.split(/\s+/).filter(Boolean);
    hits = words.length
      ? items.map((it) => [score(it, s, words), it]).filter((x) => x[0] !== null).sort((a, b) => a[0] - b[0]).slice(0, 14).map((x) => x[1])
      : items.filter((it) => it.type === 'Pitcher' || it.type === 'Hitter' || it.type === 'Page').sort((a, b) => a.w - b.w).slice(0, 14);
    at = 0;
    box.replaceChildren(...hits.map((it, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'lab-hit' + i; b.setAttribute('role', 'option'); b.tabIndex = -1;
      const n = document.createElement('span'); n.textContent = it.label;
      const t = document.createElement('small'); t.textContent = it.type;
      b.append(n, t); b.onclick = () => run(i); return b;
    }));
    if (!hits.length) { const p = document.createElement('p'); p.textContent = 'Nothing matches that. Try a last name, a stat or a team.'; box.appendChild(p); }
    sel();
  }
  function sel() {
    [...box.querySelectorAll('button')].forEach((b, i) => { b.setAttribute('aria-selected', i === at ? 'true' : 'false'); if (i === at) b.scrollIntoView({ block: 'nearest' }); });
    if (hits.length) q.setAttribute('aria-activedescendant', 'lab-hit' + at); else q.removeAttribute('aria-activedescendant');
  }
  function run(i) { const it = hits[i]; if (!it) return; dlg.close(); it.run(); }
  function show() { if (dlg.open) return; build(); q.value = ''; dlg.showModal(); draw(); q.focus(); }

  q.addEventListener('input', draw);
  dlg.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (hits.length) { at = (at + (ev.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; sel(); } }
    if (ev.key === 'Enter' && ev.target === q) { ev.preventDefault(); run(at); }
  });
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg) dlg.close(); });
  dlg.querySelector('.x').addEventListener('click', () => dlg.close());
  document.querySelector('[data-find]').addEventListener('click', show);
  document.addEventListener('keydown', (ev) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName);
    if ((ev.key === '/' && !typing) || ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k')) { ev.preventDefault(); show(); }
  });
})();
