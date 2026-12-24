// ---------- Staff reports: one pitcher at a time, picked from the dropdown
window.hmPitcher = function () {
  const p = (dash.params() || {}).pitcher;
  return p || 'Montilla, H.';
};

// ---------- opponent badges: a monogram shield in each school's colors
(function () {
  const T = [
    [/indiana tech|indiana institute/i, 'IT', '#8b0000', '#f2f2f2'], [/madonna/i, 'MU', '#00563f', '#f2c75c'],
    [/aquinas/i, 'AQ', '#8c1d40', '#d8b46a'], [/northwestern ohio/i, 'NW', '#003b71', '#f2a900'],
    [/siena/i, 'SH', '#b5121b', '#f2c75c'], [/lawrence tech/i, 'LT', '#1f3c88', '#c8102e'],
    [/rochester/i, 'RC', '#002d72', '#c8a24a'], [/cornerstone/i, 'CU', '#7a0019', '#c4c4c4'],
    [/dearborn/i, 'UM', '#00274c', '#ffcb05'], [/lourdes/i, 'LU', '#5b2a86', '#d4af37'],
    [/mount vernon/i, 'MV', '#7a0019', '#d9d9d9'], [/iupuc|indiana purdue|iu columbus/i, 'IU', '#990000', '#e8d8a8'],
    [/clermont/i, 'UC', '#e00122', '#1a1a1a'], [/wright state/i, 'WS', '#006341', '#cba052'],
    [/defiance/i, 'DC', '#4b2e83', '#d4af37'], [/rio grande/i, 'RG', '#b31b1b', '#e5e5e5'],
    [/grace christian/i, 'GC', '#003a70', '#d9d9d9'], [/michigan-?\s?dearborn/i, 'UM', '#00274c', '#ffcb05']
  ];
  window.hmTeamBadge = function (name) {
    const s = String(name || '');
    const logo = window.labLogo && window.labLogo(s);
    if (logo) { const b = document.createElement('span'); b.className = 'hm-team logo'; const i = new Image(); i.src = logo; i.alt = ''; b.appendChild(i); b.setAttribute('aria-hidden', 'true'); return b; }
    const hit = T.find(([re]) => re.test(s));
    const initials = hit ? hit[1] : s.replace(/University|College|of|the|\(.*\)/gi, '').trim().split(/\s+/).map((w) => w[0] || '').join('').slice(0, 2).toUpperCase() || '?';
    const b = document.createElement('span');
    b.className = 'hm-team';
    b.style.setProperty('--tc1', hit ? hit[2] : '#33507f');
    b.style.setProperty('--tc2', hit ? hit[3] : '#cfd8e6');
    b.textContent = initials;
    b.setAttribute('aria-hidden', 'true');
    return b;
  };
})();

// link to Hector's extended deep dive, shown only while Hector is picked
dash.onData(() => {
  const hec = window.hmPitcher() === 'Montilla, H.';
  document.querySelectorAll('.hm-deeplink').forEach((el) => {
    el.classList.remove('off');
    if (el.tagName === 'A') el.setAttribute('href', hec ? '#v-hector' : '#v-deep');
  });
  // jersey number on the staff hero
  const sp = dash.data('staff_pitchers');
  const r = sp.status === 'ok' ? sp.data.find((x) => x.pitcher === window.hmPitcher()) : null;
  document.querySelectorAll('.hm-jersey b').forEach((b) => { b.textContent = r ? r.num : '—'; });
  document.querySelectorAll('.hm-jersey i').forEach((i) => { i.textContent = r ? r.name.split(' ').slice(-1)[0].toUpperCase() : ''; });
});

// the pitcher picker (choices come from the data)
dash.draw('psel', (sel) => {
  const d = dash.data('staff_pitchers');
  const rows = d.status === 'ok' ? d.data : [], all = window.labAll();
  const opt = (r) => new Option(r.label + ' · ' + r.throws + ' · ' + r.year, r.pitcher);
  const og = (lab, rs) => { const g = document.createElement('optgroup'); g.label = lab; rs.forEach((r) => g.appendChild(opt(r))); return g; };
  const back = rows.filter((r) => r.group === 'Returning');
  if (all) sel.replaceChildren(og('Coming back', back), og('Leaving after 2026', rows.filter((r) => r.group !== 'Returning')));
  else sel.replaceChildren(...back.map(opt));
  sel.value = window.hmPitcher();
  sel.onchange = () => dash.setParams({ pitcher: sel.value });
});

// quick buttons for the same choice
dash.draw('pchips', (el) => {
  const d = dash.data('staff_pitchers');
  if (d.status !== 'ok') { el.textContent = '—'; return; }
  const cur = window.hmPitcher();
  el.replaceChildren(...d.data.filter((r) => window.labAll() || r.group === 'Returning').map((r) => {
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'hm-pchip' + (r.pitcher === cur ? ' on' : '') + (r.group !== 'Returning' ? ' gone' : '');
    const n = document.createElement('em'); n.textContent = r.num;
    b.append(n, document.createTextNode(r.name.split(' ').slice(-1)[0]));
    b.onclick = () => dash.setParams({ pitcher: r.pitcher });
    return b;
  }));
});

// one value for the chosen pitcher
dash.draw('pv', (el) => {
  const src = el.dataset.source, p = window.hmPitcher();
  const d = dash.data(src);
  if (d.status !== 'ok') { el.textContent = '—'; return; }
  const row = d.data.find((r) => r.pitcher === p && (!el.dataset.sub || r[el.dataset.subField || 'label'] === el.dataset.sub));
  el.textContent = window.hmFmt(row ? row[el.dataset.field] : null, el.dataset.fmt);
});

// sample-size note for the chosen pitcher
dash.draw('psample', (el) => {
  const d = dash.data('staff_pitchers');
  if (d.status !== 'ok') { el.textContent = '—'; return; }
  const r = d.data.find((x) => x.pitcher === window.hmPitcher());
  if (!r) { el.textContent = '—'; return; }
  const k = r.k_sample_pct, b = r.bb_sample_pct;
  el.className = 'hm-sample ' + (k >= 100 ? (b >= 100 ? 'ok' : 'mid') : 'low');
  el.textContent = k >= 100 && b >= 100
    ? 'Big enough sample: ' + r.pa + ' batters, so his strikeout and walk rates are real.'
    : k >= 100
      ? r.pa + ' batters faced: his strikeout rate is real (' + k + '% of the sample it needs); his walk rate is ' + b + '% of the way there.'
      : 'Small sample: ' + r.pa + ' batters faced. Even strikeout rate is only ' + k + '% of the way to reliable, so treat every number here as a first look.';
});

// pitch mix + strike % by count, for the chosen pitcher
dash.draw('scountmix', (el) => {
  const d = dash.data('staff_counts');
  if (d.status !== 'ok') { el.textContent = d.status === 'error' ? 'This chart failed to load.' : '—'; return; }
  const rows = d.data.filter((r) => r.pitcher === window.hmPitcher());
  el.replaceChildren();
  if (!rows.length) { el.textContent = 'No pitches tracked.'; return; }
  const W = el.clientWidth || 600, rowH = 24, top = 4, left = 58, right = 60;
  const H = top + rows.length * rowH + 24;
  const tip = window.hmTip(el);
  const x = d3.scaleLinear().domain([0, 100]).range([left, W - right]);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Pitch mix and strike percentage in each count');
  const segs = [['fb_pct', 'Fastball', 'var(--fb)'], ['brk_pct', 'Breaking', 'var(--sl)'], ['ch_pct', 'Changeup', 'var(--ch)']];
  rows.forEach((r, i) => {
    const y = top + i * rowH;
    svg.append('text').attr('x', left - 8).attr('y', y + rowH / 2 + 4).attr('text-anchor', 'end').style('fill', '#e8eef7').style('font-size', '12px').text(r.count);
    let acc = 0;
    segs.forEach(([f, lab, col]) => {
      const v = r[f] || 0; if (!v) return;
      svg.append('rect').attr('x', x(acc)).attr('y', y + 4).attr('width', Math.max(0, x(acc + v) - x(acc) - 1)).attr('height', rowH - 8).attr('rx', 2).style('fill', col)
        .on('mousemove', (ev) => tip.show(ev, [r.count + ': ' + lab + ' ' + v.toFixed(1) + '%', r.pitches + ' pitches · strike % ' + (r.strike_pct == null ? '—' : r.strike_pct.toFixed(1))]))
        .on('mouseleave', () => tip.hide());
      if (x(acc + v) - x(acc) > 32) svg.append('text').attr('x', x(acc) + 5).attr('y', y + rowH / 2 + 4).style('fill', '#0b1220').style('font-size', '10.5px').style('font-weight', 600).style('pointer-events', 'none').text(Math.round(v) + '%');
      acc += v;
    });
    const sp = r.strike_pct;
    if (sp != null) svg.append('text').attr('x', W - right + 8).attr('y', y + rowH / 2 + 4).style('font-size', '12px').style('font-weight', 600)
      .style('fill', sp >= 63 ? '#3ddc97' : sp < 55 ? '#ff5d73' : '#e8eef7').text(sp.toFixed(1) + '%');
  });
  const ax = svg.append('g').attr('class', 'hm-axis').attr('transform', `translate(0,${top + rows.length * rowH + 2})`).call(d3.axisBottom(x).ticks(W < 450 ? 3 : 5).tickFormat((t) => t + '%'));
  ax.selectAll('text').style('fill', '#9fb1c9'); ax.selectAll('path,line').style('stroke', '#24395a');
});

// lost production: share of innings, strikeouts and starts leaving
dash.draw('lostbar', (el) => {
  const d = dash.data('staff_lost');
  if (d.status !== 'ok') { el.textContent = d.status === 'error' ? 'This chart failed to load.' : '—'; return; }
  const ret = d.data.find((r) => !/^Lost/.test(r.group)), lost = d.data.find((r) => /^Lost/.test(r.group));
  if (!ret || !lost) { el.textContent = '—'; return; }
  const items = [['Innings', 'ip_share', ret.ip, lost.ip], ['Strikeouts', 'k_share', ret.k, lost.k], ['Starts', 'gs_share', ret.gs, lost.gs]];
  const W = el.clientWidth || 600, rowH = 46, left = 90, right = 12, top = 6;
  el.replaceChildren();
  const tip = window.hmTip(el);
  const x = d3.scaleLinear().domain([0, 100]).range([left, W - right]);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', top + items.length * rowH + 4).attr('role', 'img').attr('aria-label', 'Share of 2026 innings, strikeouts and starts that return or leave');
  items.forEach(([lab, f, rv, lv], i) => {
    const y = top + i * rowH, lp = lost[f], rp = ret[f];
    svg.append('text').attr('x', left - 10).attr('y', y + 24).attr('text-anchor', 'end').style('fill', '#e8eef7').style('font-size', '13px').style('font-weight', 600).text(lab);
    svg.append('rect').attr('x', x(0)).attr('y', y + 8).attr('width', x(rp) - x(0)).attr('height', 26).attr('rx', 4).style('fill', '#3ddc97')
      .on('mousemove', (ev) => tip.show(ev, ['Returning: ' + rv + ' ' + lab.toLowerCase(), rp.toFixed(1) + '% of the staff']))
      .on('mouseleave', () => tip.hide());
    svg.append('rect').attr('x', x(rp)).attr('y', y + 8).attr('width', x(100) - x(rp)).attr('height', 26).attr('rx', 4).style('fill', '#b30838')
      .on('mousemove', (ev) => tip.show(ev, ['Leaving: ' + lv + ' ' + lab.toLowerCase(), lp.toFixed(1) + '% of the staff']))
      .on('mouseleave', () => tip.hide());
    if (x(rp) - x(0) > 70) svg.append('text').attr('x', x(0) + 8).attr('y', y + 26).style('fill', '#04152e').style('font-size', '12px').style('font-weight', 700).style('pointer-events', 'none').text('Back ' + Math.round(rp) + '%');
    if (x(100) - x(rp) > 70) svg.append('text').attr('x', x(100) - 8).attr('y', y + 26).attr('text-anchor', 'end').style('fill', '#fff').style('font-size', '12px').style('font-weight', 700).style('pointer-events', 'none').text('Gone ' + Math.round(lp) + '%');
  });
});
