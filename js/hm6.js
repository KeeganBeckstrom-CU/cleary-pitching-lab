// ---------- Deep stats, outlook, opponents and dugout cards
(function () {
  const P = () => window.hmPitcher();
  const ok = (d) => d && d.status === 'ok';
  const fail = (el, d) => { el.replaceChildren(); el.textContent = d && d.status === 'error' ? 'This chart failed to load.' : '—'; };
  const num = (v) => (v === null || v === undefined || v === '' || isNaN(+v)) ? null : +v;
  const matchRow = (rows, spec) => {
    const conds = (spec || '').split('&').filter(Boolean).map((kv) => { const i = kv.indexOf('='); return [kv.slice(0, i), kv.slice(i + 1)]; });
    return rows.find((r) => conds.every(([k, v]) => String(r[k]) === v));
  };
  const axisStyle = (g) => { g.selectAll('text').style('fill', 'var(--muted)'); g.selectAll('path,line').style('stroke', 'rgba(122,190,255,.22)'); };

  dash.draw('sv', (el) => {
    const d = dash.data(el.dataset.source);
    if (!ok(d)) { el.textContent = '—'; return; }
    const r = matchRow(d.data, el.dataset.match);
    el.textContent = window.hmFmt(r ? r[el.dataset.field] : null, el.dataset.fmt);
  });

  dash.draw('rvbar', (el) => {
    const d = dash.data('adv_runvalue');
    if (!ok(d)) return fail(el, d);
    const p = P();
    const rows = d.data.filter((r) => r.pitcher === p && r.pitch !== 'All pitches');
    el.replaceChildren();
    if (!rows.length) { el.textContent = 'Not enough pitches.'; return; }
    const W = el.clientWidth || 600, rowH = 30, left = 96, right = 70, top = 8;
    const H = top + rows.length * rowH + 26;
    const ext = Math.max(4, d3.max(rows, (r) => Math.abs(r.per100)) * 1.15);
    const x = d3.scaleLinear().domain([-ext, ext]).range([left, W - right]);
    const tip = window.hmTip(el);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Runs saved per 100 pitches for each of his pitch types');
    const col = { Fastball: 'var(--fb)', Slider: 'var(--sl)', Curveball: 'var(--cb)', Changeup: 'var(--ch)', Cutter: '#7af0ff' };
    rows.forEach((r, i) => {
      const y = top + i * rowH;
      svg.append('text').attr('x', left - 10).attr('y', y + rowH / 2 + 4).attr('text-anchor', 'end').style('fill', 'var(--fg)').style('font-size', '12.5px').text(r.pitch);
      const x0 = x(0), x1 = x(r.per100);
      svg.append('rect').attr('x', Math.min(x0, x1)).attr('y', y + 6).attr('width', Math.max(2, Math.abs(x1 - x0))).attr('height', rowH - 12).attr('rx', 3)
        .style('fill', col[r.pitch] || 'var(--muted)').style('opacity', r.n < 30 ? 0.45 : 0.95)
        .on('mousemove', (ev) => tip.show(ev, [r.pitch + ': ' + (r.per100 > 0 ? '+' : '') + r.per100.toFixed(2) + ' runs / 100', r.n + ' thrown · ' + (r.runs_saved > 0 ? '+' : '') + r.runs_saved.toFixed(1) + ' runs total', r.n < 30 ? 'Small sample' : '']))
        .on('mouseleave', () => tip.hide());
      svg.append('text').attr('x', r.per100 >= 0 ? x1 + 6 : x1 - 6).attr('y', y + rowH / 2 + 4).attr('text-anchor', r.per100 >= 0 ? 'start' : 'end')
        .style('fill', r.per100 >= 0 ? 'var(--good)' : 'var(--bad)').style('font-size', '12px').style('font-weight', 600).text((r.per100 > 0 ? '+' : '') + r.per100.toFixed(1));
    });
    svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', top).attr('y2', top + rows.length * rowH).style('stroke', 'var(--fg)').style('stroke-width', 1.5);
    svg.append('text').attr('x', x(-ext)).attr('y', H - 6).style('fill', 'var(--muted)').style('font-size', '11px').text('◀ costing runs');
    svg.append('text').attr('x', x(ext)).attr('y', H - 6).attr('text-anchor', 'end').style('fill', 'var(--muted)').style('font-size', '11px').text('saving runs ▶');
  });

  dash.draw('flow11', (el) => {
    const d = dash.data('adv_oneone');
    if (!ok(d)) return fail(el, d);
    const p = P();
    const me = d.data.find((r) => r.pitcher === p), st = d.data.find((r) => r.pitcher === 'Staff');
    el.replaceChildren();
    if (!me || !st) { el.textContent = '—'; return; }
    const items = [['After 1-2', 'woba12', 'via12'], ['After 2-1', 'woba21', 'via21']];
    const W = el.clientWidth || 600, left = 90, right = 60, rowH = 26, top = 18;
    const H = top + items.length * (rowH * 2 + 14) + 6;
    const max = Math.max(0.5, ...[me.woba12, me.woba21, st.woba12, st.woba21].map((v) => num(v) || 0)) * 1.1;
    const x = d3.scaleLinear().domain([0, max]).range([left, W - right]);
    const tip = window.hmTip(el);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'wOBA once an at-bat reached 1-2 versus 2-1');
    svg.append('text').attr('x', left).attr('y', 11).style('fill', 'var(--muted)').style('font-size', '11px').text('wOBA of the at-bats   ■ him   ■ staff');
    svg.append('rect').attr('x', left + 128).attr('y', 3).attr('width', 9).attr('height', 9).style('fill', 'var(--cy)');
    svg.append('rect').attr('x', left + 170).attr('y', 3).attr('width', 9).attr('height', 9).style('fill', 'rgba(255,255,255,.35)');
    items.forEach(([lab, f, nf], i) => {
      const y = top + i * (rowH * 2 + 14);
      svg.append('text').attr('x', left - 10).attr('y', y + rowH + 4).attr('text-anchor', 'end').style('fill', 'var(--fg)').style('font-size', '12.5px').style('font-weight', 600).text(lab);
      [[me, 'var(--cy)', 'Him'], [st, 'rgba(255,255,255,.35)', 'Staff']].forEach(([r, c, who], j) => {
        const v = num(r[f]); const yy = y + j * rowH + 3;
        if (v === null) return;
        svg.append('rect').attr('x', x(0)).attr('y', yy).attr('width', Math.max(2, x(v) - x(0))).attr('height', rowH - 6).attr('rx', 3).style('fill', c)
          .on('mousemove', (ev) => tip.show(ev, [who + ' ' + lab.toLowerCase() + ': ' + window.hmFmt(v, 'avg') + ' wOBA', r[nf] + ' at-bats']))
          .on('mouseleave', () => tip.hide());
        svg.append('text').attr('x', x(v) + 6).attr('y', yy + rowH / 2 + 1).style('fill', 'var(--fg)').style('font-size', '11.5px').text(window.hmFmt(v, 'avg') + ' (' + r[nf] + ')');
      });
    });
  });

  dash.draw('fade', (el) => {
    const d = dash.data('adv_fade');
    if (!ok(d)) return fail(el, d);
    const p = P();
    const rows = d.data.filter((r) => r.pitcher === p && r.fb_velo !== null);
    el.replaceChildren();
    if (rows.length < 2) { el.textContent = 'Not enough fastballs to chart.'; return; }
    const W = el.clientWidth || 600, H = 230, m = { t: 18, r: 16, b: 38, l: 40 };
    const x = d3.scalePoint().domain(rows.map((r) => r.bin)).range([m.l, W - m.r]).padding(0.4);
    const ext = d3.extent(rows, (r) => r.fb_velo);
    const y = d3.scaleLinear().domain([Math.floor(ext[0] - 1), Math.ceil(ext[1] + 0.8)]).range([H - m.b, m.t]);
    const tip = window.hmTip(el);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Average fastball velocity in each 15-pitch band of his outings');
    const gy = svg.append('g').attr('class', 'hm-axis').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)));
    gy.select('.domain').remove(); axisStyle(gy);
    const gx = svg.append('g').attr('class', 'hm-axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x));
    axisStyle(gx);
    svg.append('text').attr('x', (m.l + W - m.r) / 2).attr('y', H - 4).attr('text-anchor', 'middle').style('fill', 'var(--muted)').style('font-size', '11px').text('Pitch number in the outing');
    const base = rows[0].fb_velo;
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(base)).attr('y2', y(base)).style('stroke', 'var(--muted)').style('stroke-dasharray', '4 4');
    svg.append('path').datum(rows).attr('d', d3.line().x((r) => x(r.bin)).y((r) => y(r.fb_velo))).style('fill', 'none').style('stroke', 'var(--fb)').style('stroke-width', 2.5);
    svg.selectAll('circle').data(rows).join('circle').attr('cx', (r) => x(r.bin)).attr('cy', (r) => y(r.fb_velo)).attr('r', (r) => r.fb_n >= 8 ? 5.5 : 4)
      .style('fill', (r) => r.drop !== null && r.drop <= -1 ? 'var(--bad)' : 'var(--fb)').style('stroke', '#020817').style('stroke-width', 2)
      .on('mousemove', (ev, r) => tip.show(ev, ['Pitches ' + r.bin + ': ' + r.fb_velo.toFixed(1) + ' mph (' + (r.drop > 0 ? '+' : '') + (r.drop === null ? '—' : r.drop.toFixed(1)) + ')', r.fb_n + ' fastballs · ' + r.pitches + ' pitches', 'Strike % ' + window.hmFmt(r.strike_pct, 'pct') + ' · whiff % ' + window.hmFmt(r.whiff_pct, 'pct')]))
      .on('mouseleave', () => tip.hide());
    svg.selectAll('text.vl').data(rows).join('text').attr('class', 'vl').attr('x', (r) => x(r.bin)).attr('y', (r) => y(r.fb_velo) - 10)
      .attr('text-anchor', 'middle').style('fill', 'var(--fg)').style('font-size', '11px').style('pointer-events', 'none').text((r) => r.fb_velo.toFixed(1));
  });

  dash.draw('fadetxt', (el) => {
    const d = dash.data('adv_fade');
    if (!ok(d)) { el.textContent = '—'; return; }
    const rows = d.data.filter((r) => r.pitcher === P() && r.drop !== null && r.fb_n >= 8);
    const hit = rows.find((r) => r.drop <= -1);
    el.textContent = hit ? 'His fastball is down 1+ mph by pitches ' + hit.bin + ' (' + hit.drop.toFixed(1) + ' mph).' : rows.length > 1 ? 'No band of 8+ fastballs is down a full mph.' : 'Too few fastballs deep in outings to tell.';
  });

  dash.draw('trend', (el) => {
    const d = dash.data('adv_months');
    if (!ok(d)) return fail(el, d);
    const p = P(), f = el.dataset.metric;
    const me = d.data.filter((r) => r.pitcher === p && num(r[f]) !== null && (r.pa >= 5 || f === 'fb_velo')).sort((a, b) => a.m - b.m);
    const st = d.data.filter((r) => r.pitcher === 'Staff' && num(r[f]) !== null).sort((a, b) => a.m - b.m);
    el.replaceChildren();
    if (!me.length) { el.textContent = 'No months with enough batters.'; return; }
    const months = st.map((r) => r.month);
    const W = el.clientWidth || 400, H = 200, m = { t: 14, r: 14, b: 26, l: 40 };
    const x = d3.scalePoint().domain(months).range([m.l, W - m.r]).padding(0.4);
    const all = me.concat(st).map((r) => +r[f]);
    const lo = d3.min(all), hi = d3.max(all), pad = (hi - lo) * 0.15 || 1;
    const y = d3.scaleLinear().domain([lo - pad, hi + pad]).range([H - m.b, m.t]);
    const tip = window.hmTip(el);
    const fmt = (v) => (+v).toFixed(1);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Month-by-month trend for this pitcher and the staff');
    const gy = svg.append('g').attr('class', 'hm-axis').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)));
    gy.select('.domain').remove(); axisStyle(gy);
    const gx = svg.append('g').attr('class', 'hm-axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x)); axisStyle(gx);
    svg.append('path').datum(st).attr('d', d3.line().x((r) => x(r.month)).y((r) => y(r[f]))).style('fill', 'none').style('stroke', 'rgba(255,255,255,.45)').style('stroke-width', 1.5).style('stroke-dasharray', '5 4');
    svg.append('path').datum(me).attr('d', d3.line().x((r) => x(r.month)).y((r) => y(r[f]))).style('fill', 'none').style('stroke', 'var(--cy)').style('stroke-width', 2.5);
    svg.selectAll('circle').data(me).join('circle').attr('cx', (r) => x(r.month)).attr('cy', (r) => y(r[f])).attr('r', 5).style('fill', 'var(--cy)').style('stroke', '#020817').style('stroke-width', 2)
      .on('mousemove', (ev, r) => { const s = st.find((q) => q.month === r.month); tip.show(ev, [r.month + ': ' + fmt(r[f]), 'Staff ' + (s ? fmt(s[f]) : '—'), r.pa + ' batters faced']); })
      .on('mouseleave', () => tip.hide());
    svg.selectAll('text.vl').data(me).join('text').attr('class', 'vl').attr('x', (r) => x(r.month)).attr('y', (r) => y(r[f]) - 10).attr('text-anchor', 'middle')
      .style('fill', 'var(--fg)').style('font-size', '11px').style('pointer-events', 'none').text((r) => fmt(r[f]));
  });

  dash.draw('projchart', (el) => {
    const d = dash.data('adv_projection');
    if (!ok(d)) return fail(el, d);
    const rows = d.data.slice();
    el.replaceChildren();
    const W = el.clientWidth || 600, rowH = 32, left = Math.min(170, W * 0.36), right = 24, top = 22;
    const H = top + rows.length * rowH + 26;
    const lg = d3.mean(rows, (r) => r.fip_proj * r.fip_plus_proj / 100);
    const vals = rows.flatMap((r) => [r.fip_now, r.fip_proj]).concat([lg]);
    const x = d3.scaleLinear().domain([Math.floor(d3.min(vals) - 0.5), Math.ceil(d3.max(vals) + 0.5)]).range([left, W - right]);
    const tip = window.hmTip(el);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Each returning pitcher with his 2026 FIP and projected 2027 FIP');
    svg.append('text').attr('x', left).attr('y', 12).style('fill', 'var(--muted)').style('font-size', '11px').text('FIP (lower is better)   ○ 2026   ● 2027 projection');
    svg.append('line').attr('x1', x(lg)).attr('x2', x(lg)).attr('y1', top - 4).attr('y2', top + rows.length * rowH).style('stroke', 'var(--fg)').style('stroke-dasharray', '4 3');
    svg.append('text').attr('x', x(lg)).attr('y', H - 8).attr('text-anchor', 'middle').style('fill', 'var(--fg)').style('font-size', '11px').text('NAIA avg ' + lg.toFixed(2));
    rows.forEach((r, i) => {
      const y = top + i * rowH + rowH / 2;
      const better = r.fip_proj < lg;
      svg.append('text').attr('x', left - 10).attr('y', y + 4).attr('text-anchor', 'end').style('fill', 'var(--fg)').style('font-size', '12.5px').text(r.label);
      svg.append('line').attr('x1', x(r.fip_now)).attr('x2', x(r.fip_proj)).attr('y1', y).attr('y2', y).style('stroke', 'rgba(255,255,255,.3)').style('stroke-width', 2);
      svg.append('circle').attr('cx', x(r.fip_now)).attr('cy', y).attr('r', 6).style('fill', 'none').style('stroke', 'var(--muted)').style('stroke-width', 2);
      svg.append('circle').attr('cx', x(r.fip_proj)).attr('cy', y).attr('r', 7).style('fill', better ? 'var(--good)' : 'var(--bad)').style('stroke', '#020817').style('stroke-width', 2)
        .on('mousemove', (ev) => tip.show(ev, [r.label, '2026 FIP ' + r.fip_now.toFixed(2) + ' → 2027 ' + r.fip_proj.toFixed(2), 'K% ' + r.k_proj + ' · BB% ' + r.bb_proj + ' (projected)', r.weight_pct + '% his own data · ' + r.role]))
        .on('mouseleave', () => tip.hide());
      svg.append('text').attr('x', x(r.fip_proj)).attr('y', y - 10).attr('text-anchor', 'middle').style('fill', better ? 'var(--good)' : 'var(--bad)').style('font-size', '11px').style('font-weight', 600).text(r.fip_proj.toFixed(2));
    });
  });

  // dugout cards: one pitcher, or all seven
  document.querySelectorAll('.hm-cardmode [data-mode]').forEach((b) => b.addEventListener('click', () => dash.setParams({ cardAll: b.dataset.mode === 'all' ? 'yes' : null })));
  document.querySelectorAll('[data-print-cards]').forEach((b) => b.addEventListener('click', () => { document.body.classList.add('print-cards'); window.print(); }));
  dash.onData(() => {
    const mode = (dash.params() || {}).cardAll ? 'all' : 'one';
    document.querySelectorAll('.hm-cardmode [data-mode]').forEach((b) => {
      b.classList.toggle('on', b.dataset.mode === mode);
      b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false');
    });
  });

  dash.draw('cards', (el) => {
    const c = dash.data('adv_cards'), sp = dash.data('staff_pitchers');
    if (!ok(c) || !ok(sp)) return fail(el, ok(c) ? sp : c);
    const all = !!(dash.params() || {}).cardAll;
    const who = all ? sp.data.filter((r) => r.group === 'Returning').map((r) => r.pitcher) : [P()];
    const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
    el.replaceChildren(...who.map((p) => {
      const pr = sp.data.find((r) => r.pitcher === p) || {};
      const card = mk('article', 'hm-dcard');
      const head = mk('header', 'hm-dcard-h');
      const jersey = mk('div', 'hm-dcard-num', String(pr.num || ''));
      const logo = document.createElement('img'); logo.src = 'img/cu-logo.png'; logo.alt = ''; logo.className = 'hm-dcard-logo';
      const ttl = mk('div', 'hm-dcard-ttl');
      ttl.append(mk('div', 'nm', pr.name || p), mk('div', 'meta', [pr.throws, pr.year, (pr.ip || '—') + ' IP', 'ERA ' + window.hmFmt(pr.era, 'n2'), 'FIP ' + window.hmFmt(pr.fip, 'n2'), 'K ' + window.hmFmt(pr.k_pct, 'pct'), 'BB ' + window.hmFmt(pr.bb_pct, 'pct'), 'FB ' + window.hmFmt(pr.fb_velo, 'n1')].join(' · ')));
      head.append(jersey, ttl, logo);
      card.appendChild(head);
      const rows = c.data.filter((r) => r.pitcher === p).sort((a, b) => a.order - b.order);
      const grid = mk('div', 'hm-dcard-g');
      [...new Set(rows.map((r) => r.section))].forEach((sec) => {
        const box = mk('section', 'hm-dcard-s' + (sec === 'Avoid' || sec === 'Danger zones' ? ' warn' : ''));
        box.appendChild(mk('h5', '', sec));
        const ul = mk('ul');
        rows.filter((r) => r.section === sec).forEach((r) => { const li = mk('li'); li.append(mk('b', '', r.item), document.createTextNode(' ' + r.text)); ul.appendChild(li); });
        box.appendChild(ul);
        grid.appendChild(box);
      });
      card.appendChild(grid);
      return card;
    }));
  });
})();
