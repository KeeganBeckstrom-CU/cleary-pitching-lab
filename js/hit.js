// ---------- Hitting Lab: hitter picker, per-hitter values, zone grids, spray, compare, lost production, outlook, cards
(function () {
  const DEF = 'Wesley, B.';
  const SMALL = 60;   // PA below which a hitter is marked as a small sample
  const prm = () => dash.params() || {};
  const ok = (d) => d && d.status === 'ok';
  const num = (v) => (v === null || v === undefined || v === '' || isNaN(+v)) ? null : +v;
  const fail = (el, d) => { el.replaceChildren(); el.textContent = d && d.status === 'error' ? 'This chart failed to load.' : '—'; };
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const fmt = (v, f) => window.hmFmt(v, f);
  // thousands separators for counts on this page
  const base = window.hmFmt;
  window.hmFmt = (v, f) => (f === 'int' && v !== null && v !== undefined && v !== '' && Math.abs(+v) >= 1000) ? Math.round(+v).toLocaleString('en-US') : base(v, f);

  // the generic tables filter on window.hmPitcher(); on this page that means the chosen hitter
  window.hmPitcher = function () { return prm().hitter || DEF; };
  const HIT = () => window.hmPitcher();
  const meOf = (d) => ok(d) ? d.data.find((r) => r.hitter === HIT()) : null;

  // ---- picker + chips
  dash.draw('hsel', (sel) => {
    const d = dash.data('h_hitters');
    const rows = ok(d) ? d.data : [];
    const og = (lab, rs) => { const g = document.createElement('optgroup'); g.label = lab; rs.forEach((r) => g.appendChild(new Option(r.label + ' · ' + r.bats + 'HH · ' + r.pos + ' · ' + r.year, r.hitter))); return g; };
    const by = (a, b) => (b.pa_off || b.pa_syn || 0) - (a.pa_off || a.pa_syn || 0);
    const all = window.labAll();
    sel.replaceChildren(og('Coming back', rows.filter((r) => r.group === 'Returning').sort(by)), ...(all ? [og('Leaving after 2026', rows.filter((r) => r.group !== 'Returning').sort(by))] : []));
    sel.value = HIT();
    sel.onchange = () => dash.setParams({ hitter: sel.value });
  });
  dash.draw('hchips', (el) => {
    const d = dash.data('h_hitters');
    if (!ok(d)) { el.textContent = '—'; return; }
    const cur = HIT();
    const rows = d.data.filter((r) => (r.pa_off || 0) >= 25 && (window.labAll() || r.group === 'Returning')).sort((a, b) => (a.group === 'Returning' ? 0 : 1) - (b.group === 'Returning' ? 0 : 1) || b.pa_off - a.pa_off);
    el.replaceChildren(...rows.map((r) => {
      const b = mk('button', 'hm-pchip' + (r.hitter === cur ? ' on' : '') + (r.group !== 'Returning' ? ' gone' : '')); b.type = 'button';
      b.append(mk('em', '', String(r.num ?? '')), document.createTextNode(r.name.split(' ').slice(-1)[0]));
      b.title = r.group === 'Returning' ? 'Coming back' : 'Leaving after 2026';
      b.onclick = () => dash.setParams({ hitter: r.hitter });
      return b;
    }));
  });

  // ---- one value for the chosen hitter (or a matching row of another table)
  dash.draw('hv', (el) => {
    const d = dash.data(el.dataset.source || 'h_hitters');
    if (!ok(d)) { el.textContent = '—'; return; }
    const sub = el.dataset.sub;
    const row = d.data.find((r) => r.hitter === (el.dataset.who || HIT()) && (!sub || r.split === sub));
    el.textContent = fmt(row ? row[el.dataset.field] : null, el.dataset.fmt);
  });
  dash.onData(() => {
    const d = dash.data('h_hitters'); const r = meOf(d);
    document.querySelectorAll('.hm-jersey b').forEach((b) => { b.textContent = r && r.num != null ? r.num : '—'; });
    document.querySelectorAll('.hm-jersey i').forEach((i) => { i.textContent = r ? r.name.split(' ').slice(-1)[0].toUpperCase() : ''; });
    document.querySelectorAll('[data-hgroup]').forEach((e) => {
      e.textContent = r ? (r.group === 'Returning' ? 'Coming back in 2027' : 'Leaving after 2026') : '';
      e.className = 'hm-hgroup ' + (r && r.group === 'Returning' ? 'back' : 'gone');
    });
  });
  dash.draw('hsample', (el) => {
    const r = meOf(dash.data('h_hitters'));
    if (!r) { el.textContent = '—'; return; }
    const pa = r.pa_off || r.pa_syn || 0;
    el.className = 'hm-sample ' + (pa >= 150 ? 'ok' : pa >= SMALL ? 'mid' : 'low');
    el.textContent = pa >= 150
      ? 'Full-season sample: ' + pa + ' plate appearances. Strikeout and walk rates are real; batting average still swings with luck on balls in play.'
      : pa >= SMALL
        ? pa + ' plate appearances: strikeout rate and plate discipline are starting to mean something; batting average and power are still mostly noise.'
        : 'Small sample: ' + pa + ' plate appearances. Read every number here as a first look, not a scouting verdict.';
  });

  // ---- zone grid (pitcher's view, same grid as the Pitching Lab)
  const METRIC = {
    n: { lab: 'pitches seen', f: 'n', fmt: (v) => String(v), min: 0, lo: '#123a73', hi: '#e8335f' },
    swing_pct: { lab: 'swing %', f: 'swing_pct', fmt: (v) => String(Math.round(v)), min: 5, lo: '#123a73', hi: '#2ee6ff' },
    whiff_pct: { lab: 'whiff % (misses per swing)', f: 'whiff_pct', fmt: (v) => String(Math.round(v)), min: 4, lo: '#123a73', hi: '#ff4d6d', minField: 'swing' },
    slg: { lab: 'slugging on at-bats ending there', f: 'slg', fmt: (v) => fmt(v, 'avg'), min: 3, lo: '#123a73', hi: '#36f1a4', minField: 'ab' }
  };
  // selected zone cells live in the URL (?hz=z00,z01,...) so a filtered view can be shared
  const selCells = () => new Set((prm().hz || '').split(',').filter(Boolean));
  const setCells = (set) => dash.setParams({ hz: set.size ? [...set].join(',') : null });
  const toggleCell = (k) => { const s = selCells(); if (s.has(k)) s.delete(k); else s.add(k); setCells(s); };
  window.hmZoneSel = { selCells, setCells, toggleCell };
  dash.draw('hheat', (el) => {
    const d = dash.data('h_zones'), hd = dash.data('h_hitters');
    if (!ok(d)) return fail(el, d);
    const M = METRIC[el.dataset.metric || 'n'];
    let who = HIT(), bats;
    if (el.dataset.team) { who = 'TEAM_' + el.dataset.team; bats = el.dataset.team; } else { const r = meOf(hd); bats = r ? r.bats : 'R'; }
    const cells = d.data.filter((z) => z.hitter === who);
    if (!cells.length) { el.replaceChildren(); el.textContent = 'No located pitches for this hitter.'; return; }
    const need = (c) => (M.minField === 'swing' ? Math.round((c.swing_pct || 0) * c.n / 100) : M.minField === 'ab' ? (c.ab || 0) : c.n) >= M.min;
    const val = (c) => (need(c) ? num(c[M.f]) : null);
    const vals = cells.map(val).filter((v) => v !== null);
    const max = (M.f === 'n' ? d3.max(vals) : d3.max(vals)) || 1, min0 = M.f === 'n' ? 0 : d3.min(vals) || 0;
    const color = d3.scaleSequential(d3.interpolateRgb(M.lo, M.hi)).domain([min0, max]);
    const W = Math.min(el.clientWidth || 260, 320), H = W;
    const m = W * 0.24, e = W * 0.06, zx = m + e, zw = W - 2 * m - 2 * e, cw = zw / 3;
    const o1 = m, o2 = W - m, o3 = W;
    const rect = { TL: [0, 0, o1, o1], T: [o1, 0, o2 - o1, o1], TR: [o2, 0, o3 - o2, o1], L: [0, o1, o1, o2 - o1], R: [o2, o1, o3 - o2, o2 - o1], BL: [0, o2, o1, o3 - o2], B: [o1, o2, o2 - o1, o3 - o2], BR: [o2, o2, o3 - o2, o3 - o2] };
    for (let i = 0; i < 5; i++) { const x = i === 0 ? m : i === 4 ? zx + zw : zx + (i - 1) * cw, w = (i === 0 || i === 4) ? e : cw; rect['e_t' + i] = [x, m, w, e]; rect['e_b' + i] = [x, zx + zw, w, e]; }
    for (let i = 0; i < 3; i++) { rect['e_l' + i] = [m, zx + i * cw, e, cw]; rect['e_r' + i] = [zx + zw, zx + i * cw, e, cw]; }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) rect['z' + r + c] = [zx + c * cw, zx + r * cw, cw, cw];
    // pitcher's view: left = first-base side = away from a righty, in on a lefty
    const LS = bats === 'L' ? 'in' : 'away', RS = bats === 'L' ? 'away' : 'in';
    const nameOf = (c) => ({ TL: 'Up and ' + LS, T: 'Above the zone', TR: 'Up and ' + RS, L: 'Well ' + LS, R: 'Well ' + RS, BL: 'Down and ' + LS, B: 'Below the zone', BR: 'Down and ' + RS }[c.cell]
      || (c.ring === 'edge' ? 'One ball off the plate' : ['Top', 'Middle', 'Bottom'][+c.cell[1]] + ' third, ' + [LS, 'middle', RS][+c.cell[2]]));
    el.replaceChildren();
    const sel = selCells();
    const tip = window.hmTip(el);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H + 22).attr('viewBox', `0 0 ${W} ${H + 22}`).attr('role', 'img').attr('aria-label', 'Zone grid: ' + M.lab);
    const g = svg.selectAll('g.c').data(cells.filter((c) => rect[c.cell])).join('g').attr('class', 'c');
    g.append('rect').attr('x', (c) => rect[c.cell][0] + 1).attr('y', (c) => rect[c.cell][1] + 1)
      .attr('width', (c) => Math.max(0, rect[c.cell][2] - 2)).attr('height', (c) => Math.max(0, rect[c.cell][3] - 2)).attr('rx', 3)
      .style('fill', (c) => { const v = val(c); return v === null ? '#0c1d38' : color(v); })
      .style('stroke', (c) => sel.has(c.cell) ? '#ffffff' : '#020817').style('stroke-width', (c) => sel.has(c.cell) ? 3 : 1)
      .style('opacity', (c) => !sel.size || sel.has(c.cell) ? 1 : 0.45).style('cursor', 'pointer')
      .on('click', (ev, c) => { tip.hide(); toggleCell(c.cell); })
      .on('mousemove', (ev, c) => tip.show(ev, [nameOf(c), c.n + ' pitches seen · swing ' + fmt(c.swing_pct, 'pct0') + ' · whiff ' + fmt(c.whiff_pct, 'pct0'),
        (c.ab ? c.ab + ' at-bats ended here: ' + fmt(c.avg, 'avg') + ' AVG, ' + fmt(c.slg, 'avg') + ' SLG' : 'No at-bats ended here'), c.take_k ? c.take_k + ' called strikes taken' : '', sel.has(c.cell) ? 'Click to remove from the filter' : 'Click to add to the filter']))
      .on('mouseleave', () => tip.hide());
    g.filter((c) => val(c) !== null && c.ring !== 'edge').append('text')
      .attr('x', (c) => rect[c.cell][0] + rect[c.cell][2] / 2).attr('y', (c) => rect[c.cell][1] + rect[c.cell][3] / 2 + 4)
      .attr('text-anchor', 'middle').style('fill', (c) => (val(c) - min0) > (max - min0) * 0.6 ? '#0b1220' : '#e8eef7')
      .style('font-size', (c) => Math.min(12.5, (c.ring === 'zone' ? cw : m) * 0.3).toFixed(1) + 'px').style('font-weight', 600).style('pointer-events', 'none').text((c) => M.fmt(val(c)));
    svg.append('rect').attr('x', zx).attr('y', zx).attr('width', zw).attr('height', zw).style('fill', 'none').style('stroke', '#e8eef7').style('stroke-width', 1.5).style('pointer-events', 'none');
    svg.append('text').attr('x', 2).attr('y', H + 16).style('fill', '#9fb1c9').style('font-size', '11px').text('◀ ' + LS);
    svg.append('text').attr('x', W - 2).attr('y', H + 16).attr('text-anchor', 'end').style('fill', '#9fb1c9').style('font-size', '11px').text(RS + ' ▶');
  });

  // ---- box by box: AVG / SLG in each of the nine strike-zone boxes (pitcher's view)
  dash.draw('hbox', (el) => {
    const d = dash.data('h_zones'), hd = dash.data('h_hitters');
    if (!ok(d)) return fail(el, d);
    const r = meOf(hd), bats = r ? r.bats : 'R';
    const cells = d.data.filter((z) => z.hitter === HIT() && z.ring === 'zone');
    if (!cells.length) { el.replaceChildren(); el.textContent = 'No located pitches for this hitter.'; return; }
    const sel = selCells();
    const LS = bats === 'L' ? 'in' : 'away', RS = bats === 'L' ? 'away' : 'in';
    const MIN = 3;
    const slgs = cells.filter((c) => c.ab >= MIN).map((c) => num(c.slg));
    const color = d3.scaleSequential(d3.interpolateRgb('#123a73', '#36f1a4')).domain([0, Math.max(0.6, d3.max(slgs) || 0.6)]);
    const W = Math.min(el.clientWidth || 360, 420), cw = W / 3;
    el.replaceChildren();
    const tip = window.hmTip(el);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', W + 22).attr('viewBox', `0 0 ${W} ${W + 22}`).attr('role', 'img').attr('aria-label', 'Average and slugging in each strike-zone box');
    const g = svg.selectAll('g.b').data(cells).join('g').attr('class', 'b')
      .attr('transform', (c) => `translate(${+c.cell[2] * cw},${+c.cell[1] * cw})`).style('cursor', 'pointer')
      .on('click', (ev, c) => { tip.hide(); toggleCell(c.cell); })
      .on('mousemove', (ev, c) => tip.show(ev, [c.where, c.ab ? c.h + ' for ' + c.ab + ' · ' + fmt(c.avg, 'avg') + ' AVG · ' + fmt(c.slg, 'avg') + ' SLG' : 'No at-bats ended here',
        c.n + ' pitches · swing ' + fmt(c.swing_pct, 'pct0') + ' · whiff ' + fmt(c.whiff_pct, 'pct0'), c.hard ? c.hard + ' hard-hit' : '', sel.has(c.cell) ? 'Click to remove from the filter' : 'Click to add to the filter']))
      .on('mouseleave', () => tip.hide());
    const thin = (c) => (c.ab || 0) < MIN;
    g.append('rect').attr('x', 2).attr('y', 2).attr('width', cw - 4).attr('height', cw - 4).attr('rx', 6)
      .style('fill', (c) => thin(c) ? '#0c1d38' : color(num(c.slg) || 0))
      .style('stroke', (c) => sel.has(c.cell) ? '#ffffff' : '#020817').style('stroke-width', (c) => sel.has(c.cell) ? 3 : 1)
      .style('opacity', (c) => !sel.size || sel.has(c.cell) ? 1 : 0.45);
    const ink = (c) => !thin(c) && (num(c.slg) || 0) > color.domain()[1] * 0.6 ? '#0b1220' : '#e8eef7';
    const fs = Math.max(11, Math.min(20, cw * 0.17));
    g.append('text').attr('x', cw / 2).attr('y', cw / 2 - fs * 0.35).attr('text-anchor', 'middle').style('fill', ink).style('font-size', fs + 'px').style('font-weight', 700).style('pointer-events', 'none')
      .text((c) => c.ab ? fmt(c.avg, 'avg') : '—');
    g.append('text').attr('x', cw / 2).attr('y', cw / 2 + fs * 0.75).attr('text-anchor', 'middle').style('fill', ink).style('font-size', (fs * 0.62) + 'px').style('font-weight', 600).style('pointer-events', 'none')
      .text((c) => c.ab ? fmt(c.slg, 'avg') + ' SLG' : '');
    g.append('text').attr('x', cw / 2).attr('y', cw / 2 + fs * 1.6).attr('text-anchor', 'middle').style('fill', ink).style('opacity', 0.75).style('font-size', (fs * 0.55) + 'px').style('pointer-events', 'none')
      .text((c) => c.ab ? c.h + '-for-' + c.ab : c.n + ' pitches');
    svg.append('text').attr('x', 2).attr('y', W + 16).style('fill', '#9fb1c9').style('font-size', '11px').text('◀ ' + LS);
    svg.append('text').attr('x', W - 2).attr('y', W + 16).attr('text-anchor', 'end').style('fill', '#9fb1c9').style('font-size', '11px').text(RS + ' ▶');
  });

  // ---- zone filter: click cells (or a preset) and get the combined line for just those spots
  const PRESETS = {
    zone: { lab: 'Strike zone', f: (c) => c.ring === 'zone' },
    chase: { lab: 'Chase (off the plate)', f: (c) => c.ring !== 'zone' },
    heart: { lab: 'Heart', f: (c) => c.cell === 'z11' },
    up: { lab: 'Up', f: (c) => /^z0|^e_t|^T/.test(c.cell) },
    down: { lab: 'Down', f: (c) => /^z2|^e_b|^B/.test(c.cell) },
    inside: { lab: 'In', f: null },
    away: { lab: 'Away', f: null }
  };
  dash.draw('hzsel', (el) => {
    const d = dash.data('h_zones'), hd = dash.data('h_hitters');
    if (!ok(d)) return fail(el, d);
    const r = meOf(hd), bats = r ? r.bats : 'R';
    const cells = d.data.filter((z) => z.hitter === HIT());
    const sel = selCells();
    // pitcher's view: the left side is away from a righty, in on a lefty
    const left = (c) => /^z.0$|^e_l|^e_[tb]0$|^(TL|L|BL)$/.test(c.cell), right = (c) => /^z.2$|^e_r|^e_[tb]4$|^(TR|R|BR)$/.test(c.cell);
    PRESETS.inside.f = bats === 'L' ? left : right;
    PRESETS.away.f = bats === 'L' ? right : left;
    el.replaceChildren();
    const bar = mk('div', 'hm-cchips hm-zsel-bar');
    Object.entries(PRESETS).forEach(([k, p]) => {
      const keys = cells.filter(p.f).map((c) => c.cell);
      const on = keys.length && keys.length === sel.size && keys.every((x) => sel.has(x));
      const b = mk('button', 'hm-cchip' + (on ? ' on' : ''), p.lab); b.type = 'button';
      b.addEventListener('click', () => setCells(on ? new Set() : new Set(keys)));
      bar.appendChild(b);
    });
    const clr = mk('button', 'hm-cchip', 'Clear'); clr.type = 'button'; clr.disabled = !sel.size;
    clr.addEventListener('click', () => setCells(new Set())); bar.appendChild(clr);
    el.appendChild(bar);
    const picked = cells.filter((c) => sel.has(c.cell));
    if (!picked.length) { el.appendChild(mk('p', 'hm-sub hm-zsel-empty', 'Click any cell in the grids above (or pick a preset) to see his AVG, SLG and power on at-bats that ended in just those spots. Click more cells to add them; click again to drop one.')); return; }
    const sum = (f) => picked.reduce((a, c) => a + (num(c[f]) || 0), 0);
    const n = sum('n'), ab = sum('ab'), h = sum('h');
    const tb = picked.reduce((a, c) => a + Math.round((num(c.slg) || 0) * (c.ab || 0)), 0);
    const sw = picked.reduce((a, c) => a + (num(c.swing_pct) || 0) * c.n / 100, 0);
    const wh = picked.reduce((a, c) => a + (num(c.whiff_pct) || 0) * (num(c.swing_pct) || 0) * c.n / 10000, 0);
    const avg = ab ? h / ab : null, slg = ab ? tb / ab : null, iso = ab ? (tb - h) / ab : null;
    const bip = sum('bip'), hard = sum('hard');
    const tiles = mk('div', 'hm-tiles hm-zsel-tiles');
    const tile = (lab, big, note) => { const t = mk('div', 'hm-tile'); t.append(mk('div', 'lab', lab), mk('div', 'big', big), mk('div', 'note', note || '')); tiles.appendChild(t); };
    tile('AVG', fmt(avg, 'avg'), h + ' for ' + ab);
    tile('SLG', fmt(slg, 'avg'), tb + ' total bases');
    tile('ISO', fmt(iso, 'avg'), 'Raw power: SLG minus AVG');
    tile('Hard-hit', String(hard), bip ? hard + ' of ' + bip + ' balls in play' : 'No balls in play');
    tile('Pitches', String(n), 'Swing ' + (n ? Math.round(sw / n * 100) : 0) + '% · whiff ' + (sw ? Math.round(wh / sw * 100) : 0) + '%');
    el.appendChild(tiles);
    const names = picked.length === cells.length ? 'every located spot' : picked.length + ' cell' + (picked.length > 1 ? 's' : '');
    el.appendChild(mk('p', 'hm-sub', 'Filter: ' + names + '.' + (ab < 10 ? ' Only ' + ab + ' at-bats ended here, so treat these as a first look.' : '')));
  });

  // ---- spray fan: pull / center / opposite field, all balls in play and in the air
  dash.draw('hspray', (el) => {
    const d = dash.data(el.dataset.source || 'h_hitters');
    if (!ok(d)) return fail(el, d);
    const r = el.dataset.who ? d.data.find((x) => x.hitter === el.dataset.who) : meOf(d);
    if (!r || !r.sprayed) { el.replaceChildren(); el.textContent = 'No balls in play with a field zone yet.'; return; }
    const bats = r.bats || 'R';
    const W = Math.min(el.clientWidth || 320, 340), H = W * 0.78, cx = W / 2, cy = H - 10, R = H - 22;
    el.replaceChildren();
    const tip = window.hmTip(el);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Spray chart: pull, center and opposite field');
    // left field is drawn on the left; a righty pulls to left field
    const parts = bats === 'L' ? [['oppo', 'Opposite field (LF)'], ['cent', 'Center'], ['pull', 'Pull side (RF)']] : [['pull', 'Pull side (LF)'], ['cent', 'Center'], ['oppo', 'Opposite field (RF)']];
    const a0 = -Math.PI / 4, step = Math.PI / 6;
    const col = { pull: '#ff8a5b', cent: '#2ee6ff', oppo: '#b48cff' };
    const max = Math.max(r.pull_pct || 0, r.cent_pct || 0, r.oppo_pct || 0) || 1;
    parts.forEach(([k, lab], i) => {
      const s = a0 + i * step, e = s + step, v = r[k + '_pct'] || 0;
      const arc = d3.arc().innerRadius(R * 0.18).outerRadius(R).startAngle(s).endAngle(e);
      svg.append('path').attr('transform', `translate(${cx},${cy})`).attr('d', arc()).style('fill', col[k]).style('fill-opacity', 0.15 + 0.7 * v / max).style('stroke', '#020817').style('stroke-width', 2)
        .on('mousemove', (ev) => tip.show(ev, [lab, Math.round(v) + '% of his ' + r.sprayed + ' balls in play with a field zone', k === 'pull' ? 'In the air: ' + fmt(r.pull_air_pct, 'pct0') + ' pulled' : k === 'oppo' ? 'In the air: ' + fmt(r.oppo_air_pct, 'pct0') + ' the other way' : '']))
        .on('mouseleave', () => tip.hide());
      const mid = (s + e) / 2, tr = R * 0.62;
      svg.append('text').attr('x', cx + tr * Math.sin(mid)).attr('y', cy - tr * Math.cos(mid) + 6).attr('text-anchor', 'middle').style('fill', '#fff').style('font', '700 20px var(--font-display)').style('pointer-events', 'none').text(Math.round(v) + '%');
      svg.append('text').attr('x', cx + (R + 2) * Math.sin(mid)).attr('y', cy - (R + 2) * Math.cos(mid) - 2).attr('text-anchor', 'middle').style('fill', '#9fb1c9').style('font-size', '10.5px').style('pointer-events', 'none').text(k === 'pull' ? 'PULL' : k === 'oppo' ? 'OPPO' : 'CENTER');
    });
    svg.append('path').attr('d', `M${cx},${cy} l-8,-8 l8,-8 l8,8 z`).style('fill', '#fff');
  });

  // ---- horizontal bars: one stat across all hitters (min PA), hitter highlighted
  dash.draw('hrank', (el) => {
    const d = dash.data('h_hitters');
    if (!ok(d)) return fail(el, d);
    const f = el.dataset.field, f2 = el.dataset.fmt || 'pct', better = el.dataset.better || 'hi';
    const rows = d.data.filter((r) => (r.pa_off || 0) >= SMALL && num(r[f]) !== null).sort((a, b) => better === 'hi' ? b[f] - a[f] : a[f] - b[f]);
    const W = el.clientWidth || 520, rowH = 22, left = 112, right = 52;
    el.replaceChildren();
    const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => r[f]) || 1]).range([left, W - right]);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', rows.length * rowH + 4).attr('role', 'img').attr('aria-label', el.dataset.label || f);
    rows.forEach((r, i) => {
      const y = i * rowH, me = r.hitter === HIT();
      svg.append('text').attr('x', left - 8).attr('y', y + 15).attr('text-anchor', 'end').style('fill', me ? '#fff' : '#9fb1c9').style('font-size', '12px').style('font-weight', me ? 700 : 400).text(r.name.split(' ').slice(-1)[0] + (r.group !== 'Returning' ? ' ✝' : ''));
      svg.append('rect').attr('x', left).attr('y', y + 4).attr('width', Math.max(1, x(r[f]) - left)).attr('height', rowH - 8).attr('rx', 3)
        .style('fill', me ? 'url(#hgrad)' : (r.group === 'Returning' ? 'rgba(46,230,255,.45)' : 'rgba(165,184,214,.25)'));
      svg.append('text').attr('x', x(r[f]) + 6).attr('y', y + 15).style('fill', me ? '#fff' : '#c6d4ea').style('font-size', '11.5px').style('font-weight', 600).text(fmt(r[f], f2));
    });
    const defs = svg.append('defs').append('linearGradient').attr('id', 'hgrad');
    defs.append('stop').attr('offset', 0).attr('stop-color', '#2ee6ff'); defs.append('stop').attr('offset', 1).attr('stop-color', '#ff2e63');
  });

  // ---- Compare board
  const table = () => document.getElementById('tbl-hcompare');
  const heads = () => { const t = table(); return t ? [...t.querySelectorAll('thead th')] : []; };
  const cat = () => prm().hcCat || 'res';
  const grp = () => prm().hcGroup || 'All';
  const t0 = table();
  if (t0) t0.addEventListener('click', (ev) => {
    const th = ev.target.closest('thead th'); if (!th) return;
    const p = prm(), f = th.dataset.field;
    const dir = p.hcSort === f ? (p.hcDir === 'asc' ? 'desc' : 'asc') : (th.dataset.better === 'lo' || !th.dataset.cat ? 'asc' : 'desc');
    dash.setParams({ hcSort: f, hcDir: dir });
  });
  document.querySelectorAll('.hm-cchip[data-hcat]').forEach((b) => b.addEventListener('click', () => {
    const first = heads().find((th) => th.dataset.cat === b.dataset.hcat && th.dataset.better);
    dash.setParams({ hcCat: b.dataset.hcat, hcSort: first ? first.dataset.field : 'label', hcDir: first && first.dataset.better === 'lo' ? 'asc' : 'desc' });
  }));
  document.querySelectorAll('.hm-cgrp [data-hgrp]').forEach((b) => b.addEventListener('click', () => dash.setParams({ hcGroup: b.dataset.hgrp })));
  dash.onData(() => {
    document.querySelectorAll('.hm-cchip[data-hcat]').forEach((b) => { const on = b.dataset.hcat === cat(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('.hm-cgrp [data-hgrp]').forEach((b) => { const on = b.dataset.hgrp === grp(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  });
  const tint = (t) => t === null ? '' : t >= 0.5 ? `rgba(54,241,164,${((t - 0.5) * 0.6).toFixed(3)})` : `rgba(255,77,109,${((0.5 - t) * 0.6).toFixed(3)})`;
  dash.draw('hcmp', (tb) => {
    const d = dash.data('h_hitters');
    if (!ok(d)) { tb.replaceChildren(); return; }
    const p = prm(), c = cat(), sort = p.hcSort || 'woba_off', dir = p.hcDir || 'desc';
    const hs = heads();
    hs.forEach((th) => {
      th.classList.toggle('cx', !!th.dataset.cat && th.dataset.cat !== c);
      const on = th.dataset.field === sort;
      th.classList.toggle('sorted', on); th.classList.toggle('asc', on && dir === 'asc');
      th.setAttribute('aria-sort', on ? (dir === 'asc' ? 'ascending' : 'descending') : 'none');
    });
    const rows = d.data.filter((r) => (grp() === 'All' || r.group === 'Returning') && (r.pa_off || 0) > 0);
    rows.sort((a, b) => {
      const x = num(a[sort]), y = num(b[sort]);
      if (x === null && y === null) return String(a[sort] || '').localeCompare(String(b[sort] || '')) * (dir === 'asc' ? 1 : -1);
      if (x === null) return 1; if (y === null) return -1;
      return dir === 'asc' ? x - y : y - x;
    });
    const scales = {};
    hs.forEach((th) => {
      if (!th.dataset.better) return;
      const v = rows.filter((r) => (r.pa_off || 0) >= SMALL).map((r) => num(r[th.dataset.field])).filter((x) => x !== null);
      scales[th.dataset.field] = v.length > 1 && Math.max(...v) > Math.min(...v) ? [Math.min(...v), Math.max(...v)] : null;
    });
    tb.replaceChildren(...rows.map((r) => {
      const tr = mk('tr'); if (r.group !== 'Returning') tr.classList.add('gone');
      hs.forEach((th) => {
        const f = th.dataset.field, td = mk('td');
        if (th.dataset.cat && th.dataset.cat !== c) td.classList.add('cx');
        if (f === 'label') {
          td.classList.add('cname');
          const a = mk('a', '', r.label + ((r.pa_off || 0) < SMALL ? ' †' : '')); a.href = '#v-staff'; a.onclick = () => dash.setParams({ hitter: r.hitter });
          td.appendChild(a);
          if (r.group !== 'Returning') td.appendChild(mk('span', 'hm-gone', 'gone'));
        } else if (!th.dataset.fmt) { td.textContent = r[f] ?? '—'; } else {
          td.textContent = fmt(r[f], th.dataset.fmt);
          const sc = scales[f], v = num(r[f]);
          if (sc && v !== null && (r.pa_off || 0) >= SMALL) {
            let t = Math.max(0, Math.min(1, (v - sc[0]) / (sc[1] - sc[0]))); if (th.dataset.better === 'lo') t = 1 - t;
            td.style.background = tint(t); if (t >= 0.999) td.classList.add('best'); if (t <= 0.001) td.classList.add('worst');
          }
        }
        tr.appendChild(td);
      });
      return tr;
    }));
  });
  dash.draw('hh2hsel', (sel) => {
    const d = dash.data('h_hitters'); const slot = sel.dataset.slot;
    const rows = ok(d) ? d.data.filter((r) => (r.pa_off || 0) > 0) : [];
    const og = (lab, rs) => { const g = document.createElement('optgroup'); g.label = lab; rs.forEach((r) => g.appendChild(new Option(r.label + ' · ' + r.ab_off + ' AB', r.hitter))); return g; };
    sel.replaceChildren(og('Coming back', rows.filter((r) => r.group === 'Returning')), og('Leaving after 2026', rows.filter((r) => r.group !== 'Returning')));
    sel.value = prm()[slot] || (slot === 'hA' ? 'Wesley, B.' : 'Seman, B.');
    sel.onchange = () => dash.setParams({ [slot]: sel.value });
  });
  dash.draw('hh2h', (el) => {
    const d = dash.data('h_hitters');
    if (!ok(d)) return fail(el, d);
    const p = prm();
    const A = d.data.find((r) => r.hitter === (p.hA || 'Wesley, B.')), B = d.data.find((r) => r.hitter === (p.hB || 'Seman, B.'));
    if (!A || !B) { el.textContent = 'Pick two hitters.'; return; }
    const chipName = {}; document.querySelectorAll('.hm-cchip[data-hcat]').forEach((b) => { chipName[b.dataset.hcat] = b.textContent; });
    const groups = [];
    heads().filter((th) => th.dataset.cat || th.dataset.field === 'ab_off').forEach((th) => { const cat = th.dataset.cat || 'vol'; let g = groups.find((x) => x.cat === cat); if (!g) { g = { cat, ths: [] }; groups.push(g); } g.ths.push(th); });
    let wa = 0, wb = 0; const frag = [];
    const head = mk('div', 'hm-h2h-head'), score = mk('div', 'score');
    const who = (c, r) => { const x = mk('div', c, r.label); x.append(mk('small', 'hm-ab', r.ab_off + ' at-bats')); return x; }; head.append(who('a', A), score, who('b', B)); frag.push(head);
    groups.forEach((g) => {
      frag.push(mk('div', 'hm-h2h-grp', chipName[g.cat] || g.cat));
      g.ths.forEach((th) => {
        const f = th.dataset.field, better = th.dataset.better, va = num(A[f]), vb = num(B[f]);
        const vals = d.data.map((r) => num(r[f])).filter((v) => v !== null);
        const lo = Math.min(0, ...vals), hi = Math.max(...vals);
        const w = (v) => (v === null || hi <= lo) ? 0 : Math.max(2, 100 * (v - lo) / (hi - lo));
        let win = null;
        if (better && g.cat !== 'vol' && va !== null && vb !== null && va !== vb) win = (better === 'hi') === (va > vb) ? 'a' : 'b';
        if (win === 'a') wa++; if (win === 'b') wb++;
        const row = mk('div', 'hm-h2h-row' + (win ? ' win-' + win : ''));
        const ba = mk('div', 'bar a'), ia = mk('i'); ia.style.width = w(va) + '%'; ba.appendChild(ia);
        const bb = mk('div', 'bar b'), ib = mk('i'); ib.style.width = w(vb) + '%'; bb.appendChild(ib);
        row.append(mk('div', 'v a', fmt(A[f], th.dataset.fmt)), ba, mk('div', 'lab', th.textContent), bb, mk('div', 'v b', fmt(B[f], th.dataset.fmt)));
        frag.push(row);
      });
    });
    score.textContent = wa + ' – ' + wb;
    frag.push(mk('div', 'hm-h2h-note', 'Stats won: ' + A.name + ' ' + wa + ', ' + B.name + ' ' + wb + '. Volume stats (AB, PA, games) have no winner.' +
      (((A.pa_off || 0) < SMALL || (B.pa_off || 0) < SMALL) ? ' One of these hitters had fewer than ' + SMALL + ' plate appearances, so most rates are noise.' : '')));
    el.replaceChildren(...frag);
  });

  // ---- Lost production bars
  dash.draw('hlostbar', (el) => {
    const d = dash.data('h_lost');
    if (!ok(d)) return fail(el, d);
    const ret = d.data.find((r) => !/^Lost/.test(r.group)), lost = d.data.find((r) => /^Lost/.test(r.group));
    const items = [['Plate appearances', 'pa'], ['Hits', 'h'], ['Extra-base hits', 'xbh'], ['Home runs', 'hr'], ['RBI', 'rbi'], ['Runs', 'r'], ['Walks', 'bb'], ['Stolen bases', 'sb']];
    const W = el.clientWidth || 600, rowH = 40, left = 130, right = 12, top = 4;
    el.replaceChildren();
    const tip = window.hmTip(el);
    const x = d3.scaleLinear().domain([0, 100]).range([left, W - right]);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', top + items.length * rowH + 4).attr('role', 'img').attr('aria-label', 'Share of 2026 production that returns or leaves');
    items.forEach(([lab, f], i) => {
      const y = top + i * rowH, rp = ret[f + '_share'], lp = lost[f + '_share'];
      svg.append('text').attr('x', left - 10).attr('y', y + 22).attr('text-anchor', 'end').style('fill', '#e8eef7').style('font-size', '12.5px').style('font-weight', 600).text(lab);
      svg.append('rect').attr('x', x(0)).attr('y', y + 7).attr('width', Math.max(0, x(rp) - x(0))).attr('height', 24).attr('rx', 4).style('fill', '#3ddc97')
        .on('mousemove', (ev) => tip.show(ev, ['Coming back: ' + ret[f] + ' ' + lab.toLowerCase(), rp.toFixed(1) + '% of the team'])).on('mouseleave', () => tip.hide());
      svg.append('rect').attr('x', x(rp)).attr('y', y + 7).attr('width', Math.max(0, x(100) - x(rp))).attr('height', 24).attr('rx', 4).style('fill', '#b30838')
        .on('mousemove', (ev) => tip.show(ev, ['Leaving: ' + lost[f] + ' ' + lab.toLowerCase(), lp.toFixed(1) + '% of the team'])).on('mouseleave', () => tip.hide());
      if (x(rp) - x(0) > 64) svg.append('text').attr('x', x(0) + 8).attr('y', y + 23).style('fill', '#04152e').style('font-size', '12px').style('font-weight', 700).style('pointer-events', 'none').text('Back ' + Math.round(rp) + '%');
      if (x(100) - x(rp) > 64) svg.append('text').attr('x', x(100) - 8).attr('y', y + 23).attr('text-anchor', 'end').style('fill', '#fff').style('font-size', '12px').style('font-weight', 700).style('pointer-events', 'none').text('Gone ' + Math.round(lp) + '%');
    });
  });

  // ---- 2027 projection dumbbells (wOBA, higher is better)
  dash.draw('hproj', (el) => {
    const d = dash.data('h_projection'), t = dash.data('h_team');
    if (!ok(d) || !ok(t)) return fail(el, ok(d) ? t : d);
    const rows = d.data.filter((r) => r.pa >= 10);
    const lg = t.data[0].woba_off;
    el.replaceChildren();
    const W = el.clientWidth || 600, rowH = 32, left = Math.min(180, W * 0.38), right = 24, top = 22, H = top + rows.length * rowH + 26;
    const vals = rows.flatMap((r) => [r.woba_now, r.woba_proj]).concat([lg, 0.3]);
    const x = d3.scaleLinear().domain([Math.max(0, d3.min(vals) - 0.03), d3.max(vals) + 0.03]).range([left, W - right]);
    const tip = window.hmTip(el);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Each returning hitter with his 2026 wOBA and projected 2027 wOBA');
    svg.append('text').attr('x', left).attr('y', 12).style('fill', 'var(--muted)').style('font-size', '11px').text('wOBA (higher is better)   ○ 2026   ● 2027 projection');
    svg.append('line').attr('x1', x(lg)).attr('x2', x(lg)).attr('y1', top - 4).attr('y2', top + rows.length * rowH).style('stroke', 'var(--fg)').style('stroke-dasharray', '4 3');
    svg.append('text').attr('x', x(lg)).attr('y', H - 8).attr('text-anchor', 'middle').style('fill', 'var(--fg)').style('font-size', '11px').text('2026 team ' + fmt(lg, 'avg'));
    const pr = dash.data('h_priors');
    if (ok(pr) && pr.data[0]) {
      const bq = pr.data[0].bench;
      svg.append('line').attr('x1', x(bq)).attr('x2', x(bq)).attr('y1', top - 4).attr('y2', top + rows.length * rowH).style('stroke', 'var(--muted)').style('stroke-dasharray', '2 4');
      svg.append('text').attr('x', x(bq)).attr('y', H - 8).attr('text-anchor', 'middle').style('fill', 'var(--muted)').style('font-size', '11px').text('part-timers ' + fmt(bq, 'avg'));
    }
    rows.forEach((r, i) => {
      const y = top + i * rowH + rowH / 2, good = r.woba_proj >= lg;
      svg.append('text').attr('x', left - 10).attr('y', y + 4).attr('text-anchor', 'end').style('fill', 'var(--fg)').style('font-size', '12.5px').text(r.label);
      svg.append('line').attr('x1', x(r.woba_now)).attr('x2', x(r.woba_proj)).attr('y1', y).attr('y2', y).style('stroke', 'rgba(255,255,255,.3)').style('stroke-width', 2);
      svg.append('circle').attr('cx', x(r.woba_now)).attr('cy', y).attr('r', 6).style('fill', 'none').style('stroke', 'var(--muted)').style('stroke-width', 2);
      svg.append('circle').attr('cx', x(r.woba_proj)).attr('cy', y).attr('r', 7).style('fill', good ? 'var(--good)' : 'var(--bad)').style('stroke', '#020817').style('stroke-width', 2)
        .on('mousemove', (ev) => tip.show(ev, [r.label, '2026 wOBA ' + fmt(r.woba_now, 'avg') + ' → 2027 ' + fmt(r.woba_proj, 'avg'), 'K% ' + r.k_proj + ' · BB% ' + r.bb_proj + ' (projected)', r.pa + ' PA in 2026 · ' + r.weight_pct + '% his own data · ' + r.role]))
        .on('mouseleave', () => tip.hide());
      svg.append('text').attr('x', x(r.woba_proj)).attr('y', y - 10).attr('text-anchor', 'middle').style('fill', good ? 'var(--good)' : 'var(--bad)').style('font-size', '11px').style('font-weight', 600).text(fmt(r.woba_proj, 'avg'));
    });
  });

  // ---- dugout cards (facts only)
  document.querySelectorAll('.hm-cardmode [data-hmode]').forEach((b) => b.addEventListener('click', () => dash.setParams({ hcardAll: b.dataset.hmode === 'all' ? 'yes' : null })));
  dash.onData(() => {
    const mode = prm().hcardAll ? 'all' : 'one';
    document.querySelectorAll('.hm-cardmode [data-hmode]').forEach((b) => { b.classList.toggle('on', b.dataset.hmode === mode); b.setAttribute('aria-pressed', b.dataset.hmode === mode ? 'true' : 'false'); });
  });
  dash.draw('hcards', (el) => {
    const c = dash.data('h_cards');
    if (!ok(c)) return fail(el, c);
    const all = !!prm().hcardAll;
    const list = all ? c.data.filter((r) => r.group === 'Returning') : c.data.filter((r) => r.hitter === HIT());
    if (!list.length) { el.replaceChildren(mk('p', 'hm-sub', 'No card for this hitter: cards need at least 25 plate appearances.')); return; }
    const P = (v) => fmt(v, 'pct0'), A = (v) => fmt(v, 'avg');
    el.replaceChildren(...list.map((r) => {
      const card = mk('article', 'hm-dcard');
      const head = mk('header', 'hm-dcard-h');
      const logo = document.createElement('img'); logo.src = 'img/cu-logo.png'; logo.alt = ''; logo.className = 'hm-dcard-logo';
      const ttl = mk('div', 'hm-dcard-ttl');
      ttl.append(mk('div', 'nm', r.label.replace(/^#\d+ /, '')), mk('div', 'meta', [r.bats + 'HH', r.pos, r.year, r.pa + ' PA', r.line, 'wOBA ' + A(r.woba)].join(' · ')));
      head.append(mk('div', 'hm-dcard-num', String(r.label.match(/^#(\d+)/) ? r.label.match(/^#(\d+)/)[1] : '')), ttl, logo);
      card.appendChild(head);
      const grid = mk('div', 'hm-dcard-g');
      const sec = (title, items, warn) => {
        const box = mk('section', 'hm-dcard-s' + (warn ? ' warn' : '')); box.appendChild(mk('h5', '', title));
        const ul = mk('ul'); items.filter(Boolean).forEach(([b, t]) => { const li = mk('li'); li.append(mk('b', '', b), document.createTextNode(' ' + t)); ul.appendChild(li); });
        box.appendChild(ul); grid.appendChild(box);
      };
      sec('Approach', [['Chase', P(r.chase) + ' of pitches off the plate'], ['Zone contact', P(r.z_contact) + ' of swings at strikes'], ['First pitch', 'swings ' + P(r.fp_swing)], ['K / BB', P(r.k_pct) + ' / ' + P(r.bb_pct)]]);
      sec('Damage', [r.dmg_zone && ['Best spot', r.dmg_zone + ' (' + A(r.dmg_slg) + ' SLG)'], ['Hard-hit', P(r.hard) + ' of graded balls'], ['Batted balls', P(r.gb) + ' GB · ' + P(r.ld) + ' LD · ' + P(r.fb) + ' FB']]);
      sec('Spray', [['Pull / center / oppo', P(r.pull) + ' · ' + P(r.cent) + ' · ' + P(r.oppo)], ['Air balls pulled', P(r.pull_air)]]);
      sec('Swing and miss', [r.whiff_zone && ['Most misses', r.whiff_zone + ' (' + P(r.whiff_zone_pct) + ' whiff)'], ['Whiff vs FB / breaking', P(r.whiff_fb) + ' / ' + P(r.whiff_brk)]], true);
      sec('Lefty / righty', [['vs LHP', A(r.woba_l) + ' wOBA (' + (r.pa_l || 0) + ' PA)'], ['vs RHP', A(r.woba_r) + ' wOBA (' + (r.pa_r || 0) + ' PA)']]);
      sec('On the bases', [['Steals', (r.sb ?? 0) + ' SB, ' + (r.cs ?? 0) + ' CS']]);
      card.appendChild(grid);
      return card;
    }));
  });
})();
