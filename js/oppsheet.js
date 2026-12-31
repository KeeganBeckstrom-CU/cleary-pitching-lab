// ---------- Opponent scouting sheet (Keegan's layout, Dec 30, 2026): two lines a hitter, no color coding, wOBA kept.
// Bat path, hitter type and notes are typed by the coaches. Drawn by js/opp27.js on the Opponents page; the same grid is what prints.
(function () {
  if (window.OppSheet) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D3 = (v) => (v == null || isNaN(v) ? '—' : v.toFixed(3)), P0 = (v) => (v == null ? '—' : Math.round(v) + '%'), I = (v) => (v == null ? '—' : v);
  const split = (a) => (a && a[1] ? D3(a[0] / a[1]) + '<small>' + a[1] + ' AB</small>' : '—');
  // key, heading, what it holds
  const COLS = [['ab', 'AB', (o) => I(o.ab)], ['bbn', 'BB', (o) => I(o.bbn)], ['so', 'SO', (o) => I(o.so)], ['fp', '1st P', (o, s) => P0(s.fp)], ['sb', 'SB', (o) => (o.sb == null ? '—' : o.sb + '/' + (o.sb + o.cs))], ['l', 'LHP', (o) => split(o.l)], ['r', 'RHP', (o) => split(o.r)], ['miss', 'S/M', (o, s) => P0(s.miss)], ['slg', 'SLG', (o) => D3(o.slg)], ['iso', 'ISO', (o) => D3(o.slg == null ? null : o.slg - o.avg)], ['woba', 'wOBA', (o) => D3(o.woba)]];
  const TOP = [['avg', 'AVG', (o) => D3(o.avg)], ['d2', '2B', (o) => I(o.d2)], ['hr', 'HR', (o) => I(o.hr)], ['rbi', 'RBI', (o) => I(o.rbi)]];
  const val = (r, k) => { const o = r.o; if (k === 'name') return r.x.name; if (k === 'fp' || k === 'miss') return r.s[k]; if (k === 'l' || k === 'r') return o[k] && o[k][1] ? o[k][0] / o[k][1] : null; if (k === 'iso') return o.slg == null ? null : o.slg - o.avg; return o[k]; };
  const field = (r, f, label, ph) => (f === 'note' ? '<textarea rows="3"' : '<input type="text"' + (f === 'path' ? ' list="osr-paths"' : '') + ' value="' + esc(r.e[f]) + '"') + ' data-f="' + f + '" data-n="' + esc(r.x.name) + '" aria-label="' + label + ' for ' + esc(r.x.name) + '" placeholder="' + (ph || '') + '" autocomplete="off">' + (f === 'note' ? esc(r.e.note) + '</textarea>' : '');
  const hand = (r) => '<span class="o27-hand" role="group" aria-label="Bats">' + ['R', 'L', 'S'].map((q) => '<button type="button" data-hand="' + q + '" data-k="b" data-n="' + esc(r.x.name) + '" aria-pressed="' + (r.x.b === q) + '">' + q + '</button>').join('') + '</span>';
  const order = (r) => '<span class="osr-lab">Lineup spot</span><input type="text" inputmode="numeric" maxlength="2" class="osr-spot" data-f="spot" data-n="' + esc(r.x.name) + '" value="' + esc(r.e.spot) + '" aria-label="Lineup spot for ' + esc(r.x.name) + '" placeholder="–"><label class="osr-on"><input type="checkbox" data-print="' + esc(r.x.name) + '"' + (r.e.skip ? '' : ' checked') + '><span>Print</span></label>';
  const num = (r, c) => (c.edit ? '<input type="text" inputmode="numeric" maxlength="3" class="osr-spot" data-f="num" data-n="' + esc(r.x.name) + '" value="' + esc(r.num) + '" aria-label="Number for ' + esc(r.x.name) + '">' : esc(r.num) || (c.print ? '' : '—'));
  const name = (r, c) => (c.print ? esc(r.x.name) : (r.spray ? '<button type="button" class="o27-open" data-h="' + esc(r.x.name) + '" aria-expanded="' + (c.open === r.x.name) + '">' + esc(r.x.name) + '</button>' : '<b>' + esc(r.x.name) + '</b>') + (r.tag || '') + (c.edit ? '<button type="button" class="o27-rm" data-gone="' + esc(r.x.name) + '">Remove, he\'s gone</button>' : ''));
  const text = (v) => esc(v).replace(/\n/g, '<br>');
  const cell = (r, f, label, c, ph) => (c.print ? text(r.e[f]) : field(r, f, label, ph));
  function grid(rows, c) {      // c: { print, edit, open, sort: [key, dir], spray(row) }
    const th = (k, l, a) => '<th' + (a || '') + (c.print || !k ? '' : ' data-sk="' + k + '" tabindex="0"' + (c.sort && c.sort[0] === k ? ' aria-sort="' + (c.sort[1] > 0 ? 'ascending' : 'descending') + '"' : '')) + '>' + l + '</th>', two = ' rowspan="2"';
    return '<table class="osr"><thead><tr>' + (c.print ? '' : th('', 'Lineup', two)) + th('', '#') + th('name', 'NAME', ' colspan="4"') + th('', 'YR') + COLS.map((q) => th(q[0], q[1], two)).join('') + th('', 'Bat Path', two + ' class="osr-w1"') + th('', 'Hitter Type', two + ' class="osr-w2"') + th('', 'Notes', two + ' class="osr-w3"') + '</tr><tr>' + th('', 'B') + TOP.map((q) => th(q[0], q[1])).join('') + th('', 'POS') + '</tr></thead>' +
      rows.map((r) => '<tbody' + (r.e.skip && !c.print ? ' class="osr-skip"' : '') + '><tr>' + (c.print ? '' : '<td rowspan="2" class="osr-ord">' + order(r) + '</td>') + '<td class="osr-b">' + num(r, c) + '</td><td colspan="4" class="osr-b osr-name">' + name(r, c) + '</td><td class="osr-b">' + esc((r.x.yr || '').toUpperCase()) + '</td>' + COLS.map((q) => '<td rowspan="2" class="osr-v">' + q[2](r.o, r.s) + '</td>').join('') + '<td rowspan="2">' + cell(r, 'path', 'Bat path', c) + '</td><td rowspan="2">' + cell(r, 'type', 'Hitter type', c) + '</td><td rowspan="2" class="osr-note">' + cell(r, 'note', 'Notes', c) + '</td></tr><tr><td class="osr-b">' + (c.edit ? hand(r) : esc(r.x.b || (c.print ? '' : '—'))) + '</td>' + TOP.map((q) => '<td>' + q[2](r.o) + '</td>').join('') + '<td>' + esc(r.x.pos || '—') + '</td></tr>' +
        (!c.print && c.open === r.x.name && r.spray ? '<tr class="o27-x"><td colspan="21"><div class="o27-xin">' + r.spray() + '</div></td></tr>' : '') + '</tbody>').join('') + '</table>';
  }
  function cards(rows, c) {      // the same thing on a phone
    return rows.map((r) => '<section class="osr-card' + (r.e.skip ? ' osr-skip' : '') + '"><header><div><span class="osr-num">' + (c.edit ? num(r, c) : r.num ? '#' + esc(r.num) : '') + '</span> ' + name(r, c) + '<small>' + [r.x.b && !c.edit ? 'Bats ' + r.x.b : '', r.x.pos, r.x.yr].filter(Boolean).map(esc).join(' · ') + '</small>' + (c.edit ? hand(r) : '') + '</div><div class="osr-ord">' + order(r) + '</div></header>' + (c.open === r.x.name && r.spray ? '<div class="o27-xin">' + r.spray() + '</div>' : '') + '<dl>' + TOP.concat(COLS).map((q) => '<div><dt>' + q[1] + '</dt><dd>' + q[2](r.o, r.s) + '</dd></div>').join('') + '</dl><div class="osr-in"><label>Bat path' + field(r, 'path', 'Bat path') + '</label><label>Hitter type' + field(r, 'type', 'Hitter type') + '</label><label class="wide">Notes' + field(r, 'note', 'Notes') + '</label></div></section>').join('');
  }
  const KEY = '1st P: how often he swings at the first pitch. SB: steals / tries. LHP, RHP: average against lefties and righties. S/M: share of his swings that miss. ISO: SLG minus AVG.';
  const lists = '<datalist id="osr-paths"><option value="Flat"><option value="Flat-ish"><option value="Diagonal"><option value="Diagonal Uphill"><option value="Uphill"><option value="Flat-ish Big Swing"></datalist>';
  function print(rows, head, sub) {
    document.querySelectorAll('.osr-print, .osr-page').forEach((n) => n.remove());
    const st = document.createElement('style'); st.className = 'osr-page'; st.textContent = '@page { size: letter landscape; margin: 0.35in; }'; document.head.appendChild(st);
    const p = document.createElement('div'); p.className = 'osr-print'; p.innerHTML = '<div class="osr-title"><b>' + esc(head) + '</b><span>' + esc(sub) + '</span></div>' + grid(rows, { print: true }) + '<p>' + KEY + '</p>'; document.body.appendChild(p);
    document.body.classList.add('print-osr');
    const done = () => { document.body.classList.remove('print-osr'); p.remove(); st.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
  }
  window.OppSheet = { grid, cards, print, val, KEY, lists };
})();
