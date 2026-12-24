// ---------- Compare tab: leaderboard of every pitcher + head to head
(function () {
  const SMALL = 60;   // batters faced below which a pitcher is marked as a small sample
  const prm = () => dash.params() || {};
  const table = () => document.getElementById('tbl-compare');
  const heads = () => { const t = table(); return t ? [...t.querySelectorAll('thead th')] : []; };
  const cat = () => prm().cmpCat || 'run';
  const grp = () => prm().cmpGroup || 'Returning';
  const num = (v) => (v === null || v === undefined || v === '' || isNaN(+v)) ? null : +v;

  function scaleOf(rows, f) {
    const vals = rows.filter((r) => (r.bf || 0) >= SMALL).map((r) => num(r[f])).filter((v) => v !== null);
    if (vals.length < 2) return null;
    const lo = Math.min(...vals), hi = Math.max(...vals);
    return hi > lo ? [lo, hi] : null;
  }
  function goodness(v, sc, better) {
    if (v === null || !sc || !better) return null;
    let t = (v - sc[0]) / (sc[1] - sc[0]);
    t = Math.max(0, Math.min(1, t));
    return better === 'lo' ? 1 - t : t;
  }
  function tint(t) {
    if (t === null) return '';
    return t >= 0.5 ? `rgba(54,241,164,${((t - 0.5) * 0.6).toFixed(3)})` : `rgba(255,77,109,${((0.5 - t) * 0.6).toFixed(3)})`;
  }

  const t0 = table();
  if (t0) {
    t0.addEventListener('click', (ev) => {
      const th = ev.target.closest('thead th');
      if (!th) return;
      const p = prm(), f = th.dataset.field;
      const dir = p.cmpSort === f ? (p.cmpDir === 'asc' ? 'desc' : 'asc') : (th.dataset.better === 'lo' || !th.dataset.cat ? 'asc' : 'desc');
      dash.setParams({ cmpSort: f, cmpDir: dir });
    });
  }

  document.querySelectorAll('.hm-cchip[data-cat]').forEach((b) => b.addEventListener('click', () => {
    const first = heads().find((th) => th.dataset.cat === b.dataset.cat && th.dataset.better);
    dash.setParams({ cmpCat: b.dataset.cat, cmpSort: first ? first.dataset.field : 'label', cmpDir: first && first.dataset.better === 'lo' ? 'asc' : 'desc' });
  }));
  document.querySelectorAll('.hm-cgrp [data-grp]').forEach((b) => b.addEventListener('click', () => dash.setParams({ cmpGroup: b.dataset.grp })));
  dash.onData(() => {
    const c = cat(), g = grp();
    document.querySelectorAll('.hm-cchip[data-cat]').forEach((b) => {
      b.classList.toggle('on', b.dataset.cat === c);
      b.setAttribute('aria-pressed', b.dataset.cat === c ? 'true' : 'false');
    });
    document.querySelectorAll('.hm-cgrp [data-grp]').forEach((b) => {
      b.classList.toggle('on', b.dataset.grp === g);
      b.setAttribute('aria-pressed', b.dataset.grp === g ? 'true' : 'false');
    });
  });

  dash.draw('cmp', (tb) => {
    const d = dash.data('staff_compare');
    if (d.status !== 'ok') { tb.replaceChildren(); return; }
    const p = prm(), c = cat(), sort = p.cmpSort || 'fip_plus', dir = p.cmpDir || 'desc';
    const hs = heads();
    hs.forEach((th) => {
      th.classList.toggle('cx', !!th.dataset.cat && th.dataset.cat !== c);
      const on = th.dataset.field === sort;
      th.classList.toggle('sorted', on);
      th.classList.toggle('asc', on && dir === 'asc');
      th.setAttribute('aria-sort', on ? (dir === 'asc' ? 'ascending' : 'descending') : 'none');
    });
    const rows = d.data.filter((r) => grp() === 'All' || r.group === 'Returning');
    const sth = hs.find((th) => th.dataset.field === sort);
    const sk = sth && sth.dataset.sort ? sth.dataset.sort : sort;
    rows.sort((a, b) => {
      const x = num(a[sk]), y = num(b[sk]);
      if (x === null && y === null) return String(a[sk] || '').localeCompare(String(b[sk] || '')) * (dir === 'asc' ? 1 : -1);
      if (x === null) return 1; if (y === null) return -1;
      return dir === 'asc' ? x - y : y - x;
    });
    const scales = {};
    hs.forEach((th) => { if (th.dataset.better) scales[th.dataset.field] = scaleOf(rows, th.dataset.sort || th.dataset.field); });
    tb.replaceChildren(...rows.map((r) => {
      const tr = document.createElement('tr');
      if (r.group !== 'Returning') tr.classList.add('gone');
      hs.forEach((th) => {
        const f = th.dataset.field, td = document.createElement('td');
        if (th.dataset.cat && th.dataset.cat !== c) td.classList.add('cx');
        if (f === 'label') {
          td.classList.add('cname');
          const a = document.createElement('a');
          a.textContent = r.label + ((r.bf || 0) < SMALL ? ' †' : '');
          if (r.group === 'Returning') { a.href = '#v-staff'; a.onclick = () => dash.setParams({ pitcher: r.pitcher }); }
          td.appendChild(a);
          if (r.group !== 'Returning') { const s = document.createElement('span'); s.className = 'hm-gone'; s.textContent = 'gone'; td.appendChild(s); }
        } else if (f === 'throws' || f === 'year') {
          td.textContent = r[f] || '—';
        } else {
          td.textContent = window.hmFmt(r[f], th.dataset.fmt);
          const g = goodness(num(r[th.dataset.sort || f]), scales[f], th.dataset.better);
          if (g !== null) { td.style.background = tint(g); if (g >= 0.999) td.classList.add('best'); if (g <= 0.001) td.classList.add('worst'); }
        }
        tr.appendChild(td);
      });
      return tr;
    }));
  });

  dash.draw('h2hsel', (sel) => {
    const d = dash.data('staff_compare');
    const slot = sel.dataset.slot;
    const rows = d.status === 'ok' ? d.data : [];
    const back = rows.filter((r) => r.group === 'Returning'), gone = rows.filter((r) => r.group !== 'Returning');
    const og = (lab, rs) => { const g = document.createElement('optgroup'); g.label = lab; rs.forEach((r) => g.appendChild(new Option(r.label + ' · ' + r.throws, r.pitcher))); return g; };
    sel.replaceChildren(og('Returning', back), og('Gone after 2026', gone));
    sel.value = prm()[slot] || (slot === 'h2hA' ? 'Montilla, H.' : 'Bloink, D.');
    sel.onchange = () => dash.setParams({ [slot]: sel.value });
  });

  dash.draw('h2h', (el) => {
    const d = dash.data('staff_compare');
    if (d.status !== 'ok') { el.textContent = d.status === 'error' ? 'This comparison failed to load.' : '—'; return; }
    const p = prm();
    const A = d.data.find((r) => r.pitcher === (p.h2hA || 'Montilla, H.')), B = d.data.find((r) => r.pitcher === (p.h2hB || 'Bloink, D.'));
    if (!A || !B) { el.textContent = 'Pick two pitchers.'; return; }
    const chipName = {};
    document.querySelectorAll('.hm-cchip[data-cat]').forEach((b) => { chipName[b.dataset.cat] = b.textContent; });
    const groups = [];
    heads().filter((th) => th.dataset.cat).forEach((th) => {
      let g = groups.find((x) => x.cat === th.dataset.cat);
      if (!g) { g = { cat: th.dataset.cat, ths: [] }; groups.push(g); }
      g.ths.push(th);
    });
    let wa = 0, wb = 0;
    const frag = [];
    const head = document.createElement('div'); head.className = 'hm-h2h-head';
    const na = document.createElement('div'); na.className = 'a'; na.textContent = A.label;
    const score = document.createElement('div'); score.className = 'score';
    const nb = document.createElement('div'); nb.className = 'b'; nb.textContent = B.label;
    head.append(na, score, nb); frag.push(head);
    groups.forEach((g) => {
      const gh = document.createElement('div'); gh.className = 'hm-h2h-grp'; gh.textContent = chipName[g.cat] || g.cat; frag.push(gh);
      g.ths.forEach((th) => {
        const f = th.dataset.field, sk = th.dataset.sort || f, better = th.dataset.better;
        const va = num(A[sk]), vb = num(B[sk]);
        const vals = d.data.map((r) => num(r[sk])).filter((v) => v !== null);
        const lo = Math.min(0, ...vals), hi = Math.max(...vals);
        const w = (v) => (v === null || hi <= lo) ? 0 : Math.max(2, 100 * (v - lo) / (hi - lo));
        let win = null;
        if (better && g.cat !== 'work' && va !== null && vb !== null && va !== vb) win = (better === 'hi') === (va > vb) ? 'a' : 'b';
        if (win === 'a') wa++; if (win === 'b') wb++;
        const row = document.createElement('div'); row.className = 'hm-h2h-row' + (win ? ' win-' + win : '');
        const ca = document.createElement('div'); ca.className = 'v a'; ca.textContent = window.hmFmt(A[f], th.dataset.fmt);
        const ba = document.createElement('div'); ba.className = 'bar a'; const ia = document.createElement('i'); ia.style.width = w(va) + '%'; ba.appendChild(ia);
        const lab = document.createElement('div'); lab.className = 'lab'; lab.textContent = th.textContent;
        const bb = document.createElement('div'); bb.className = 'bar b'; const ib = document.createElement('i'); ib.style.width = w(vb) + '%'; bb.appendChild(ib);
        const cb = document.createElement('div'); cb.className = 'v b'; cb.textContent = window.hmFmt(B[f], th.dataset.fmt);
        row.append(ca, ba, lab, bb, cb);
        frag.push(row);
      });
    });
    score.textContent = wa + ' – ' + wb;
    const note = document.createElement('div'); note.className = 'hm-h2h-note';
    note.textContent = 'Stats won: ' + A.label.replace(/^#\d+ /, '') + ' ' + wa + ', ' + B.label.replace(/^#\d+ /, '') + ' ' + wb + '. Workload, usage and tracked % have no winner.' +
      (((A.bf || 0) < SMALL || (B.bf || 0) < SMALL) ? ' One of these pitchers faced fewer than ' + SMALL + ' batters, so most rates are noise.' : '');
    frag.push(note);
    el.replaceChildren(...frag);
  });
})();
