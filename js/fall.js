// ---------- Fall 2026 tab: staff board, one pitcher's arsenal and outings (data/fall26/*.csv)
(function () {
  const css = document.createElement('style');
  css.textContent = `
.hm-wipt{font-style:normal;font:700 10px var(--mono);color:#0b1630;background:var(--warn);border-radius:5px;padding:1px 5px;margin-left:6px;vertical-align:2px}
.f-tw{overflow-x:auto}
#fStaff td:first-child,#fStaff th:first-child{position:sticky;left:0;background:#0a1d40;z-index:1}
#fStaff tbody tr{cursor:pointer}#fStaff tbody tr:hover td{background:rgba(46,230,255,.07)}
#fStaff td,#fStaff th,#fArs td,#fArs th,#fWk td,#fWk th{padding:7px 9px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}
#fStaff td:first-child,#fStaff th:first-child,#fArs td:nth-child(-n+2),#fArs th:nth-child(-n+2),#fWk td:nth-child(2),#fWk th:nth-child(2){text-align:left}
#fStaff th{color:var(--muted)}#fStaff th.on{color:#fff}#fStaff th.on::after{content:" ▼";color:var(--cy)}#fStaff th.on.up::after{content:" ▲"}
.f-sel{background:#0a1d40;color:var(--fg);border:1px solid var(--line);border-radius:10px;padding:8px 12px;font:600 15px var(--font-sans)}
.f-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:0 0 14px}
.f-kpis div{background:linear-gradient(160deg,rgba(16,44,94,.7),rgba(6,20,48,.7));border:1px solid var(--line);border-radius:12px;padding:12px 14px}
.f-kpis small{display:block;color:var(--muted);font:600 12px var(--font-sans);text-transform:uppercase;letter-spacing:.06em}
.f-kpis b{font:600 26px var(--font-display);color:#fff}
.f-wip{text-align:center;padding:60px 20px}
.f-wip .hm-sub{text-align:center;margin-left:auto;margin-right:auto}.f-wip .hm-h2{justify-content:center}.f-wip .hm-h2::before{display:none}
.f-wipbadge{display:inline-block;margin:0 0 16px;padding:8px 16px;border-radius:999px;background:var(--warn);color:#0b1630;font:700 14px var(--font-display);letter-spacing:.12em;text-transform:uppercase}
`;
  document.head.appendChild(css);

  const csv = (t) => {
    const [h, ...rows] = t.trim().split(/\r?\n/);
    const k = h.split(',');
    return rows.map((r) => { const c = r.split(','), o = {}; k.forEach((x, i) => { o[x] = c[i] === undefined ? '' : c[i]; }); return o; });
  };
  const num = (v) => (v === '' || v == null || isNaN(+v) ? null : +v);
  const pct = (v) => (num(v) == null ? '—' : Math.round(num(v) * 100) + '%');
  const avg = (v) => (num(v) == null ? '—' : num(v).toFixed(3).replace(/^0/, ''));
  const f1 = (v) => (num(v) == null ? '—' : num(v).toFixed(1));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rate = (a, b) => (num(a) != null && num(b) ? Math.round(num(a) / num(b) * 100) + '%' : '—');

  let S = [], A = [], W = [], sortK = 'fb_avg', up = false;

  function drawStaff() {
    const tb = document.querySelector('#fStaff tbody'); if (!tb) return;
    const ths = [...document.querySelectorAll('#fStaff th')];
    const th = ths.find((t) => t.dataset.k === sortK);
    const isNum = th && th.hasAttribute('data-n');
    const rows = S.filter((r) => r.pitches !== '').slice().sort((a, b) => {
      if (!isNum) return (up ? -1 : 1) * String(a[sortK]).localeCompare(String(b[sortK]));
      const x = num(a[sortK]), y = num(b[sortK]);
      if (x == null) return 1; if (y == null) return -1;
      return up ? x - y : y - x;
    });
    ths.forEach((t) => { t.classList.toggle('on', t.dataset.k === sortK); t.classList.toggle('up', t.dataset.k === sortK && up); });
    tb.innerHTML = rows.map((r) => '<tr data-p="' + esc(r.pitcher) + '">' + ths.map((t) => {
      const v = r[t.dataset.k];
      return '<td>' + (t.dataset.k === 'pitcher' ? '<b>' + esc(v) + '</b>' : t.hasAttribute('data-p') ? pct(v) : t.hasAttribute('data-a') ? avg(v) : esc(v === '' ? '—' : v)) + '</td>';
    }).join('') + '</tr>').join('');
  }

  function drawPitcher(name) {
    const sel = document.getElementById('fPick'); if (!sel) return;
    sel.value = name;
    const r = S.find((x) => x.pitcher === name) || {};
    document.getElementById('fKpis').innerHTML = [
      ['FB avg / max', f1(r.fb_avg) + ' / ' + f1(r.fb_max)], ['Bullpen FB', f1(r.pen_fb_avg)], ['Strike%', pct(r.strike_pct)],
      ['First-pitch strike', pct(r.fps_pct)], ['CSW%', pct(r.csw_pct)], ['K / BB', (r.k || '—') + ' / ' + (r.bb || '—')], ['Opp. avg', avg(r.baa)]
    ].map((k) => '<div><small>' + k[0] + '</small><b>' + esc(k[1]) + '</b></div>').join('');
    const ars = A.filter((x) => x.pitcher === name);
    document.querySelector('#fArs tbody').innerHTML = ars.length ? ars.map((x) => '<tr><td><b>' + esc(x.pitch) + '</b></td><td>' + esc(x.variation || '—') + '</td><td>' + f1(x.game_velo) + '</td><td>' + f1(x.game_max) + '</td><td>' + f1(x.pen_velo) + '</td><td>' + esc(x.avg_spin || '—') + '</td><td>' + f1(x.ivb) + '</td><td>' + f1(x.hb) + '</td><td>' + (x.spin_eff ? esc(x.spin_eff) + '%' : '—') + '</td><td>' + esc(x.spin_dir || '—') + '</td><td>' + f1(x.rel_h) + '</td></tr>').join('') : '<tr><td colspan="11">No Rapsodo data this fall.</td></tr>';
    const wk = W.filter((x) => x.pitcher === name).sort((a, b) => a.week - b.week);
    document.querySelector('#fWk tbody').innerHTML = wk.length ? wk.map((x) => '<tr><td>' + esc(x.week) + '</td><td>' + esc(x.opponent) + '</td><td>' + esc(x.pitches) + '</td><td>' + rate(x.strikes, x.pitches) + '</td><td>' + rate(x.fps, x.first_pitches) + '</td><td>' + rate(x.csw, x.csw_pitches) + '</td><td>' + esc(x.k) + '</td><td>' + esc(x.bb) + '</td><td>' + f1(x.fb_avg) + '</td><td>' + f1(x.fb_max) + '</td></tr>').join('') : '<tr><td colspan="10">No outings logged.</td></tr>';
  }

  Promise.all(['staff', 'arsenal', 'weekly'].map((n) => fetch('data/fall26/' + n + '.csv').then((r) => r.text()).then(csv))).then(([s, a, w]) => {
    S = s; A = a; W = w;
    const names = S.filter((r) => r.pitches !== '').map((r) => r.pitcher).sort();
    const sel = document.getElementById('fPick');
    sel.innerHTML = names.map((n) => '<option>' + esc(n) + '</option>').join('');
    sel.addEventListener('change', () => drawPitcher(sel.value));
    document.querySelectorAll('#fStaff th').forEach((t) => t.addEventListener('click', () => { if (sortK === t.dataset.k) up = !up; else { sortK = t.dataset.k; up = !t.hasAttribute('data-n'); } drawStaff(); }));
    document.querySelector('#fStaff tbody').addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-p]'); if (!tr) return;
      drawPitcher(tr.dataset.p); document.getElementById('f-pitcher').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    drawStaff(); drawPitcher(names[0]);
  }).catch(() => { const tb = document.querySelector('#fStaff tbody'); if (tb) tb.innerHTML = '<tr><td>Could not load the fall data.</td></tr>'; });
})();
