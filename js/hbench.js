// ---------- How a hitter (or the whole lineup) stacks up: NAIA average, Cleary's regulars, WHAC, rank among NAIA hitters
// Data: data/h_bench.json (built by tools/build_bench_h.py from the NAIA stats site, official 2026 lines)
(function () {
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const n0 = (v) => (+v).toLocaleString('en-US');
  const fmt = (v, f) => v === null || v === undefined || !isFinite(v) ? '—'
    : f === 'pct' ? (+v).toFixed(1) + '%' : f === 'avg' ? (+v).toFixed(3).replace(/^(-?)0\./, '$1.') : f === 'int' ? String(Math.round(+v)) : (+v).toFixed(2);
  const ord = (n) => n0(n) + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]);
  const DP = { pct: 10, avg: 1000, int: 1, n2: 100 }, SAME = { pct: 0.3, avg: 0.004, int: 1.5, n2: 0.03 };
  let tab = 'naia';
  try { tab = localStorage.getItem('clearyLab.hbench') || 'naia'; } catch (e) { /* storage blocked */ }

  function diffCell(v, a, s) {
    const d = (Math.round(v * DP[s.fmt]) - Math.round(a * DP[s.fmt])) / DP[s.fmt], better = s.hi ? d > 0 : d < 0, same = Math.abs(d) < SAME[s.fmt];
    const t = mk('span', 'bn-diff ' + (same ? 'mid' : better ? 'good' : 'bad'));
    t.textContent = same ? 'About the same' : (d > 0 ? '+' : '−') + fmt(Math.abs(d), s.fmt) + (better ? ' better' : ' worse');
    return t;
  }

  dash.draw('hbench', (el) => {
    const d = dash.data('h_bench');
    if (d.status !== 'ok') { el.textContent = '—'; return; }
    const B = d.data, isTeam = el.dataset.team === 'yes', me = isTeam ? B.team : B.hitters.find((h) => h.hitter === window.hmPitcher());
    el.replaceChildren();
    if (!me) { el.appendChild(mk('p', 'hm-sub', 'No official 2026 line for this hitter.')); return; }
    const TABS = isTeam ? [['naia', 'NAIA average'], ['whac', 'WHAC'], ['rank', 'All NAIA teams']]
      : [['naia', 'NAIA average'], ['team', 'Cleary lineup'], ['whac', 'WHAC'], ['rank', 'All NAIA hitters']];
    const cur = TABS.some(([k]) => k === tab) ? tab : 'naia', ranked = isTeam || me.qual;

    const bar = mk('div', 'bn-tabs'); bar.setAttribute('role', 'tablist');
    TABS.forEach(([k, lab]) => {
      const b = mk('button', '', lab); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === cur ? 'true' : 'false');
      b.onclick = () => { tab = k; try { localStorage.setItem('clearyLab.hbench', k); } catch (e) { /* storage blocked */ } dash.refresh(); };
      bar.appendChild(b);
    });
    el.appendChild(bar);

    const N = isTeam ? { whac: B.n.whac_teams, rank: B.n.teams } : { team: B.n.team, whac: B.n.whac, rank: B.n.pool };
    const pool = { naia: 'all ' + n0(B.n.all) + ' NAIA hitters added together, no minimum',
      team: 'the whole Cleary lineup added together' + (ranked ? '; ranks use the ' + B.n.team + ' hitters with ' + B.min_pa + '+ PA' : ''),
      whac: isTeam ? 'every WHAC hitter added together; ranks are among the ' + N.whac + ' WHAC teams' : 'all ' + B.n.whac_all + ' WHAC hitters added together, no minimum' + (ranked ? '; ranks use the ' + N.whac + ' with ' + B.min_pa + '+ PA' : ''),
      rank: isTeam ? 'all ' + N.rank + ' NAIA teams' : 'the ' + n0(N.rank) + ' NAIA hitters with ' + B.min_pa + '+ PA' }[cur];
    const vol = mk('p', 'bn-vol');
    vol.append(mk('b', '', n0(me.pa) + ' plate appearances'), document.createTextNode(' · compared with ' + pool + '.'));
    el.appendChild(vol);
    if (!isTeam) {
      const h = (dash.data('h_hitters').data || []).find((r) => r.hitter === me.hitter) || {}, q = mk('p', 'bn-q');
      q.append(mk('span', 'src-pill' + (me.qual ? ' on' : ''), (me.qual ? '✓ ' : '') + 'Lab minimum: ' + B.min_pa + ' PA'));
      if (h.qual) q.append(mk('span', 'src-pill on', '✓ Official qualifier'));
      el.appendChild(q);
      if (!me.qual) el.appendChild(mk('p', 'bn-small', 'Only ' + me.pa + ' PA, so he isn\'t ranked. A few swings would move every number here.'));
    }
    if (cur === 'rank' && !ranked) { el.appendChild(mk('p', 'hm-sub', 'Ranks start at ' + B.min_pa + ' plate appearances. Use the other tabs to see him next to the averages.')); return; }

    const avg = B.avg[cur], list = mk('div', 'bn-list'), head = mk('div', 'bn-row bn-head');
    head.append(mk('span', '', 'Stat'), mk('span', '', isTeam ? 'Cleary' : 'Him'), mk('span', '', cur === 'rank' ? 'NAIA rank' : { naia: 'NAIA average', team: 'Cleary lineup', whac: 'WHAC average' }[cur]), mk('span', '', cur === 'rank' ? 'Percentile' : 'Difference'));
    list.appendChild(head);
    B.stats.forEach((s) => {
      const r = me.s[s.k], row = mk('div', 'bn-row'), lab = mk('span', 'bn-lab'), nm = mk('span', '', s.label);
      nm.dataset.term = { obp: 'avg', slg: 'avg' }[s.k] || s.k; lab.append(nm);
      row.append(lab, mk('b', 'bn-me', fmt(r.v, s.fmt)));
      if (cur === 'rank') {
        const p = Math.max(0, Math.round(100 * (1 - (r.naia_rank - 1) / N.rank)));
        row.append(mk('span', 'bn-cmp', ord(r.naia_rank) + ' of ' + n0(N.rank)));
        const m = mk('span', 'bn-meter ' + (p >= 67 ? 'good' : p <= 33 ? 'bad' : 'mid')), tr = mk('i', 'tr'), f = mk('b');
        f.style.width = p + '%'; tr.appendChild(f); m.append(tr, mk('em', '', p >= 50 ? 'Top ' + Math.max(1, 100 - p) + '%' : 'Bottom ' + Math.max(1, p) + '%'));
        row.appendChild(m);
      } else {
        const cmp = mk('span', 'bn-cmp av', fmt(avg[s.k], s.fmt)), rk = cur === 'team' ? r.team_rank : cur === 'whac' ? r.whac_rank : null;
        if (rk) cmp.appendChild(mk('small', '', ' · ' + ord(rk) + ' of ' + N[cur]));
        row.append(cmp, diffCell(r.v, avg[s.k], s));
      }
      list.appendChild(row);
    });
    el.appendChild(list);
    el.appendChild(mk('p', 'bn-src src-more', 'Official 2026 lines from the NAIA stats site. Ties share the better rank. OPS+ sets the NAIA average at 100, with no ballpark adjustment.'));
  });

  // batting average by situation, next to every NAIA hitter in the same spot
  dash.draw('hsit', (el) => {
    const d = dash.data('h_bench');
    if (d.status !== 'ok') { el.textContent = '—'; return; }
    const B = d.data, me = el.dataset.team === 'yes' ? B.team : B.hitters.find((h) => h.hitter === window.hmPitcher());
    el.replaceChildren(); if (!me) return;
    const list = mk('div', 'bn-list'), head = mk('div', 'bn-row bn-head');
    ['Situation', 'AVG', 'NAIA average', 'Difference'].forEach((x) => head.append(mk('span', '', x))); list.appendChild(head);
    me.sit.forEach((s, i) => {
      const row = mk('div', 'bn-row'), v = mk('b', 'bn-me', fmt(s.avg, 'avg')), a = B.sit_naia[i].avg;
      v.append(mk('small', 'hb-n', ' ' + s.h + '-for-' + s.ab));
      row.append(mk('span', 'bn-lab', s.label), v, mk('span', 'bn-cmp av', fmt(a, 'avg')), s.ab >= 30 ? diffCell(s.avg, a, { fmt: 'avg', hi: 1 }) : mk('span', 'bn-diff mid', 'Too few at-bats'));
      list.appendChild(row);
    });
    el.append(list, mk('p', 'bn-src src-more', 'Official 2026 splits from the NAIA stats site. At-bats where the pitcher\'s hand wasn\'t entered are left out of the lefty and righty rows.'));
  });
})();
