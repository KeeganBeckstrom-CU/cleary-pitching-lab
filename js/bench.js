// ---------- How a pitcher stacks up: NAIA average, Cleary staff, WHAC, rank among every NAIA pitcher
// Data: data/bench.json (built by tools/build_bench.py from the NAIA stats feed, official 2026 lines)
(function () {
  const TABS = [
    ['naia', 'NAIA average'], ['team', 'Cleary staff'], ['whac', 'WHAC'], ['rank', 'All NAIA pitchers']
  ];
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const fmt = (v, f) => v === null || v === undefined || !isFinite(v) ? '—'
    : f === 'pct' ? (+v).toFixed(1) + '%' : f === 'avg' ? (+v).toFixed(3).replace(/^(-?)0\./, '$1.') : (+v).toFixed(2);
  const ord = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]);
  const ipTxt = (ip) => { const w = Math.floor(ip), o = Math.round((ip - w) * 3); return w + (o ? '.' + o : ''); };
  let tab = 'naia';
  try { tab = localStorage.getItem('clearyLab.bench') || 'naia'; } catch (e) { /* storage blocked */ }

  dash.draw('bench', (el) => {
    const d = dash.data('bench');
    if (d.status !== 'ok') { el.textContent = '—'; return; }
    const B = d.data, who = el.dataset.pitcher || window.hmPitcher();
    const me = B.pitchers.find((p) => p.pitcher === who);
    el.replaceChildren();
    if (!me) { el.appendChild(mk('p', 'hm-sub', 'No official 2026 line for this pitcher.')); return; }

    const bar = mk('div', 'bn-tabs'); bar.setAttribute('role', 'tablist');
    TABS.forEach(([k, lab]) => {
      const b = mk('button', '', lab); b.type = 'button'; b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', k === tab ? 'true' : 'false');
      b.onclick = () => { tab = k; try { localStorage.setItem('clearyLab.bench', k); } catch (e) { /* storage blocked */ } document.querySelectorAll('[data-draw="bench"]').forEach((x) => dash.refresh()); };
      bar.appendChild(b);
    });
    el.appendChild(bar);

    const pool = { naia: ['NAIA average', 'all ' + B.n.naiaAll.toLocaleString() + ' NAIA pitchers added together, no minimum'],
      team: ['Cleary staff', 'all ' + B.n.team + ' Cleary pitchers, added together'],
      whac: ['WHAC average', 'all WHAC pitchers added together, no minimum; ranks use only the ' + B.n.whac + ' with ' + B.min_ip + '+ innings'],
      rank: ['Rank', 'among the ' + B.n.naia.toLocaleString() + ' NAIA pitchers with ' + B.min_ip + '+ innings'] }[tab];
    const vol = mk('p', 'bn-vol');
    vol.append(mk('b', '', ipTxt(me.ip) + ' IP · ' + me.bf + ' batters'), document.createTextNode(' · compared with ' + pool[1] + '.'));
    el.appendChild(vol);
    const off = (dash.data('basis').data[0] || {}).ip_off;
    if (tab !== 'team') {
      const q = mk('p', 'bn-q');
      q.append(mk('span', 'src-pill' + (me.qual ? ' on' : ''), (me.qual ? '✓ ' : '') + 'Lab minimum: ' + B.min_ip + ' IP'));
      if (off && me.ip >= off) q.append(mk('span', 'src-pill on', '✓ Official qualifier: ' + off + ' IP'));
      el.appendChild(q);
    }
    if (!me.qual) el.appendChild(mk('p', 'bn-small', 'Under ' + B.min_ip + ' innings: these numbers can swing a lot, so read the ranks as a first look.'));

    const avg = tab === 'naia' ? B.avg.naia : tab === 'team' ? B.avg.team : tab === 'whac' ? B.avg.whac : null;
    const N = tab === 'team' ? B.n.team : tab === 'whac' ? B.n.whac : B.n.naia;
    const list = mk('div', 'bn-list');
    const head = mk('div', 'bn-row bn-head');
    head.append(mk('span', '', 'Stat'), mk('span', '', 'Him'), mk('span', '', tab === 'rank' ? 'NAIA rank' : pool[0]), mk('span', '', tab === 'rank' ? 'Percentile' : 'Difference'));
    list.appendChild(head);
    B.stats.forEach((s) => {
      const r = me.s[s.k], v = r.v, row = mk('div', 'bn-row');
      const lab = mk('span', 'bn-lab'), nm = mk('span', '', s.label); nm.dataset.term = s.k; lab.append(nm);
      row.append(lab, mk('b', 'bn-me', fmt(v, s.f || s.fmt)));
      if (tab === 'rank') {
        const rk = r.naia_rank, p = Math.max(0, Math.round(100 * (1 - (rk - 1) / N)));
        row.append(mk('span', 'bn-cmp', ord(rk) + ' of ' + N.toLocaleString()));
        const m = mk('span', 'bn-meter ' + (p >= 67 ? 'good' : p <= 33 ? 'bad' : 'mid')); const tr = mk('i', 'tr'), f = mk('b'); f.style.width = p + '%'; tr.appendChild(f); m.appendChild(tr);
        m.appendChild(mk('em', '', p >= 50 ? 'Top ' + Math.max(1, 100 - p) + '%' : 'Bottom ' + Math.max(1, p) + '%'));
        row.appendChild(m);
      } else {
        const a = avg[s.k], dp = s.fmt === 'pct' ? 10 : s.fmt === 'avg' ? 1000 : 100, diff = (Math.round(v * dp) - Math.round(a * dp)) / dp, better = s.hi ? diff > 0 : diff < 0, same = Math.abs(diff) < (s.fmt === 'pct' ? 0.3 : s.fmt === 'avg' ? 0.004 : 0.03);
        const cmp = mk('span', 'bn-cmp av', fmt(a, s.fmt));
        if (tab !== 'naia') { const rk = tab === 'team' ? r.team_rank : r.whac_rank; cmp.appendChild(mk('small', '', ' · ' + ord(rk) + ' of ' + N)); }
        row.append(cmp);
        const t = mk('span', 'bn-diff ' + (same ? 'mid' : better ? 'good' : 'bad'));
        const sign = diff > 0 ? '+' : diff < 0 ? '−' : '';
        t.textContent = same ? 'About the same' : sign + fmt(Math.abs(diff), s.fmt) + (better ? ' better' : ' worse');
        row.append(t);
      }
      list.appendChild(row);
    });
    el.appendChild(list);
    el.appendChild(mk('p', 'bn-src src-more', 'Official 2026 lines from the NAIA stats site. FIP uses the NAIA constant (' + B.fip_const.toFixed(2) + '). Strand rate is (H + BB + HBP − R) / (H + BB + HBP − 1.4 × HR).'));
  });
})();
