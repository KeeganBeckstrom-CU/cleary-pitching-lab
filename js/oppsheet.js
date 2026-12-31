// ---------- Opponent scouting sheet (Keegan's layout, Dec 30, 2026): one line of numbers a hitter, each under its own name, then his swing and notes; no color coding.
// Bat path, hitter type and notes are typed by the coaches. Drawn by js/opp27.js on the Opponents page; the same grid is what prints.
(function () {
  if (window.OppSheet) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D3 = (v) => (v == null || isNaN(v) ? '—' : v.toFixed(3)), P0 = (v) => (v == null ? '—' : Math.round(v) + '%'), I = (v) => (v == null ? '—' : v);
  // One line of numbers a hitter, in groups, each number under its own name; nothing stacked (Keegan, Dec 30, 2026). [key, name, what it holds]
  const cnt = (n, p) => (n == null ? '—' : n + (p == null ? '' : ' (' + Math.round(p) + '%)')), THIN = 20;
  // a split with his at-bats against that hand, or a swing number with the share of his plate appearances that have every pitch marked
  const of = (v, n, d) => (v === '—' || !d ? v : v + ' <em>(' + Math.round(100 * n / d) + '%)</em>'), hv = (o, a) => (a && a[1] ? D3(a[0] / a[1]) + ' <em>(' + a[1] + ')</em>' : '—'), sw = (o, s, v) => of(P0(v), s.n ? s.n.tr : 0, o.pa);
  const GROUPS = [
    [['woba', 'wOBA', (o) => D3(o.woba)], ['avg', 'AVG', (o) => D3(o.avg)], ['slg', 'SLG', (o) => D3(o.slg)], ['iso', 'ISO', (o) => D3(o.slg == null ? null : o.slg - o.avg)]],
    [['d2', '2B', (o) => I(o.d2)], ['hr', 'HR', (o) => I(o.hr)], ['rbi', 'RBI', (o) => I(o.rbi)]],
    [['bbn', 'BB', (o) => cnt(o.bbn, o.bb)], ['so', 'SO', (o) => cnt(o.so, o.k)]],
    [['fp', '1st P', (o, s) => sw(o, s, s.fp), 'of PA'], ['miss', 'S/M', (o, s) => sw(o, s, s.miss), 'of PA']],
    [['l', 'vs LHP', (o) => hv(o, o.l), 'AB'], ['r', 'vs RHP', (o) => hv(o, o.r), 'AB']],
    [['sb', 'SB', (o) => (o.sb == null ? '—' : o.sb + '/' + (o.sb + o.cs))]]
  ], ALL = [].concat(...GROUPS);
  const val = (r, k) => { const o = r.o; if (k === 'name') return r.x.name; if (k === 'fp' || k === 'miss') return r.s[k]; if (k === 'l' || k === 'r') return o[k] && o[k][1] ? o[k][0] / o[k][1] : null; if (k === 'iso') return o.slg == null ? null : o.slg - o.avg; return o[k]; };
  const field = (r, f, label, ph) => (f === 'note' ? '<textarea rows="2"' : '<input type="text"' + (f === 'path' ? ' list="osr-paths"' : '') + ' value="' + esc(r.e[f]) + '"') + ' data-f="' + f + '" data-n="' + esc(r.x.name) + '" aria-label="' + label + ' for ' + esc(r.x.name) + '" placeholder="' + (ph || '') + '" autocomplete="off">' + (f === 'note' ? esc(r.e.note) + '</textarea>' : '');
  const hand = (r) => '<span class="o27-hand" role="group" aria-label="Bats">' + ['R', 'L', 'S'].map((q) => '<button type="button" data-hand="' + q + '" data-k="b" data-n="' + esc(r.x.name) + '" aria-pressed="' + (r.x.b === q) + '">' + q + '</button>').join('') + '</span>';
  const order = (r) => '<span class="osr-lab">Lineup spot</span><input type="text" inputmode="numeric" maxlength="2" class="osr-spot" data-f="spot" data-n="' + esc(r.x.name) + '" value="' + esc(r.e.spot) + '" aria-label="Lineup spot for ' + esc(r.x.name) + '" placeholder="–"><label class="osr-on"><input type="checkbox" data-print="' + esc(r.x.name) + '"' + (r.e.skip ? '' : ' checked') + '><span>Print</span></label>';
  const num = (r, c) => (c.edit ? '<input type="text" inputmode="numeric" maxlength="3" class="osr-spot" data-f="num" data-n="' + esc(r.x.name) + '" value="' + esc(r.num) + '" aria-label="Number for ' + esc(r.x.name) + '">' : esc(r.num) || (c.print ? '' : '—'));
  const name = (r, c) => (c.print ? esc(r.x.name) : (r.prof ? '<button type="button" class="o27-open" data-h="' + esc(r.x.name) + '" aria-expanded="' + (c.open === r.x.name) + '">' + esc(r.x.name) + '</button>' : '<b>' + esc(r.x.name) + '</b>') + (r.tag || '') + (c.edit ? '<button type="button" class="o27-rm" data-gone="' + esc(r.x.name) + '">Remove, he\'s gone</button>' : ''));
  const text = (v) => esc(v).replace(/\n/g, '<br>');
  const cell = (r, f, label, c, ph) => (c.print ? text(r.e[f]) : field(r, f, label, ph));
  const who = (r) => [r.x.b ? 'Bats ' + esc(r.x.b) : '', esc(r.x.pos), esc(r.x.yr), r.o.ab != null ? r.o.ab + ' AB' : ''].filter(Boolean).join(', ');
  const lab = (q) => q[1] + (q[3] ? ' <em>(' + q[3] + ')</em>' : '');
  const stat = (r, q, c) => '<i class="osr-l">' + lab(q) + '</i><span>' + q[2](r.o, r.s) + '</span>';
  function grid(rows, c) {      // c: { print, edit, open, sort: [key, dir], spray(row) }
    return '<table class="osr">' + rows.map((r) => '<tbody' + (r.e.skip && !c.print ? ' class="osr-skip"' : '') + '><tr>' + (c.print ? '' : '<td rowspan="2" class="osr-ord">' + order(r) + '</td>') +
      '<td rowspan="2" class="osr-who"><div class="osr-name">' + (c.edit ? num(r, c) : r.num ? '<span class="osr-no">' + esc(r.num) + '</span>' : '') + ' ' + name(r, c) + '</div><div class="osr-sub">' + who(r) + '</div>' + (c.edit ? hand(r) : '') + '<div class="osr-swing"><label><i class="osr-l">Bat path</i>' + cell(r, 'path', 'Bat path', c) + '</label><label><i class="osr-l">Type</i>' + cell(r, 'type', 'Hitter type', c) + '</label></div></td>' +
      GROUPS.map((g) => g.map((q, i) => '<td class="osr-v' + (i ? '' : ' osr-g') + (q[0] === 'woba' ? ' osr-b' : '') + (c.sort && c.sort[0] === q[0] ? ' osr-by' : '') + '">' + stat(r, q) + '</td>').join('')).join('') + '</tr>' +
      '<tr><td class="osr-g osr-strip" colspan="' + ALL.length + '"><div><label class="osr-note"><i class="osr-l">Notes</i>' + cell(r, 'note', 'Notes', c) + '</label></div></td></tr>' +
      (!c.print && c.open === r.x.name && r.prof ? '<tr class="o27-x"><td colspan="' + (ALL.length + 2) + '"><div class="o27-xin">' + r.prof() + '</div></td></tr>' : '') + '</tbody>').join('') + '</table>';
  }
  const SORTS = [['name', 'Name']].concat(ALL.map((q) => [q[0], q[1]]));
  function cards(rows, c) {      // the same thing on a phone
    return rows.map((r) => '<section class="osr-card' + (r.e.skip ? ' osr-skip' : '') + '"><header><div><span class="osr-num">' + (c.edit ? num(r, c) : r.num ? '#' + esc(r.num) : '') + '</span> ' + name(r, c) + '<small>' + who(r) + '</small>' + (c.edit ? hand(r) : '') + '</div><div class="osr-ord">' + order(r) + '</div></header>' + (c.open === r.x.name && r.prof ? '<div class="o27-xin">' + r.prof() + '</div>' : '') +
      [GROUPS[0], GROUPS[1].concat(GROUPS[5]), GROUPS[3].concat(GROUPS[4]), GROUPS[2]].map((g) => '<dl class="n' + (g.length) + '">' + g.map((q) => '<div><dt>' + lab(q) + '</dt><dd>' + q[2](r.o, r.s) + '</dd></div>').join('') + '</dl>').join('') +
      '<div class="osr-in"><label>Bat path' + field(r, 'path', 'Bat path') + '</label><label>Hitter type' + field(r, 'type', 'Hitter type') + '</label><label class="wide">Notes' + field(r, 'note', 'Notes') + '</label></div></section>').join('');
  }
  // ---- the stat table: every hitter on the team in one sortable table, best in each column in bold (a * means he bats left, # switch)
  const QUAL = 2;      // plate appearances per team game to count as a leader in a rate stat
  // what is on the hitter's card (js/scoutcard.js). A printed page only has room for the ones not in SCREEN, plus whatever it is ranked by
  const S = window.ScoutCard, SCREEN = ['ppa', 'sw', 'gb'], COLS = S.bats.filter((d) => d.k !== 'pct');
  const tv = (r, k) => { if (k === 'name') return r.x.name; if (k === 'yr') return ['Fr', 'So', 'Jr', 'Sr', 'Gr'].indexOf(r.x.yr); if (k === 'num') return r.num === '' ? null : +r.num; if (k === 'pos') return r.x.pos || null; return r.o.pa ? S.stat(S.BATS[k], r.o, r.s) : null; };
  function table(rows, c) {      // c: { sort, open, print }
    const have = rows.filter((r) => r.o.pa), G = Math.max(0, ...have.map((r) => r.o.g || 0)), need = Math.max(10, QUAL * G), so = c.sort || ['pa', -1], lead = {}, TC = c.print ? COLS.filter((d) => !SCREEN.includes(d.k) || d.k === so[0]) : COLS;
    const enough = (r, d) => !d.ok || d.ok(r.o, r.s), can = (r, d) => r.o.pa && (d.ok ? enough(r, d) : d.t || d.low ? r.o.pa >= need : true);
    TC.forEach((d) => { const p = have.filter((r) => tv(r, d.k) != null && can(r, d)).map((r) => tv(r, d.k)); if (!d.no && p.length > 1 && Math.max(...p) !== Math.min(...p)) lead[d.k] = d.low ? Math.min(...p) : Math.max(...p); });
    const by = S.BATS[so[0]], short = (r) => !!(by && (by.t || by.low || by.ok) && r.o.pa && tv(r, so[0]) != null && !can(r, by));      // too little behind it to rank: listed after everyone who has enough
    const L = rows.slice().sort((a, b) => { const u = tv(a, so[0]), v = tv(b, so[0]), z = short(a) - short(b); if (z && u != null && v != null) return z; if (u == null) return v == null ? 0 : 1; if (v == null) return -1; return (typeof u === 'string' ? u.localeCompare(v) : u - v) * so[1] || (b.o.pa || 0) - (a.o.pa || 0); });
    const th = (k, l, cls, tip) => '<th scope="col"' + (tip ? ' title="' + esc(tip) + '"' : '') + ' class="' + (cls || '') + (so[0] === k ? ' on' : '') + '"' + (c.print ? '' : ' data-tk="' + k + '" tabindex="0"') + (so[0] === k ? ' aria-sort="' + (so[1] > 0 ? 'ascending' : 'descending') + '"' : '') + '>' + l + '</th>';
    const T = { l: [0, 0], r: [0, 0] }; ['pa', 'ab', 'r_', 'hits', 'd2', 'd3', 'hr', 'rbi', 'sb', 'cs', 'bbn', 'so', 'hbp', 'sh', 'sf'].forEach((k) => { T[k] = have.reduce((a, r) => a + (r.o[k] || 0), 0); });
    have.forEach((r) => ['l', 'r'].forEach((q) => { T[q][0] += r.o[q][0]; T[q][1] += r.o[q][1]; }));
    const den = T.ab + T.bbn + T.hbp + T.sf; Object.assign(T, { avg: T.ab ? T.hits / T.ab : null, obp: den ? (T.hits + T.bbn + T.hbp) / den : null, slg: T.ab ? (T.hits + T.d2 + 2 * T.d3 + 3 * T.hr) / T.ab : null, woba: den ? have.reduce((a, r) => a + r.o.woba * (r.o.ab + r.o.bbn + r.o.hbp + r.o.sf), 0) / den : null, bb: T.pa ? 100 * T.bbn / T.pa : null, k: T.pa ? 100 * T.so / T.pa : null });
    const tot = { o: T, s: {}, x: {} }, rk = (r, i) => (short(r) || (by && (!r.o.pa || tv(r, so[0]) == null)) ? '' : i + 1);
    return (c.print ? '' : S.rankPick(COLS, so[0], 'Pick one, or tap a heading.')) + '<div class="osr-tw"><table class="osr-bb"><thead><tr><th scope="col" class="rk">Rk</th>' + th('name', 'Name', 'nm') + th('num', 'No.') + th('pos', 'Pos', 'tx') + th('yr', 'Yr', 'tx') + TC.map((d) => th(d.k, d.l, '', d.n)).join('') + '</tr></thead><tbody>' +
      L.map((r, i) => '<tr' + (r.o.pa && r.o.pa < need ? ' class="few"' : '') + '><td class="rk">' + rk(r, i) + '</td><th scope="row" class="nm">' + (c.print || !r.prof ? esc(r.x.name) : '<button type="button" class="o27-open" data-h="' + esc(r.x.name) + '" aria-expanded="' + (c.open === r.x.name) + '">' + esc(r.x.name) + '</button>') + (r.x.b === 'L' ? '*' : r.x.b === 'S' ? '#' : '') + '</th><td>' + esc(r.num) + '</td><td class="tx">' + esc(r.x.pos || '') + '</td><td class="tx">' + esc(r.x.yr || '') + '</td>' +
        TC.map((d) => { const v = tv(r, d.k); return '<td class="' + (so[0] === d.k ? 'on' : '') + (v != null && v === lead[d.k] && can(r, d) ? ' ld' : '') + (v != null && !enough(r, d) ? ' thin' : '') + '">' + (r.o.pa ? S.statTxt(d, v) : '') + '</td>'; }).join('') + '</tr>' +
        (!c.print && c.open === r.x.name && r.prof ? '<tr class="osr-px"><td colspan="' + (TC.length + 5) + '"><div class="o27-xin">' + r.prof() + '</div></td></tr>' : '')).join('') +
      '</tbody><tfoot><tr><td class="rk"></td><th scope="row" class="nm">All of them</th><td></td><td></td><td></td>' + TC.map((d) => { const v = T.pa ? tv(tot, d.k) : null; return '<td class="' + (so[0] === d.k ? 'on' : '') + '">' + (v == null ? '' : S.statTxt(d, v)) + '</td>'; }).join('') + '</tr></tfoot></table></div>' +
      '<p class="' + (c.print ? '' : 'hm-note') + '">Bold is the team best. Rates, and stats where the lowest is best, need ' + need + ' plate appearances to rank, and hitters short of that are dimmed and listed last. Some stats have their own minimum, shown when you pick them. * bats left, # switch.' + (c.print ? '' : ' A dash means we do not have that stat for him.') + '</p>';
  }
  // ---- the back of his card: who he is, every season we can confirm, and 2026 against our pitchers (data/opp_bio_2027.json, coaches only)
  function profile(r, team, under, use, phone) {
    const b = r.bio || {}, x = r.x, past = b.past || [], V = b.vs || [], SUM = ['pa', 'ab', 'h', 'd2', 'd3', 'hr', 'bb', 'hbp', 'k'];
    const row = (o, a, z) => '<tr' + (z ? ' class="tot"' : '') + '>' + a + [o.gp || '', o.ab, o.r, o.h, o.hd, o.ht, o.hr, o.rbi, o.bb, o.k, o.sb].map((v) => '<td>' + v + '</td>').join('') + [o.avg, o.obp, o.slg, o.obp == null || o.slg == null ? null : o.obp + o.slg].map((v) => '<td>' + D3(v) + '</td>').join('') + '</tr>';
    const facts = [['Height', b.ht ? b.ht.replace('-', "'").replace(/"+$/, '') + '"' : ''], ['Weight', b.wt ? b.wt + ' lbs' : ''], ['Bats / throws', x.b && x.t ? x.b + ' / ' + x.t : x.b ? 'Bats ' + x.b : ''], ['Class', { Fr: 'Freshman', So: 'Sophomore', Jr: 'Junior', Sr: 'Senior', Gr: 'Graduate' }[x.yr] || ''], ['Hometown', b.home], ['High school', b.hs], ['School now', team], [past.length > 1 ? 'Past schools' : 'Past school', past.join(', ')]].filter((q) => q[1]);
    const car = (b.car || []).length ? '<h5>College career</h5><div class="osr-tw"><table class="bk-t"><thead><tr><th>Year</th><th class="sc">School</th><th class="sc">Level</th>' + ['G', 'AB', 'R', 'H', '2B', '3B', 'HR', 'RBI', 'BB', 'SO', 'SB', 'BA', 'OBP', 'SLG', 'OPS'].map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + b.car.map((o) => row(o, '<td>' + o.y + '</td><td class="sc">' + esc(o.sch) + '</td><td class="sc">' + esc(o.lv) + '</td>')).join('') + (b.tot ? row(b.tot, '<td colspan="3" class="sc">' + b.tot.n + ' seasons</td>', 1) : '') + '</tbody></table></div>' : '<p class="osc-note">No college stats for him yet.</p>';
    const po = b.pos, PN = { PH: 'Pinch hit', PR: 'Pinch ran', DH: 'DH', P: 'Pitched' }, tg = r.o.g || 0;
    const pos = po ? '<h5>Where he played in 2026' + (po.at ? ' (' + esc(po.at) + ')' : '') + '</h5><ul class="bk-pos">' + po.pos.map((q) => '<li><b>' + (PN[q[0]] || q[0]) + '</b> ' + q[1] + (q[1] === 1 ? ' game' : ' games') + '</li>').join('') + '</ul>' + (po.g < tg ? '<p class="osc-note">From the box scores of ' + po.g + ' of his ' + tg + ' games. A game at two positions counts at both.</p>' : '') : '';
    const s = {}; SUM.forEach((k) => { s[k] = V.reduce((a, q) => a + (q[k] || 0), 0); });
    const vr = (q, n, z) => '<tr' + (z ? ' class="tot"' : '') + '><td class="sc">' + esc(n) + '</td>' + SUM.map((k) => '<td>' + (q[k] || 0) + '</td>').join('') + '</tr>';
    const grp = (t, L) => (L.length ? '<tr class="gp"><td colspan="10" class="sc">' + t + '</td></tr>' + L.map((q) => vr(q, q.p)).join('') : ''), us = V.length ? '<h5>Against Cleary in 2026: ' + s.h + '-for-' + s.ab + [[s.hr, 'HR'], [s.bb, 'BB'], [s.k, 'SO']].filter((q) => q[0]).map((q) => ', ' + q[0] + ' ' + q[1]).join('') + '</h5><div class="osr-tw fit"><table class="bk-t vs"><thead><tr><th class="sc">Pitcher</th>' + ['PA', 'AB', 'H', '2B', '3B', 'HR', 'BB', 'HBP', 'SO'].map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + grp('Pitching for us in 2027', V.filter((q) => q.back)) + grp('Not pitching for us in 2027', V.filter((q) => !q.back)) + (V.length > 1 ? vr(s, 'All pitchers', 1) : '') + '</tbody></table></div>' : '<h5>Against Cleary in 2026</h5><p class="osc-note">He did not bat against us last year.</p>';
    // computers get the one-page report, phones the same thing in tabs
    return '<article class="bk"><header>' + (b.photo ? '<img class="bk-ph" src="' + esc(b.photo) + '" alt="' + esc(x.name) + '" width="120" height="150" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="if(this.naturalWidth===240&&this.naturalHeight===500)this.remove()" onerror="this.remove()">' : '') + (r.num !== '' ? '<span class="bk-n">' + esc(r.num) + '</span>' : '') + '<div><h4>' + esc(x.name) + '</h4><p>' + esc([x.pos, team].filter(Boolean).join(', ')) + '</p>' + '</div></header>' + (phone ? window.OppUse.tabs([['s', 'Scouting', under ? '<div class="bk-hits">' + under.replace('<h4>' + esc(x.name) + '</h4>', '') + '</div>' : ''], ['u', 'Usage', use || pos], ['b', 'Background', '<dl>' + facts.map((q) => '<div><dt>' + q[0] + '</dt><dd>' + esc(q[1]) + '</dd></div>').join('') + '</dl>' + car + us]]) : '<dl>' + facts.map((q) => '<div><dt>' + q[0] + '</dt><dd>' + esc(q[1]) + '</dd></div>').join('') + '</dl>' + pos + car + (under ? '<div class="bk-two"><div>' + us + '</div><div class="bk-hits"><h5>How he hits</h5>' + under.replace('<h4>' + esc(x.name) + '</h4>', '') + '</div></div>' : us) + (use ? '<details class="ou-more-l bk-use"><summary>Usage: lineup spots, positions and last games</summary>' + use + '</details>' : '')) + '</article>';
  }
  const KEY = '1st P: how often he swings at the first pitch. SB: steals / tries. vs LHP, vs RHP: average against lefties and righties. S/M: share of his swings that miss. ISO: SLG minus AVG. BB and SO: total, then share of his plate appearances. (of PA): share of his plate appearances with every pitch marked. (AB): his at-bats against that hand.';
  const lists = '<datalist id="osr-paths"><option value="Flat"><option value="Flat-ish"><option value="Diagonal"><option value="Diagonal Uphill"><option value="Uphill"><option value="Flat-ish Big Swing"></datalist>';
  function print(rows, head, sub, tbl) {
    document.querySelectorAll('.osr-print, .osr-page').forEach((n) => n.remove());
    const st = document.createElement('style'); st.className = 'osr-page'; st.textContent = '@page { size: letter landscape; margin: 0.35in; }'; document.head.appendChild(st);
    const p = document.createElement('div'); p.className = 'osr-print'; p.innerHTML = '<div class="osr-title"><b>' + esc(head) + '</b><span>' + esc(sub) + '</span></div>' + (tbl ? table(rows, { print: true, sort: tbl }) : grid(rows, { print: true }) + '<p>' + KEY + '</p>'); document.body.appendChild(p);
    document.body.classList.add('print-osr');
    const done = () => { document.body.classList.remove('print-osr'); p.remove(); st.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
  }
  window.OppSheet = { SORTS, table, profile, grid, cards, print, val, KEY, lists };
})();
