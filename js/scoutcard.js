// ---------- Scouting pieces shared by the Lab's Opponents page and the PDP app: spray chart, hitter card, pitcher usage (data/scout_2027.json, tools/build_scout.py)
(function () {
  if (window.ScoutCard) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // field in polar terms: angle from the left field line (0) to the right field line (90); outfield ring and infield ring
  const OF = [['Left', ['lf line', 'lf'], 0, 24], ['Left center', ['lcf'], 24, 38], ['Center', ['cf'], 38, 52], ['Right center', ['rcf'], 52, 66], ['Right', ['rf', 'rf line'], 66, 90]];
  const IF = [['Third', ['3b'], 0, 20], ['Short', ['5-6', 'ss'], 20, 41], ['Middle', ['mid', 'p', 'c'], 41, 49], ['Second', ['2b', '3-4'], 49, 70], ['First', ['1b'], 70, 90]];
  const X = 160, Y = 268, pt = (r, a) => { const t = (a - 45) * Math.PI / 180; return [X + r * Math.sin(t), Y - r * Math.cos(t)].map((v) => v.toFixed(1)).join(' '); };
  const wedge = (r1, r2, a1, a2) => 'M' + pt(r1, a1) + 'L' + pt(r2, a1) + 'A' + r2 + ' ' + r2 + ' 0 0 1 ' + pt(r2, a2) + 'L' + pt(r1, a2) + 'A' + r1 + ' ' + r1 + ' 0 0 0 ' + pt(r1, a1) + 'Z';
  function spray(h, label) {
    const n = Object.values(h.z).reduce((a, b) => a + b, 0); if (!n) return '';
    const cnt = (z) => z.reduce((a, k) => a + (h.z[k] || 0), 0), all = OF.concat(IF).map((w) => cnt(w[1]) / n), top = Math.max(...all);
    const draw = (W, r1, r2, off, at) => W.map((w, i) => { const s = all[off + i], c = cnt(w[1]), g = w[1].reduce((a, k) => a + ((h.hz || {})[k] || 0), 0), m = pt(at, (w[2] + w[3]) / 2).split(' ');
      return '<path d="' + wedge(r1, r2, w[2], w[3]) + '" fill="rgba(255,93,115,' + (0.05 + 0.75 * (top ? s / top : 0)).toFixed(2) + ')" stroke="rgba(160,205,255,.45)"><title>' + w[0] + ': ' + c + ' of ' + n + ' balls in play, ' + g + ' hits</title></path><text x="' + m[0] + '" y="' + (+m[1] + (w[3] - w[2] < 16 && r2 < 200 ? -14 : 5)) + '" text-anchor="middle">' + Math.round(100 * s) + '%</text>'; }).join('');
    return '<svg class="osc-field" viewBox="-18 8 356 266" role="img" aria-label="Where ' + esc(label) + ' hits the ball">' + draw(OF, 146, 246, 0, 198) + draw(IF, 58, 142, 5, 108) + '<path d="' + 'M' + pt(0, 0) + 'L' + pt(54, 0) + 'A54 54 0 0 1 ' + pt(54, 90) + 'Z" fill="rgba(160,205,255,.06)" stroke="rgba(160,205,255,.45)"/></svg>';
  }
  const p0 = (v) => (v == null ? '—' : Math.round(v) + '%');
  function reads(h, lg) {      // plain facts (no advice on how to play him), only when the sample and the gap are both real
    const o = [], g = h.gs.reduce((a, b) => a + b, 0), a = h.air.reduce((x, y) => x + y, 0), L = lg.gsp, A = lg.airp;
    if (g >= 20) { const l = 100 * h.gs[0] / g, r = 100 * h.gs[2] / g; if (l >= L[0] + 14) o.push('<b>Grounders go left.</b> ' + p0(l) + ' of his ground balls go to the left side (most hitters: ' + L[0] + '%).'); else if (r >= L[2] + 14) o.push('<b>Grounders go right.</b> ' + p0(r) + ' of his ground balls go to the right side (most hitters: ' + L[2] + '%).'); }
    if (a >= 20) { const l = 100 * h.air[0] / a, r = 100 * h.air[2] / a; if (l >= A[0] + 13) o.push('<b>Fly balls and liners go left.</b> ' + p0(l) + ' of his balls in the air go that way (most hitters: ' + A[0] + '%).'); else if (r >= A[2] + 13) o.push('<b>Fly balls and liners go right.</b> ' + p0(r) + ' of his balls in the air go that way (most hitters: ' + A[2] + '%).'); }
    if (h.fp != null) { if (h.fp >= lg.fp + 10) o.push('<b>Swings early.</b> He swings at the first pitch ' + p0(h.fp) + ' of the time (most hitters: ' + p0(lg.fp) + ').'); else if (h.fp <= lg.fp - 11) o.push('<b>Takes the first pitch.</b> He swings at only ' + p0(h.fp) + ' of first pitches (most hitters: ' + p0(lg.fp) + ').'); }
    if (h.miss != null) { if (h.miss >= lg.miss + 8) o.push('<b>He swings and misses.</b> ' + p0(h.miss) + ' of his swings (most hitters: ' + p0(lg.miss) + ').'); else if (h.miss <= lg.miss - 8) o.push('<b>Hard to strike out swinging.</b> He misses on only ' + p0(h.miss) + ' of his swings (most hitters: ' + p0(lg.miss) + ').'); }
    if (h.klook != null && h.klook >= lg.klook + 17) o.push('<b>He gets caught looking.</b> ' + p0(h.klook) + ' of his strikeouts are called (most hitters: ' + p0(lg.klook) + ').');
    if (h.gb != null && h.bip >= 40) { if (h.gb >= lg.gb + 12) o.push('<b>Ground-ball hitter.</b> ' + p0(h.gb) + ' of his outs in play are on the ground (most hitters: ' + p0(lg.gb) + ').'); else if (h.gb <= lg.gb - 12) o.push('<b>Fly-ball hitter.</b> Only ' + p0(h.gb) + ' of his outs in play are on the ground (most hitters: ' + p0(lg.gb) + ').'); }
    if (h.sb[1] >= 8) o.push('<b>He runs.</b> ' + h.sb[0] + ' steals in ' + h.sb[1] + ' tries' + (h.sb2 >= 3 ? ', ' + h.sb2 + ' of them for third' : '') + '.');
    if (h.bunt >= 5) o.push('<b>He bunts.</b> ' + h.bunt + ' bunts last season.');
    return o;
  }
  // pa: his season plate appearances. With it, every number says how many of them it rests on
  function hitter(name, h, lg, pa) {
    const n = pa && h.n, of = (k, v) => (n && v != null ? '<small>' + Math.min(k, pa) + ' of ' + pa + ' PA</small>' : ''), c = (k, one, many) => (k ? k.toLocaleString() + ' ' + (k === 1 ? one : many) : '');
    const from = n ? '<p class="osc-note osc-from">Counted from ' + [c(n.fp, 'first pitch', 'first pitches'), c(n.pit, 'pitch', 'pitches'), c(n.sw, 'swing', 'swings'), c(n.outs, 'out in play', 'outs in play')].filter(Boolean).join(', ') + '. Pitch numbers only use at-bats where the scorer logged every pitch.</p>' : '';
    const r = reads(h, lg);
    return '<div class="osc-card"><div class="osc-pic">' + spray(h, name) + '<p class="osc-note">' + h.bip + ' balls in play' + (h.bip < 40 ? ', a small sample' : '') + '. Redder means more balls go there.</p></div><div class="osc-txt"><h4>' + esc(name) + '</h4>' + (r.length ? '<ul class="hm-insights osc-reads">' + r.map((x) => '<li>' + x + '</li>').join('') + '</ul>' : '<p class="osc-note">Nothing far from what most hitters do.</p>') +
      '<dl class="osc-stats">' + [['First-pitch swing', p0(h.fp) + of(n && n.tr, h.fp)], ['Swing', p0(h.sw) + of(n && n.tr, h.sw)], ['Miss per swing', p0(h.miss) + of(n && n.tr, h.miss)], ['Outs on the ground', p0(h.gb) + of(h.pa, h.gb)], ['Pitches per PA', (h.ppa == null ? '—' : h.ppa.toFixed(2)) + of(n && n.tr, h.ppa)], ['Steals', h.sb[0] + ' of ' + h.sb[1]]].map(([a, b]) => '<div><dt>' + a + '</dt><dd>' + b + '</dd></div>').join('') + '</dl>' + from + '</div></div>';
  }
  const day = (s) => { const d = new Date(s + 'T12:00:00'); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
  const SLOT = ['game 1', 'game 2', 'game 3', 'game 4'];
  function role(a) { const s = a.slot, m = Math.max(...s), k = s.indexOf(m); if (a.gs >= 3 && a.gs >= a.g * .4) return 'Starter' + (m >= 3 && m >= a.gs * .5 ? ', usually ' + SLOT[k] : ''); if (a.sv >= 3 || (a.fin >= 6 && a.fin >= a.g * .5)) return 'Finishes games'; if (a.gs >= 2) return 'Starts and relieves'; return a.ip / a.g >= 2 ? 'Long relief' : 'Relief'; }
  // status: name -> 'back' | 'maybe' | 'transfer' (anyone missing has left)
  function usage(S, status) {
    const est = Object.values(status).some((x) => x === 'maybe'), rows = Object.entries(S.arms).map(([n, a]) => ({ n, a, r: role(a), st: status[n] })).filter((x) => x.a.ip >= 8 || x.a.g >= 6).sort((x, y) => (x.st ? 0 : 1) - (y.st ? 0 : 1) || y.a.ip - x.a.ip);
    const back = rows.filter((x) => x.st), sp = back.filter((x) => /^Start/.test(x.r)).slice(0, 4), fin = back.filter((x) => x.r === 'Finishes games').slice(0, 2), run = back.filter((x) => x.a.ag[1] >= 8 && x.a.ag[0] / x.a.ag[1] >= .85).sort((x, y) => y.a.ag[0] - x.a.ag[0]).slice(0, 2), t = S.team, o = [];
    o.push(sp.length ? '<b>Starters ' + (est ? 'who could be back' : 'back') + ':</b> ' + sp.map((x) => esc(x.n) + ' (' + x.a.gs + ' starts, ' + x.a.ips + ' innings a start)').join(', ') + '.' : '<b>No regular 2026 starter ' + (est ? 'should be' : 'is') + ' back.</b>');
    if (fin.length) o.push('<b>Late innings:</b> ' + fin.map((x) => esc(x.n) + ' finished ' + x.a.fin + ' games' + (x.a.sv ? ' with ' + x.a.sv + ' saves' : '')).join(', ') + '.');
    o.push('<b>How deep they go:</b> their starters averaged ' + t.ips + ' innings, and they used ' + t.per + ' pitchers a game.');
    if (run.length) o.push('<b>Allow the most steals:</b> ' + run.map((x) => esc(x.n) + ' (' + x.a.ag[0] + ' steals allowed in ' + x.a.ag[1] + ' tries)').join(', ') + '.');
    const cell = (v) => '<td>' + (v == null ? '—' : v) + '</td>';
    return '<ul class="hm-insights">' + o.map((x) => '<li>' + x + '</li>').join('') + '</ul><div class="hm-tw"><table class="hm-ctable o27-u"><thead><tr><th>Pitcher</th><th>Role</th><th>G</th><th>GS</th><th>IP</th><th>Pitches a start</th><th>Most pitches</th><th>Usual rest</th><th>First-pitch strike</th><th>Miss per swing</th><th>Ground balls</th><th>Steals allowed</th><th>Last outing</th></tr></thead><tbody>' + rows.map((x) => { const a = x.a, l = a.late[a.late.length - 1]; return '<tr' + (x.st ? '' : ' class="gone"') + '><td class="cname"><b>' + esc(x.n) + '</b>' + (x.st ? (x.st === 'maybe' ? '' : '<em class="o27-tag">Back</em>') : '<em class="o27-tag off">Gone</em>') + '</td><td>' + x.r + '</td>' + cell(a.g) + cell(a.gs) + cell(ip(a.ip)) + cell(a.nps) + cell(a.npmax) + cell(a.rest == null ? null : a.rest + (a.rest === 1 ? ' day' : ' days')) + cell(a.fps == null ? null : p0(a.fps)) + cell(a.miss == null ? null : p0(a.miss)) + cell(a.gb == null ? null : p0(a.gb)) + cell(a.ag[1] ? a.ag[0] + ' of ' + a.ag[1] : null) + '<td>' + day(l[0]) + ', ' + l[3] + ' IP' + (l[4] ? ', ' + l[4] + ' pitches' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  const ip = (v) => { let w = Math.floor(v + .01), t = Math.round((v - w) * 3); if (t === 3) { w++; t = 0; } return w + '.' + t; };
  // the whole report for one opponent, for the PDP app (data/scout_pdp.json)
  function report(d, name) {
    const T = d.teams[name]; if (!T) return '<div class="osc-app"><p class="osc-note">No scouting numbers for ' + esc(name) + '. The NAIA site has no 2026 stats for them.</p></div>';
    return '<div class="osc-app"><h3>' + esc(name) + ' hitters</h3><p class="osc-note">' + (T.est ? 'Their 2027 roster is not posted yet, so this is everyone from 2026 who could be back.' : 'Players on their 2027 roster.') + ' Tap a name to see where he hits it.</p>' +
      T.hit.map((h) => { const r = reads(h.s, d.lg)[0]; return '<details class="osc-h"><summary><b>' + esc(h.name) + '</b><span>' + esc(h.line) + '</span>' + (r ? '<i>' + r.replace(/<b>(.*?)<\/b>.*/, '$1') + '</i>' : '') + '</summary>' + hitter(h.name, h.s, d.lg) + '</details>'; }).join('') +
      '<h3>How they use pitchers</h3>' + usage({ arms: T.arms, team: T.team }, T.st) + '<p class="osc-note">From the play-by-play of ' + T.games + ' games in 2026.</p></div>';
  }
  window.ScoutCard = { report, hitter, usage, spray, reads, role, esc };
})();
