window.hmFmt = function (v, f) {
  if (v === null || v === undefined || v === '' || (typeof v === 'number' && isNaN(v))) return '—';
  switch (f) {
    case 'pct': return (+v).toFixed(1) + '%';
    case 'pct0': return Math.round(+v) + '%';
    case 'avg': { const s = (+v).toFixed(3); return s.startsWith('0') ? s.slice(1) : s; }
    case 'int': return String(Math.round(+v));
    case 'n0': return Math.round(+v).toLocaleString();
    case 'n1': return (+v).toFixed(1);
    case 'n2': return (+v).toFixed(2);
    case 'n3': { const t = (+v).toFixed(3); return (+v > 0 ? '+' : '') + t; }
    case 'sn2': return (+v > 0 ? '+' : '') + (+v).toFixed(2);
    case 'bench': return Math.round(+v) + '%';
    case 'date': return d3.utcFormat('%b %-d')(d3.utcParse('%Y-%m-%d')(v));
    default: return String(v);
  }
};
window.hmTip = function (host) {
  let tip = host.querySelector(':scope > .hm-tip');
  if (!tip) { tip = document.createElement('div'); tip.className = 'hm-tip'; host.appendChild(tip); }
  return {
    show(ev, lines) {
      tip.replaceChildren(...lines.filter(Boolean).map((l, i) => { const d = document.createElement('div'); if (i > 0) d.className = 't'; d.textContent = l; return d; }));
      tip.style.display = 'block';
      const r = host.getBoundingClientRect();
      let x = ev.clientX - r.left + 12, y = ev.clientY - r.top + 12;
      const w = tip.offsetWidth, h = tip.offsetHeight;
      if (x + w > r.width) x = Math.max(0, ev.clientX - r.left - w - 12);
      if (y + h > r.height) y = Math.max(0, ev.clientY - r.top - h - 12);
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    },
    hide() { tip.style.display = 'none'; }
  };
};

// single values in text and tiles
dash.draw('v', (el) => {
  const d = dash.data(el.dataset.source);
  if (d.status !== 'ok') { el.textContent = '—'; return; }
  const row = d.data[+(el.dataset.row || 0)];
  el.textContent = window.hmFmt(row ? row[el.dataset.field] : null, el.dataset.fmt);
});

// generic table body: columns come from the header's data-field / data-fmt
dash.draw('tbl', (tb) => {
  const table = tb.closest('table');
  const d = dash.data(table.dataset.source);
  const cols = [...table.querySelectorAll('thead th')].map((th) => ({ f: th.dataset.field, fmt: th.dataset.fmt, cls: th.classList.contains('txt') ? 'txt' : '', min: th.dataset.min, sign: th.hasAttribute('data-sign') }));
  if (d.status !== 'ok') {
    const tr = document.createElement('tr'); const td = document.createElement('td');
    td.colSpan = cols.length; td.textContent = d.status === 'error' ? 'This table failed to load.' : '—';
    tr.appendChild(td); tb.replaceChildren(tr); return;
  }
  let data = d.data;
  if (table.dataset.filter) { const f = table.dataset.filter, v = window.hmPitcher(); data = data.filter((r) => r[f] === v); }
  if (table.dataset.only) { const [f, v] = table.dataset.only.split(':'); data = data.filter((r) => String(r[f]) === v); }
  const rows = data.map((r) => {
    const tr = document.createElement('tr');
    cols.forEach((c, i) => {
      const td = document.createElement('td');
      if (i === 0 && c.f === 'pitch') {
        const dot = document.createElement('i'); dot.className = 'hm-dot';
        dot.style.background = { Fastball: 'var(--fb)', Slider: 'var(--sl)', Curveball: 'var(--cb)', Changeup: 'var(--ch)', Cutter: '#7af0ff' }[r.pitch] || 'var(--muted)';
        td.appendChild(dot); td.appendChild(document.createTextNode(window.hmFmt(r[c.f], c.fmt)));
      } else if ((c.f === 'team' || c.f === 'opp') && window.hmTeamBadge) {
        td.appendChild(window.hmTeamBadge(r[c.f]));
        td.appendChild(document.createTextNode(window.hmFmt(r[c.f], c.fmt)));
      } else {
        td.textContent = window.hmFmt(r[c.f], c.fmt);
      }
      if (c.cls) td.classList.add(c.cls);
      if (c.f === 'value' && r.benchmark != null) td.className = r.value >= r.benchmark ? 'hi' : 'lo';
      if (c.min != null && r[c.f] != null) td.classList.add(+r[c.f] >= +c.min ? 'hi' : 'lo');
      if (c.sign && r[c.f] != null && +r[c.f] !== 0) td.classList.add(+r[c.f] > 0 ? 'hi' : 'lo');
      tr.appendChild(td);
    });
    return tr;
  });
  tb.replaceChildren(...rows);
  // season row: counts add up the games above; rates are the season figure, since averaging the games would be wrong
  if (table.dataset.total) {
    let ft = table.tFoot; if (ft) ft.remove();
    const sd = dash.data(table.dataset.total), f = table.dataset.filter, me = sd.status === 'ok' && sd.data.find((r) => r[f] === window.hmPitcher());
    if (me && data.length) {
      ft = table.createTFoot(); const tr = ft.insertRow();
      cols.forEach((c, i) => {
        const td = tr.insertCell(); if (c.cls) td.classList.add(c.cls);
        td.textContent = i === 0 ? 'Season' : c.f === 'opp' ? data.length + (data.length === 1 ? ' game charted' : ' games charted') : window.hmFmt(c.fmt === 'int' ? data.reduce((a, r) => a + (+r[c.f] || 0), 0) : me[c.f], c.fmt);
      });
    }
  }
});

// location heat grid
dash.draw('heat', (el) => {
  const d = dash.data(el.dataset.source || 'zones');
  if (d.status !== 'ok') { el.textContent = d.status === 'error' ? 'This chart failed to load.' : '—'; return; }
  const name = el.dataset.grid;
  const byP = el.hasAttribute('data-by-pitcher'), who = byP ? window.hmPitcher() : null;
  const cells = d.data.filter((z) => z.grid === name && (!byP || z.pitcher === who));
  if (!cells.length || !d3.sum(cells, (c) => c.n)) { el.replaceChildren(); el.textContent = 'Not enough located pitches of this type.'; return; }
  let lefty = false;
  if (byP) { const sp = dash.data('staff_pitchers'); const pr = sp.status === 'ok' ? sp.data.find((r) => r.pitcher === who) : null; lefty = !!(pr && /^L/.test(pr.throws)); }
  window.hmHeat(el, cells, name, lefty, 320);
});

// one location map: share of pitches in each spot, with the count under it. Also used by the filtered map on the pitcher report.
window.hmHeat = function (el, cells, name, lefty, most) {
  const GL = lefty ? 'arm side' : 'glove side', AR = lefty ? 'glove side' : 'arm side';
  const W = Math.min(el.clientWidth || 260, most), H = W;
  const m = W * 0.24, e = W * 0.06, zx = m + e, zw = W - 2 * m - 2 * e, cw = zw / 3;
  const max = d3.max(cells, (c) => c.n) || 1;
  const color = d3.scaleSequential(d3.interpolateRgb('#123a73', '#e8335f')).domain([0, max]);
  const o0 = 0, o1 = m, o2 = W - m, o3 = W;
  const rect = {
    TL: [o0, o0, o1, o1], T: [o1, o0, o2 - o1, o1], TR: [o2, o0, o3 - o2, o1],
    L: [o0, o1, o1, o2 - o1], R: [o2, o1, o3 - o2, o2 - o1],
    BL: [o0, o2, o1, o3 - o2], B: [o1, o2, o2 - o1, o3 - o2], BR: [o2, o2, o3 - o2, o3 - o2]
  };
  for (let i = 0; i < 5; i++) {
    const x = i === 0 ? m : i === 4 ? zx + zw : zx + (i - 1) * cw, w = (i === 0 || i === 4) ? e : cw;
    rect['e_t' + i] = [x, m, w, e]; rect['e_b' + i] = [x, zx + zw, w, e];
  }
  for (let i = 0; i < 3; i++) { rect['e_l' + i] = [m, zx + i * cw, e, cw]; rect['e_r' + i] = [zx + zw, zx + i * cw, e, cw]; }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) rect['z' + r + c] = [zx + c * cw, zx + r * cw, cw, cw];
  const nameOf = (c) => ({ TL: 'Up, ' + GL, T: 'Above the zone', TR: 'Up, ' + AR, L: GL[0].toUpperCase() + GL.slice(1), R: AR[0].toUpperCase() + AR.slice(1), BL: 'Down, ' + GL, B: 'Below the zone', BR: 'Down, ' + AR }[c.cell] || (c.ring === 'edge' ? 'One ball off the zone' : 'In the zone (' + ['top', 'middle', 'bottom'][c.row] + ', ' + [GL, 'middle', AR][c.col] + ')'));
  const total = d3.sum(cells, (c) => c.n);
  el.replaceChildren();
  const tip = window.hmTip(el);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H + 22).attr('viewBox', `0 0 ${W} ${H + 22}`)
    .attr('role', 'img').attr('aria-label', name + ' location counts by zone');
  const g = svg.selectAll('g.c').data(cells.filter((c) => rect[c.cell])).join('g').attr('class', 'c');
  g.append('rect').attr('x', (c) => rect[c.cell][0] + 1).attr('y', (c) => rect[c.cell][1] + 1)
    .attr('width', (c) => Math.max(0, rect[c.cell][2] - 2)).attr('height', (c) => Math.max(0, rect[c.cell][3] - 2))
    .attr('rx', 3).style('fill', (c) => c.n ? color(c.n) : '#0c1d38').style('stroke', '#020817')
    .on('mousemove', (ev, c) => tip.show(ev, [c.n + ' pitches', nameOf(c), (100 * c.n / total).toFixed(1) + '% of located ' + name.toLowerCase()]))
    .on('mouseleave', () => tip.hide());
  const big = W >= 360, tx = g.filter((c) => c.n > 0 && c.ring !== 'edge').append('text')
    .attr('text-anchor', 'middle').style('fill', (c) => c.n > max * 0.55 ? '#0b1220' : '#e8eef7').style('pointer-events', 'none');
  const cx = (c) => rect[c.cell][0] + rect[c.cell][2] / 2, cy = (c) => rect[c.cell][1] + rect[c.cell][3] / 2, sh = (c) => { const p = 100 * c.n / total; return (p < 1 ? '<1' : Math.round(p)) + '%'; };
  tx.append('tspan').attr('x', cx).attr('y', (c) => cy(c) - (big ? 1 : 0)).style('font-size', big ? '18px' : '14px').style('font-weight', 800).text(sh);
  tx.append('tspan').attr('x', cx).attr('y', (c) => cy(c) + (big ? 16 : 13)).style('font-size', big ? '13px' : '11.5px').style('font-weight', 600).style('opacity', .82).text((c) => c.n);
  svg.append('rect').attr('x', zx).attr('y', zx).attr('width', zw).attr('height', zw).style('fill', 'none').style('stroke', '#e8eef7').style('stroke-width', 1.5).style('pointer-events', 'none');
  svg.append('text').attr('x', 2).attr('y', H + 16).style('fill', '#9fb1c9').style('font-size', '11px').text('◀ ' + GL);
  svg.append('text').attr('x', W - 2).attr('y', H + 16).attr('text-anchor', 'end').style('fill', '#9fb1c9').style('font-size', '11px').text(AR + ' ▶');
};

// pitch mix + strike % by count
dash.draw('countmix', (el) => {
  const d = dash.data('counts');
  if (d.status !== 'ok') { el.textContent = d.status === 'error' ? 'This chart failed to load.' : '—'; return; }
  const rows = d.data;
  const W = el.clientWidth || 600, rowH = 26, top = 6, left = 74, right = 64;
  const H = top + rows.length * rowH + 24;
  el.replaceChildren();
  const tip = window.hmTip(el);
  const x = d3.scaleLinear().domain([0, 100]).range([left, W - right]);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Pitch mix and strike percentage in each count');
  const segs = [['fb_pct', 'Fastball', 'var(--fb)'], ['brk_pct', 'Slider + curveball', 'var(--sl)'], ['ch_pct', 'Changeup', 'var(--ch)']];
  rows.forEach((r, i) => {
    const y = top + i * rowH;
    svg.append('text').attr('x', left - 10).attr('y', y + rowH / 2 + 4).attr('text-anchor', 'end').style('fill', '#e8eef7').style('font-size', '12.5px').text(r.count);
    let acc = 0;
    segs.forEach(([f, lab, col]) => {
      const v = r[f] || 0; if (!v) return;
      svg.append('rect').attr('x', x(acc)).attr('y', y + 4).attr('width', Math.max(0, x(acc + v) - x(acc) - 1)).attr('height', rowH - 8).attr('rx', 2).style('fill', col)
        .on('mousemove', (ev) => tip.show(ev, [r.count + ': ' + lab + ' ' + v.toFixed(1) + '%', r.pitches + ' pitches · strike % ' + r.strike_pct.toFixed(1)]))
        .on('mouseleave', () => tip.hide());
      if (x(acc + v) - x(acc) > 34) svg.append('text').attr('x', x(acc) + 6).attr('y', y + rowH / 2 + 4).style('fill', '#0b1220').style('font-size', '11px').style('font-weight', 600).style('pointer-events', 'none').text(Math.round(v) + '%');
      acc += v;
    });
    const sp = r.strike_pct;
    svg.append('text').attr('x', W - right + 10).attr('y', y + rowH / 2 + 4).style('font-size', '12.5px').style('font-weight', 600)
      .style('fill', sp >= 63 ? '#5fd39a' : sp < 55 ? '#ff6b6b' : '#e8eef7').text(sp.toFixed(1) + '%');
  });
  const ax = svg.append('g').attr('class', 'hm-axis').attr('transform', `translate(0,${top + rows.length * rowH + 2})`)
    .call(d3.axisBottom(x).ticks(W < 450 ? 3 : 5).tickFormat((t) => t + '%'));
  ax.selectAll('text').style('fill', '#9fb1c9');
  ax.selectAll('path,line').style('stroke', '#24395a');
});

// fastball velocity by game
dash.draw('velo', (el) => {
  const d = dash.data('gamelog');
  if (d.status !== 'ok') { el.textContent = d.status === 'error' ? 'This chart failed to load.' : '—'; return; }
  const rows = d.data;
  const W = el.clientWidth || 600, H = 230, m = { t: 16, r: 16, b: 34, l: 40 };
  el.replaceChildren();
  const tip = window.hmTip(el);
  const parse = d3.utcParse('%Y-%m-%d');
  const x = d3.scalePoint().domain(rows.map((r) => r.date)).range([m.l, W - m.r]).padding(0.4);
  const ext = d3.extent(rows, (r) => r.fb_velo);
  const y = d3.scaleLinear().domain([Math.floor(ext[0] - 0.5), Math.ceil(ext[1] + 0.5)]).range([H - m.b, m.t]);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Average fastball velocity in each of his outings');
  const gy = svg.append('g').attr('class', 'hm-axis').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)));
  gy.selectAll('line').style('stroke', '#1c2e48'); gy.select('.domain').remove(); gy.selectAll('text').style('fill', '#9fb1c9');
  const step = W < 520 ? 2 : 1;
  const gx = svg.append('g').attr('class', 'hm-axis').attr('transform', `translate(0,${H - m.b})`)
    .call(d3.axisBottom(x).tickValues(rows.map((r) => r.date).filter((_, i) => i % step === 0)).tickFormat((v) => d3.utcFormat('%b %-d')(parse(v))));
  gx.selectAll('text').style('fill', '#9fb1c9'); gx.selectAll('path,line').style('stroke', '#24395a');
  const avg = d3.mean(rows, (r) => r.fb_velo);
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(avg)).attr('y2', y(avg)).style('stroke', '#6f839f').style('stroke-dasharray', '4 4');
  svg.append('path').datum(rows).attr('d', d3.line().x((r) => x(r.date)).y((r) => y(r.fb_velo))).style('fill', 'none').style('stroke', 'var(--fb)').style('stroke-width', 2.5);
  svg.selectAll('circle').data(rows).join('circle').attr('cx', (r) => x(r.date)).attr('cy', (r) => y(r.fb_velo)).attr('r', 5.5)
    .style('fill', 'var(--fb)').style('stroke', '#020817').style('stroke-width', 2)
    .on('mousemove', (ev, r) => tip.show(ev, [d3.utcFormat('%b %-d')(parse(r.date)) + ' ' + r.opp + ' (' + r.result + ')', 'FB ' + r.fb_velo.toFixed(1) + ' mph · ' + r.pitches + ' pitches', r.k + ' K · ' + r.bb + ' BB · ' + r.hbp + ' HBP · ' + r.h + ' H', 'Strike % ' + r.strike_pct.toFixed(1)]))
    .on('mouseleave', () => tip.hide());
  svg.selectAll('text.vl').data(rows).join('text').attr('class', 'vl').attr('x', (r) => x(r.date)).attr('y', (r) => y(r.fb_velo) - 10)
    .attr('text-anchor', 'middle').style('fill', '#e8eef7').style('font-size', '11px').style('pointer-events', 'none').text((r) => r.fb_velo.toFixed(1));
});
