// ---------- stat key popover: hover (or tap) a column name or a labelled stat
window.hmTermOf = function (node) {
  if (node.dataset.term) return { whiff: 'whiff_pct', chase: 'chase_pct', gb: 'gb_pct', fp_pct: 'free_pass_pct', kbb_pct: 'k_minus_bb', hr_pct: document.getElementById('key-hr_pct') ? 'hr_pct' : 'hr' }[node.dataset.term] || node.dataset.term;
  const f = node.dataset.field;
  const map = {
    vmax: 'velo', label: 'split', side: 'split', grid: 'split', source: 'split', stat: 'split', metric: 'split',
    count: 'count', pitch: 'pitch', iz: 'zone_pct', oz: 'chase_pct', iz_called: 'called', oz_called: 'called',
    usage_lhh_pct: 'usage_pct', usage_rhh_pct: 'usage_pct', fb_pct: 'mix', sl_pct: 'mix', cb_pct: 'mix', ch_pct: 'mix', brk_pct: 'mix',
    brk_usage_pct: 'mix', fb: 'mix', sl: 'mix', cb: 'mix', ch: 'mix', fb_strike_pct: 'strike_pct', sl_whiff_pct: 'whiff_pct',
    sl_strike_pct: 'strike_pct', fb_velo: 'velo', chase_pct_syn: 'chase_pct', share_of_fb_pct: 'usage_pct',
    iz_avg: 'avg', oz_avg: 'avg', iz_swing_pct: 'swing_pct', iz_whiff_pct: 'whiff_pct', oz_whiff_pct: 'whiff_pct',
    brk_bip: 'bip', brk_gb: 'gb_pct', air_pct: 'gb_pct', free_pass: 'free_pass_pct', heart: 'attack', shadow: 'attack',
    chase_waste: 'attack', heart_pct: 'attack', shadow_pct: 'attack', chase_waste_pct: 'attack', located: 'zone_pct',
    value_ball: 'count_rv', value_strike: 'count_rv', runs_saved: 'count_rv', per100: 'count_rv', grade: 'money', passes: 'money',
    num: 'leverage', den: 'leverage', value: 'leverage', benchmark: 'leverage', b1: 'h', b2: 'h', b3: 'h', ip: 'ip', g: 'g',
    k_off: 'k', bb_off: 'bb', era_plus: 'minus', fip_plus: 'minus', fb_max: 'velo', year: 'split', throws: 'split', group: 'split', pitchers: 'split',
    ip_share: 'share', k_share: 'share', gs_share: 'share', w: 'g', sv: 'g', k9: 'k_pct', bb9: 'bb_pct',
    two_strike: 'putaway_pct', minus: 'minus', plus: 'minus', naia: 'minus', how: 'split', opp: 'split', result: 'split', date: 'split'
  };
  return map[f] || f;
};

dash.draw('gloss', {
  mount(el) {
    el.replaceChildren();
    const h = document.createElement('div'); h.className = 'pop-h';
    const what = document.createElement('div'); what.className = 'pop-what';
    const lab = document.createElement('div'); lab.className = 'pop-lab'; lab.textContent = 'What it means ▾';
    const means = document.createElement('div'); means.className = 'pop-means';
    const link = document.createElement('a'); link.className = 'pop-link'; link.textContent = 'Open in the key →';
    const rec = document.createElement('dl'); rec.className = 'pop-rec';
    el.append(h, what, lab, means, rec, link);
    let pinned = null, timer = null, current = null;
    const show = (node) => {
      const term = window.hmTermOf(node);
      const item = term && document.getElementById('key-' + term);
      if (!item) return false;
      const dt = item.querySelector('dt'), w = item.querySelector('.what'), m = item.querySelector('.means');
      h.textContent = dt ? dt.textContent : term;
      what.textContent = w ? w.textContent : '';
      means.textContent = m ? m.textContent : '';
      lab.style.display = m ? '' : 'none';
      const rows = window.labSrc ? window.labSrc.receipt(node, term) : [];
      rec.replaceChildren(...rows.flatMap(([k, v]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; return [a, b]; }));
      rec.hidden = !rows.length;
      link.href = '#key-' + term;
      el.style.display = 'block';
      const host = el.offsetParent || el.parentElement;
      const hr = host.getBoundingClientRect();
      const r = node.getBoundingClientRect();
      const W = Math.min(320, hr.width - 16);
      el.style.width = W + 'px';
      const x = Math.min(Math.max(8, r.left - hr.left + r.width / 2 - W / 2), hr.width - W - 8);
      let y = r.bottom - hr.top + 8;
      if (r.bottom + el.offsetHeight + 8 > window.innerHeight && r.top - el.offsetHeight - 8 > 0) y = r.top - hr.top - el.offsetHeight - 8;
      el.style.left = x + 'px'; el.style.top = y + 'px';
      return true;
    };
    const hide = () => { clearTimeout(timer); el.style.display = 'none'; current = null; };
    const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (!pinned && !el.matches(':hover')) hide(); }, 450); };
    const target = (ev) => ev.target.closest && ev.target.closest('.hm th[data-field], .hm [data-term]');
    document.addEventListener('mouseover', (ev) => {
      if (pinned || el.contains(ev.target)) { clearTimeout(timer); return; }
      const t = target(ev);
      if (t) { clearTimeout(timer); if (t !== current && show(t)) current = t; }
    });
    document.addEventListener('mouseout', (ev) => {
      if (pinned) return;
      if (el.contains(ev.target) && !el.contains(ev.relatedTarget)) { later(); return; }
      const t = target(ev);
      if (t && !t.contains(ev.relatedTarget) && !el.contains(ev.relatedTarget)) later();
    });
    document.addEventListener('click', (ev) => {
      if (el.contains(ev.target)) { if (ev.target === link) { pinned = null; hide(); } return; }
      const t = target(ev);
      if (t && !t.closest('.hm-ctable') && pinned !== t && show(t)) { pinned = t; return; }
      pinned = null; hide();
    });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { pinned = null; hide(); } });
    hide();
    return {};
  },
  update() {}
});

// ---------- Montilla vs NAIA average: one row per stat, each on its own scale
dash.draw('vsnaia', (el) => {
  const d = dash.data('vs_naia');
  if (d.status !== 'ok') { el.textContent = d.status === 'error' ? 'This chart failed to load.' : '—'; return; }
  const rows = d.data;
  const W = el.clientWidth || 600, rowH = 40, left = Math.min(150, W * 0.34), right = 16, top = 22;
  const H = top + rows.length * rowH + 6;
  el.replaceChildren();
  const tip = window.hmTip(el);
  const fmt = (v, u) => u === 'avg' ? window.hmFmt(v, 'avg') : u === 'n2' ? (+v).toFixed(2) : (+v).toFixed(1) + '%';
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', 'Montilla compared with the NAIA average on each stat');
  svg.append('text').attr('x', left).attr('y', 12).style('fill', '#9fb1c9').style('font-size', '11px').text('│ NAIA average   ● Montilla');
  rows.forEach((r, i) => {
    const y = top + i * rowH + rowH / 2;
    const max = Math.max(r.hector, r.naia) * 1.3 || 1;
    const x = d3.scaleLinear().domain([0, max]).range([left, W - right]);
    const col = r.edge === 'better' ? '#5fd39a' : r.edge === 'worse' ? '#ff6b6b' : '#e8eef7';
    svg.append('text').attr('x', left - 10).attr('y', y + 4).attr('text-anchor', 'end').style('fill', '#e8eef7').style('font-size', '12.5px').text(r.metric.replace(' (LOB %)', ''));
    svg.append('line').attr('x1', left).attr('x2', W - right).attr('y1', y).attr('y2', y).style('stroke', '#1d3866').style('stroke-width', 6).style('stroke-linecap', 'round');
    svg.append('line').attr('x1', x(Math.min(r.hector, r.naia))).attr('x2', x(Math.max(r.hector, r.naia))).attr('y1', y).attr('y2', y).style('stroke', col).style('stroke-width', 6).style('opacity', 0.45);
    svg.append('line').attr('x1', x(r.naia)).attr('x2', x(r.naia)).attr('y1', y - 10).attr('y2', y + 10).style('stroke', '#e8eef7').style('stroke-width', 2);
    svg.append('circle').attr('cx', x(r.hector)).attr('cy', y).attr('r', 7).style('fill', col).style('stroke', '#020817').style('stroke-width', 2);
    const hx = x(r.hector), lx = hx > W - right - 50 ? hx - 12 : hx + 12;
    svg.append('text').attr('x', lx).attr('y', y - 10).attr('text-anchor', hx > W - right - 50 ? 'end' : 'start').style('fill', col).style('font-size', '11.5px').style('font-weight', 600).text(fmt(r.hector, r.unit));
    svg.append('rect').attr('x', 0).attr('y', y - rowH / 2).attr('width', W).attr('height', rowH).style('fill', 'transparent')
      .on('mousemove', (ev) => tip.show(ev, [r.metric, 'Montilla ' + fmt(r.hector, r.unit) + ' · NAIA ' + fmt(r.naia, r.unit), (r.better === 'high' ? 'Higher' : 'Lower') + ' is better']))
      .on('mouseleave', () => tip.hide());
  });
});

// ---------- Signal vs noise: how far each stat's sample is toward being reliable
dash.draw('signal', (el) => {
  const d = dash.data('signal_noise');
  if (d.status !== 'ok') { el.textContent = d.status === 'error' ? 'This chart failed to load.' : '—'; return; }
  const rows = d.data;
  const W = el.clientWidth || 600, rowH = 26, gap = 22;
  const left = Math.min(240, W * 0.42), right = 52;
  const groups = [...new Set(rows.map((r) => r.group))];
  const H = rows.length * rowH + groups.length * gap + 30;
  el.replaceChildren();
  const tip = window.hmTip(el);
  const cap = 200;
  const x = d3.scaleLinear().domain([0, cap]).range([left, W - right]);
  const col = (p) => p >= 100 ? '#5fd39a' : p >= 50 ? '#ffc24b' : '#ff6b6b';
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'How close each stat is to a reliable sample');
  let y = 4;
  groups.forEach((g) => {
    svg.append('text').attr('x', 0).attr('y', y + 14).style('fill', '#9fb1c9').style('font-size', '11.5px').style('font-weight', 600).text(g === 'Season' ? 'SEASON STATS' : 'SPLITS ON THIS PAGE');
    y += gap;
    rows.filter((r) => r.group === g).forEach((r) => {
      const p = Math.min(r.pct, cap);
      svg.append('text').attr('x', left - 10).attr('y', y + rowH / 2 + 4).attr('text-anchor', 'end').style('fill', '#e8eef7').style('font-size', '12.5px').text(r.stat);
      svg.append('rect').attr('x', left).attr('y', y + 5).attr('width', Math.max(0, x(cap) - left)).attr('height', rowH - 10).attr('rx', 3).style('fill', '#0f2547');
      svg.append('rect').attr('x', left).attr('y', y + 5).attr('width', Math.max(2, x(p) - left)).attr('height', rowH - 10).attr('rx', 3).style('fill', col(r.pct));
      svg.append('text').attr('x', x(p) + 6).attr('y', y + rowH / 2 + 4).style('fill', col(r.pct)).style('font-size', '11.5px').style('font-weight', 600).text(r.pct + '%' + (r.pct > cap ? ' ▸' : ''));
      svg.append('rect').attr('x', 0).attr('y', y).attr('width', W).attr('height', rowH).style('fill', 'transparent')
        .on('mousemove', (ev) => tip.show(ev, [r.stat + ': ' + r.verdict, r.sample + ' ' + r.unit + ' of about ' + r.needed + ' needed (' + r.pct + '%)', 'Source: ' + r.source]))
        .on('mouseleave', () => tip.hide());
      y += rowH;
    });
  });
  svg.append('line').attr('x1', x(100)).attr('x2', x(100)).attr('y1', 0).attr('y2', y).style('stroke', '#e8eef7').style('stroke-dasharray', '4 3').style('pointer-events', 'none');
  svg.append('line').attr('x1', x(50)).attr('x2', x(50)).attr('y1', 0).attr('y2', y).style('stroke', '#6f839f').style('stroke-dasharray', '2 4').style('pointer-events', 'none');
  svg.append('text').attr('x', x(100)).attr('y', y + 18).attr('text-anchor', 'middle').style('fill', '#e8eef7').style('font-size', '11px').text('reliable');
  svg.append('text').attr('x', x(50)).attr('y', y + 18).attr('text-anchor', 'middle').style('fill', '#9fb1c9').style('font-size', '11px').text('halfway');
});

// ---------- Notes: the editable list (saved in this browser)
window.hmNotes = {
  editing: null,
  async db() { return claude.use('db'); },
  flag(ok) { document.querySelectorAll('#note-unsaved').forEach((p) => { p.hidden = ok; }); },
  mode(editing) {
    window.hmNotes.editing = editing;
    document.querySelectorAll('#note-add').forEach((b) => { b.hidden = !!editing; });
    document.querySelectorAll('#note-save, #note-cancel').forEach((b) => { b.hidden = !editing; });
  },
  rows() {
    const d = dash.data('notes');
    return d.status === 'ok' && Array.isArray(d.data)
      ? [...d.data].sort((a, b) => (+a.order || 0) - (+b.order || 0) || String(a.id).localeCompare(String(b.id))) : [];
  },
  async run(fn) {
    let ok = true;
    try { const db = await window.hmNotes.db(); await fn(db); } catch (e) { ok = false; }
    window.hmNotes.flag(ok);
    return ok;
  }
};

dash.draw('notes', (el) => {
  const msg = (t) => { const li = document.createElement('li'); li.className = 'empty'; li.textContent = t; return li; };
  const rows = window.hmNotes.rows();
  if (!rows.length) { el.replaceChildren(msg('Nothing here yet. Add the first one above.')); return; }
  const btn = (t, label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'hm-btn sm'; b.textContent = t; b.setAttribute('aria-label', label); b.onclick = fn; return b; };
  el.replaceChildren(...rows.map((r, i) => {
    const li = document.createElement('li');
    const txt = document.createElement('span'); txt.className = 'txt'; txt.textContent = r.text == null ? '' : String(r.text);
    const box = document.createElement('span'); box.className = 'btns';
    const swap = (j) => window.hmNotes.run(async (db) => {
      const a = rows[i], b = rows[j];
      const oa = +a.order || i + 1, ob = +b.order || j + 1;
      await db.doc('data/notes/items/' + a.id).update({ order: oa === ob ? ob + (j > i ? 1 : -1) : ob });
      await db.doc('data/notes/items/' + b.id).update({ order: oa });
    });
    const up = btn('↑', 'Move up', () => swap(i - 1)); up.disabled = i === 0;
    const down = btn('↓', 'Move down', () => swap(i + 1)); down.disabled = i === rows.length - 1;
    const edit = btn('Edit', 'Edit this note', () => {
      document.querySelectorAll('#note-text').forEach((t) => { t.value = r.text || ''; t.focus(); });
      window.hmNotes.mode(r.id);
    });
    const del = btn('Delete', 'Delete this note', () => {
      if (del.dataset.armed !== '1') { del.dataset.armed = '1'; del.textContent = 'Sure?'; del.classList.add('warn'); return; }
      window.hmNotes.run((db) => db.doc('data/notes/items/' + r.id).delete());
    });
    box.append(up, down, edit, del);
    li.append(txt, box);
    return li;
  }));
});

(function () {
  const text = () => { const t = document.querySelector('#note-text'); return t ? t.value.trim() : ''; };
  const clear = () => { document.querySelectorAll('#note-text').forEach((t) => { t.value = ''; }); window.hmNotes.mode(null); };
  document.querySelectorAll('#note-add').forEach((b) => b.addEventListener('click', async () => {
    const v = text(); if (!v) return;
    const order = window.hmNotes.rows().reduce((m, r) => Math.max(m, +r.order || 0), 0) + 1;
    if (await window.hmNotes.run((db) => db.collection('data/notes/items').add({ text: v, order, at: new Date().toISOString() }))) clear();
  }));
  document.querySelectorAll('#note-save').forEach((b) => b.addEventListener('click', async () => {
    const v = text(), id = window.hmNotes.editing; if (!v || !id) return;
    if (await window.hmNotes.run((db) => db.doc('data/notes/items/' + id).update({ text: v }))) clear();
  }));
  document.querySelectorAll('#note-cancel').forEach((b) => b.addEventListener('click', clear));
  document.querySelectorAll('#note-text').forEach((t) => t.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey)) {
      ev.preventDefault();
      document.querySelectorAll(window.hmNotes.editing ? '#note-save' : '#note-add').forEach((b) => b.click());
    }
  }));
})();
