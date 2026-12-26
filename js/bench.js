// ---------- What level he pitches at: his official 2026 line next to NAIA pitchers with 20+ innings, playoff teams and World Series teams
// Data: data/bench.json (built by tools/build_bench.py from the NAIA stats site, official 2026 lines)
(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (v, f) => v === null || v === undefined || !isFinite(v) ? '—'
    : f === 'pct' ? (+v).toFixed(1) + '%' : f === 'avg' ? (+v).toFixed(3).replace(/^(-?)0\./, '$1.') : (+v).toFixed(2);
  const ord = (n) => n.toLocaleString() + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]);
  const ipTxt = (ip) => { const w = Math.floor(ip), o = Math.round((ip - w) * 3); return w + (o ? '.' + o : ''); };
  const LV = [['all', 'NAIA', 'NAIA average'], ['po', 'Playoff', 'Playoff teams'], ['ws', 'World Series', 'World Series teams']];
  const TIER = ['Below NAIA average', 'Above NAIA average', 'Playoff level', 'World Series level'];
  const NAME = { k_pct: 'strikeouts', bb_pct: 'walks', hbp_pct: 'hit batters', fp_pct: 'free passes', kbb_pct: 'strikeouts minus walks', kbb: 'strikeouts per walk', hr_pct: 'home runs', avg: 'hits allowed', babip: 'average on balls in play', whip: 'runners allowed', lob: 'stranding runners', era: 'runs allowed', fip: 'FIP' };
  const HEAD = ['era', 'fip', 'k_pct', 'bb_pct', 'hr_pct', 'avg', 'whip'];      // one per idea, so the summary does not say the same thing twice
  // tier: the highest average he meets, compared at the number of decimals shown
  const DP = { pct: 10, avg: 1000, n2: 100 };
  function levels(who) {
    const d = dash.data('bench'); if (d.status !== 'ok') return null; const B = d.data, me = B.pitchers.find((p) => p.pitcher === who); if (!me || !B.lv) return null;
    const rows = B.stats.map((s) => { const v = me.s[s.k].v, R = (x) => Math.round(x * DP[s.fmt]), ok = (a) => (s.hi ? R(v) >= R(a) : R(v) <= R(a)); let t = 0; LV.forEach(([k], i) => { if (t === i && ok(B.lv[k][s.k])) t = i + 1; }); return { k: s.k, label: s.label, fmt: s.fmt, hi: s.hi, v, t, r: me.s[s.k], lv: LV.map(([k]) => B.lv[k][s.k]), met: LV.map(([k]) => ok(B.lv[k][s.k])), gap: Math.abs(v - B.lv.all[s.k]) / Math.abs(B.lv.all[s.k] || 1) }; });
    return { B, me, rows, by: Object.fromEntries(rows.map((r) => [r.k, r])) };
  }
  window.labLevels = levels;
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

  dash.draw('bench', (el) => {
    if (dash.data('bench').status !== 'ok') { el.textContent = '—'; return; }
    const L = levels(el.dataset.pitcher || window.hmPitcher()); if (!L) { el.innerHTML = '<p class="hm-sub">No official 2026 line for this pitcher.</p>'; return; }
    const { B, me, rows } = L, was = el.querySelector('details'), open = was ? was.open : false;
    const say = [3, 2, 1, 0].map((t) => [t, rows.filter((r) => r.t === t && HEAD.includes(r.k)).map((r) => NAME[r.k])]).filter((x) => x[1].length);
    el.innerHTML = '<div class="lv-say">' + say.map(([t, n]) => '<p class="t' + t + '"><b>' + TIER[t] + '</b> ' + list(n) + '</p>').join('') + '</div>' +
      (me.qual ? '' : '<p class="bn-small">He threw ' + ipTxt(me.ip) + ' innings, under the ' + B.min_ip + ' it takes to be ranked, so these can swing a lot.</p>') +
      '<details class="lv-all"' + (open ? ' open' : '') + '><summary>All ' + rows.length + ' stats, plus ranks</summary><div class="hm-tw"><table class="lv-t"><thead><tr><th>Stat</th><th>Him</th>' + LV.map((l) => '<th>' + l[2] + '</th>').join('') + '<th>WHAC avg</th><th>Our staff</th><th>NAIA rank</th><th>WHAC rank</th></tr></thead><tbody>' +
      rows.map((r) => '<tr><th scope="row"><span data-term="' + r.k + '">' + esc(r.label) + '</span></th><td><b>' + fmt(r.v, r.fmt) + '</b></td>' + r.lv.map((a, i) => '<td class="' + (r.met[i] ? 'met' : 'not') + '">' + fmt(a, r.fmt) + '</td>').join('') + '<td>' + fmt(B.avg.whacQ[r.k] == null ? B.avg.whac[r.k] : B.avg.whacQ[r.k], r.fmt) + '</td><td>' + fmt(B.avg.team[r.k], r.fmt) + '</td><td>' + (me.qual ? ord(r.r.naia_rank) + ' of ' + B.n.naia.toLocaleString() : '—') + '</td><td>' + (me.qual ? ord(r.r.whac_rank) + ' of ' + B.n.whac : '—') + '</td></tr>').join('') +
      '</tbody></table></div><p class="bn-src">Green means he meets that average. Every average counts only pitchers with ' + B.min_ip + '+ innings: ' + B.lv.all.n.toLocaleString() + ' in the NAIA, ' + B.lv.po.n + ' on the ' + B.lv_n.po + ' teams that made the 2026 national tournament and ' + B.lv.ws.n + ' on the ' + B.lv_n.ws + ' World Series teams. Official lines from the NAIA stats site.</p></details>';
  });

  // the same three averages inside each stat tile on the Overview
  const TILE = { era: 'era', fip: 'fip', k_pct: 'k_pct', bb_pct: 'bb_pct', kbb: 'kbb', avg: 'avg' };
  function tiles() {
    const v = document.querySelector('#v-staff .lab-panel[data-panel="overview"]'); if (!v || !window.hmPitcher) return; const L = levels(window.hmPitcher());
    v.querySelectorAll('.hm-tile').forEach((t) => {
      const l = t.querySelector('.lab'), r = L && l && L.by[TILE[l.dataset.term]]; let e = t.querySelector('.lv'); if (!r) { if (e) e.remove(); return; }
      if (!e) { e = document.createElement('div'); e.className = 'lv'; t.appendChild(e); }
      const h = '<p class="lv-tier t' + r.t + '">' + TIER[r.t] + '</p><dl>' + LV.map(([, s], i) => '<div class="' + (r.met[i] ? 'met' : 'not') + '"><dt>' + s + '</dt><dd>' + fmt(r.lv[i], r.fmt) + '</dd></div>').join('') + '</dl>' + (l.dataset.term === 'avg' ? '<p class="lv-n">Batting average only</p>' : '');
      if (e._h !== h) { e.innerHTML = h; e._h = h; }
    });
  }
  document.addEventListener('lab:rendered', tiles); dash.onData(() => setTimeout(tiles, 0));
})();
