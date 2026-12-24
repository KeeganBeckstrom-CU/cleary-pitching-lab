// ---------- 2027 staff board: everyone on the fall 2026 staff, fall numbers as the starting point
(function () {
  const grid = document.getElementById('yGrid'); if (!grid) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => (v === '' || v == null || isNaN(+v) ? null : +v);
  const pct = (v) => (num(v) == null ? '—' : Math.round(num(v) * 100) + '%');
  const f1 = (v) => (num(v) == null ? '—' : num(v).toFixed(1));
  const CLS = { 2027: 'Sr', 2028: 'Jr', 2029: 'So', 2030: 'Fr' };
  let f = 'all', hand = '', sort = 'fb';

  function rows() {
    const F = window.labFallData; if (!F) return [];
    const sp = dash.data('staff_pitchers'), B = dash.data('bench');
    return F.S.map((r) => {
      const last = r.pitcher.split(' ').slice(-1)[0];
      const s26 = sp.status === 'ok' ? sp.data.find((x) => x.name === r.pitcher || (x.name.split(' ').slice(-1)[0] === last && x.name[0] === r.pitcher[0])) : null;
      const b = s26 && B.status === 'ok' ? B.data.pitchers.find((x) => x.pitcher === s26.pitcher) : null;
      return { r, s26, b, back: !!(s26 && s26.group === 'Returning') || !!s26 };
    });
  }
  function draw() {
    const all = rows(); if (!all.length) return;
    const k = (x) => ({ fb: -(num(x.r.fb_avg) || 0), strike: -(num(x.r.strike_pct) || 0), csw: -(num(x.r.csw_pct) || 0), pen: -(num(x.r.pen_pct) || 0), name: x.r.pitcher }[sort]);
    const list = all.filter((x) => (f === 'all' || (f === 'back') === x.back) && (!hand || x.r.hand === hand))
      .sort((a, b) => { const p = k(a), q = k(b); return typeof p === 'string' ? p.localeCompare(q) : p - q; });
    const n = all.length, rh = all.filter((x) => x.r.hand === 'RHP').length, lh = all.filter((x) => x.r.hand === 'LHP').length, back = all.filter((x) => x.back).length;
    const tot = all.reduce((a, x) => [a[0] + (num(x.r.strikes) || 0), a[1] + (num(x.r.pitches) || 0)], [0, 0]);
    document.getElementById('ySum').innerHTML = [[n, 'pitchers'], [rh + ' / ' + lh, 'RHP / LHP' + (n - rh - lh ? ' (' + (n - rh - lh) + ' not listed)' : '')], [back, 'pitched for Cleary in 2026'], [n - back, 'new to the staff'], [Math.round(100 * tot[0] / tot[1]) + '%', 'staff fall strike rate']]
      .map(([v, l]) => '<div><b>' + esc(v) + '</b><small>' + esc(l) + '</small></div>').join('');
    grid.innerHTML = list.map(({ r, s26, b }) => {
      const h = window.labHead && window.labHead(r.pitcher);
      const av = '<span class="y-av">' + (h ? '<img src="' + h + '" alt="">' : esc(r.pitcher.split(' ').map((w) => w[0]).join('').slice(0, 2))) + '</span>';
      const tags = [r.hand || 'Throws ?', CLS[r.grad_year] ? CLS[r.grad_year] + ' in 2027' : '', s26 ? (s26.group === 'Returning' ? 'Returner' : 'On 2026 staff') : 'New'].filter(Boolean);
      const stat = (l, v) => '<div><small>' + l + '</small><b>' + esc(v) + '</b></div>';
      const line = b ? '<p class="y-26">2026: ' + esc(b.ip) + ' IP · ' + esc(b.s.era.v.toFixed(2)) + ' ERA · ' + esc(b.s.fip.v.toFixed(2)) + ' FIP · ' + esc(b.s.k_pct.v.toFixed(1)) + '% K · ' + esc(b.s.bb_pct.v.toFixed(1)) + '% BB</p>' : '';
      const go = s26 ? '<button type="button" class="y-go" data-p="' + esc(s26.pitcher) + '">2026 report ›</button>' : '';
      return '<article class="y-card">' + '<div class="y-top">' + av + '<div><h3>' + esc(r.pitcher) + '</h3><p>' + tags.map(esc).join(' · ') + '</p></div>' + '</div>' +
        '<div class="y-stats">' + stat('FB avg / max', f1(r.fb_avg) + ' / ' + f1(r.fb_max)) + stat('Strike %', pct(r.strike_pct)) + stat('First-pitch K', pct(r.fps_pct)) + stat('CSW %', pct(r.csw_pct)) + stat('K / BB', (r.k || '—') + ' / ' + (r.bb || '—')) + stat('Pen exec', pct(r.pen_pct)) + '</div>' +
        '<p class="y-vol">' + (num(r.pitches) ? esc(r.pitches) + ' fall pitches charted' : 'No fall game pitches charted') + '</p>' + line + go + '</article>';
    }).join('') || '<p class="hm-sub">Nobody matches those filters.</p>';
  }
  document.querySelectorAll('.y-filter button').forEach((b) => b.addEventListener('click', () => {
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    if (b.dataset.f !== undefined) f = b.dataset.f; else hand = b.dataset.h; draw();
  }));
  document.getElementById('ySort').addEventListener('change', (e) => { sort = e.target.value; draw(); });
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.y-go'); if (!b) return;
    const sp = dash.data('staff_pitchers').data.find((x) => x.pitcher === b.dataset.p);
    window.labGo('#v-staff', { push: true, params: { pitcher: b.dataset.p, sec: 'overview', roster: sp && sp.group === 'Returning' ? null : 'all' } });
  });
  dash.onData(draw);
  const wait = setInterval(() => { if (window.labFallData) { clearInterval(wait); draw(); } }, 200);
})();
