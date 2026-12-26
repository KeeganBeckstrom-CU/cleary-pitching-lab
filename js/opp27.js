// ---------- 2027 opponents: who is back, who left, who is new (data/opp_2027.json, tools/build_opp27.py)
(function () {
  const host = document.getElementById('opp27'); if (!host) return;
  const HIT = !!window.LAB_SOURCES, esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const F3 = (v) => (v == null ? '—' : v.toFixed(3).replace(/^0/, '')), P1 = (v) => (v == null ? '—' : v.toFixed(1) + '%'), F2 = (v) => (v == null ? '—' : v.toFixed(2));
  const cut = (a) => (a && a[1] >= 15 ? F3(a[0] / a[1]) + '<i>' + a[1] + ' AB</i>' : '—');
  const ord = (n) => n + ((n % 100 > 10 && n % 100 < 14) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10 < 4 ? n % 10 : 0]);
  const KEY = 'clearyLab.opp27'; let D = null, SCT = null, JUC = null, PRK = null, open = null, yr27 = null, team = null, side = HIT ? 'p' : 'h', sort = null, all = false;
  try { team = sessionStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
  const tag = (x) => (x.st === 'transfer' ? '<em class="o27-tag new">From ' + esc(x.from) + '</em>' : x.st === 'maybe' ? '' : x.st === 'new' ? '<em class="o27-tag new">New</em>' : '<em class="o27-tag">Back</em>');
  const cls = (p) => (p == null ? '' : p >= 80 ? ' class="hi"' : p <= 20 ? ' class="lo"' : '');
  const H = [['name', 'Hitter'], ['pos', 'Pos'], ['yr', 'Class'], ['pa', 'PA'], ['avg', 'AVG', F3], ['obp', 'OBP', F3], ['slg', 'SLG', F3], ['woba', 'wOBA', F3], ['pct', 'NAIA %ile'], ['k', 'K %', P1], ['bb', 'BB %', P1], ['hr', 'HR'], ['sb', 'SB'], ['l', 'vs LHP'], ['r', 'vs RHP']];
  const P = [['name', 'Pitcher'], ['pos', 'Throws'], ['yr', 'Class'], ['ipn', 'IP'], ['gs', 'GS'], ['era', 'ERA', F2], ['fip', 'FIP', F2], ['pct', 'NAIA %ile'], ['k', 'K %', P1], ['bb', 'BB %', P1], ['hbp', 'HBP %', P1], ['hr', 'HR'], ['l', 'vs LHH'], ['r', 'vs RHH']];
  const val = (x, k, s) => (k === 'name' ? x.name : k === 'pos' ? x.pos : k === 'yr' ? ['Fr', 'So', 'Jr', 'Sr', 'Gr'].indexOf(x.yr) : (k === 'l' || k === 'r') ? (x[s][k][1] >= 15 ? x[s][k][0] / x[s][k][1] : null) : x[s][k]);
  const throws = (p) => (/LHP/.test(p) ? 'L' : /RHP/.test(p) ? 'R' : '—');
  const now = (T) => (T.g7 >= 1 && yr27 !== false), fld = (T, s) => (now(T) ? s + '7' : s);
  function table(T, side_) {
    const s = side_, q = fld(T, s), yes = T.g7 >= 1;
    const C = s === 'h' ? H : P, vol = s === 'h' ? 'pa' : 'ipn', min = (s === 'h' ? 30 : 8) * (yes && now(T) ? Math.min(1, T.g7 / 25) : 1); let rows = T.players.filter((x) => x[q] && x[q][vol] > 0);
    const big = rows.filter((x) => x[q][vol] >= min), hidden = rows.length - big.length; if (!all && big.length) rows = big;
    const so = sort || [vol, -1]; rows = rows.slice().sort((a, b) => { const u = val(a, so[0], q), v = val(b, so[0], q); if (u == null) return 1; if (v == null) return -1; return (typeof u === 'string' ? u.localeCompare(v) : u - v) * so[1]; });
    if (!rows.length) return '<p class="hm-sub">Nobody on this list has ' + (now(T) ? '2027' : '2026') + ' NAIA ' + (s === 'h' ? 'hitting' : 'pitching') + ' stats.</p>';
    const cell = (x, [k, , f]) => { const o = x[q]; if (k === 'name') return '<td class="cname">' + (s === 'h' && spr(T, x) ? '<button type="button" class="o27-open" data-h="' + esc(x.name) + '" aria-expanded="' + (open === x.name) + '">' + esc(x.name) + '</button>' : '<b>' + esc(x.name) + '</b>') + tag(x) + '</td>'; if (k === 'pos') return '<td>' + (s === 'p' ? throws(x.pos) : esc(x.pos || '—')) + '</td>'; if (k === 'yr') return '<td>' + esc(x.yr || '—') + '</td>'; if (k === 'ipn') return '<td>' + o.ip + '</td>'; if (k === 'l' || k === 'r') return '<td class="o27-cut">' + cut(o[k]) + '</td>'; if (k === 'pct') return '<td' + cls(o.pct) + '>' + (o.pct == null ? '—' : ord(o.pct)) + '</td>'; return '<td>' + (f ? f(o[k]) : o[k]) + '</td>'; };
    return '<div class="hm-tw"><table class="hm-ctable o27-t"><thead><tr>' + C.map(([k, l]) => '<th data-k="' + k + '" tabindex="0"' + (so[0] === k ? ' class="sorted' + (so[1] > 0 ? ' asc' : '') + '"' : '') + '>' + l + '</th>').join('') + '</tr></thead><tbody>' + rows.map((x) => '<tr>' + C.map((c) => cell(x, c)).join('') + '</tr>' + (s === 'h' && open === x.name && spr(T, x) ? '<tr class="o27-x"><td colspan="' + C.length + '"><div class="o27-xin">' + ScoutCard.hitter(x.name, spr(T, x), SCT.lg) + '</div></td></tr>' : '')).join('') + '</tbody></table></div>' +
      (hidden && (all || big.length) ? '<button type="button" class="hm-btn sm o27-more">' + (all ? 'Show regulars only' : 'Show ' + hidden + ' more with a small sample') + '</button>' : '');
  }
  const jcOf = (T, x) => JUC && JUC.teams[T.team] && JUC.teams[T.team][x.name], jcAny = (T) => JUC && JUC.teams[T.team];
  function juco(T, x) {
    const j = jcOf(T, x); if (!j) return ''; const h = j.h, p = j.p, o = [];
    if (h) o.push([h.avg, h.obp, h.slg].map(F3).join('/') + ' in ' + h.pa + ' PA, ' + h.hr + ' HR, K ' + P1(h.k) + ', BB ' + P1(h.bb) + (h.exp ? '. <em>NAIA projection: ' + F3(h.exp.woba) + ' wOBA</em>' : ''));
    if (p) o.push(F2(p.era) + ' ERA in ' + p.ip + ' IP, K ' + P1(p.k) + ', BB ' + P1(p.bb) + (p.exp ? '. <em>NAIA projection: ' + F2(p.exp.fip) + ' FIP</em>' : ''));
    return '<li class="jc"><b>' + esc(x.name) + '</b> ' + esc([x.pos, x.yr].filter(Boolean).join(', ')) + '<span>' + esc(j.sch) + (j.y === 2026 ? '' : ' (' + j.y + ')') + (j.named ? '' : ', matched by name') + '</span><span>' + o.join('</span><span>') + '</span></li>';
  }
  const dif = (v) => (v >= 1.005 ? Math.round(100 * (v - 1)) + '% more' : v <= .995 ? Math.round(100 * (1 - v)) + '% fewer' : 'about the same number of');
  function park(T) {
    if (!PRK) return ''; const at = T.where === 'home' ? 'Cleary' : T.team, p = PRK.parks[at]; if (!p) return ''; const w = T.where === 'home' ? PRK.parks[T.team] : p;
    return '<p class="o27-park"><b>' + (T.where === 'home' ? 'Our home park' : 'Their park') + '</b> ' + (p.hr && Math.abs(p.hr - 1) >= .05 ? 'sees ' + dif(p.hr) + ' home runs than a normal park' : 'sees about a normal number of home runs') + ' (' + p.home + ' home games, ' + PRK.seasons.replace('-', ' to ') + ').' + (w && w.usual != null ? ' Usual afternoon temperature that week: ' + w.usual + '°, mostly between ' + w.low + '° and ' + w.high + '°.' : '') + '</p>';
  }
  const sct = (T) => SCT && SCT.teams[T.team], fold = (n) => String(n).normalize('NFKD').toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b/g, '').replace(/[^a-z]/g, '');
  function spr(T, x) { const t = sct(T); if (!t || x.st === 'transfer') return null; if (!t.ix) { t.ix = {}; Object.keys(t.hit).forEach((n) => { t.ix[fold(n)] = t.hit[n]; }); } return t.ix[fold(x.name)] || null; }
  function usage(T) { const t = sct(T); if (!t) return ''; const by = {}, st = {}; T.players.forEach((x) => { by[fold(x.name)] = x.st; }); Object.keys(t.arms).forEach((n) => { if (by[fold(n)]) st[n] = by[fold(n)]; }); return ScoutCard.usage(t, st); }
  function notes(T) {
    const h = T.players.filter((x) => x.h && x.h.pa >= 60), p = T.players.filter((x) => x.p && x.p.ipn >= 20), o = [], back = (x) => (x.st === 'transfer' ? ' is new, from ' + esc(x.from) : x.st === 'maybe' ? ' could be back' : ' is back');
    const b = h.slice().sort((x, y) => y.h.woba - x.h.woba)[0], a = p.slice().sort((x, y) => x.p.fip - y.p.fip)[0];
    if (b) o.push('<b>Top bat:</b> ' + esc(b.name) + back(b) + '. He hit ' + [b.h.avg, b.h.obp, b.h.slg].map(F3).join('/') + ' in ' + b.h.pa + ' PA, better than ' + b.h.pct + '% of NAIA hitters.');
    if (a) o.push('<b>Top arm:</b> ' + esc(a.name) + back(a) + '. ' + F2(a.p.fip) + ' FIP and ' + P1(a.p.k) + ' strikeouts in ' + a.p.ip + ' innings.');
    const run = T.players.filter((x) => x.h && x.h.sb >= 10).sort((x, y) => y.h.sb - x.h.sb);
    if (run.length) o.push('<b>Runners:</b> ' + run.slice(0, 4).map((x) => esc(x.name) + ' (' + x.h.sb + ' of ' + (x.h.sb + x.h.cs) + ')').join(', ') + '.');
    const wild = p.filter((x) => x.p.bb + x.p.hbp >= 20).sort((x, y) => y.p.bb + y.p.hbp - x.p.bb - x.p.hbp);
    if (wild.length) o.push('<b>Free passes:</b> ' + wild.slice(0, 3).map((x) => esc(x.name) + ' walked or hit ' + P1(x.p.bb + x.p.hbp)).join(', ') + '.');
    const g = T.gone.filter((x) => (x.h && x.h.pa >= 100) || (x.p && x.p.ipn >= 30)).slice(0, 5);
    if (g.length) o.push('<b>' + (T.status === 'estimate' ? 'Seniors who should be gone:' : 'Not on the 2027 roster:') + '</b> ' + g.map((x) => esc(x.name) + ' (' + (x.h && x.h.pa >= 100 ? F3(x.h.avg) + ' in ' + x.h.pa + ' PA' : F2(x.p.era) + ' ERA in ' + x.p.ip + ' IP') + ')').join(', ') + '.');
    return o.length ? '<ul class="hm-insights">' + o.map((x) => '<li>' + x + '</li>').join('') + '</ul>' : '';
  }
  function detail(T) {
    const st = T.status === 'posted' ? 'From their 2027 roster (' + esc(T.site) + ', read Dec 24, 2026).' : T.status === 'playing' ? 'From everyone who has played for them in 2027, plus 2026 players who could still be back.' : T.status === 'estimate' ? 'Their 2027 roster is not posted yet. This lists every 2026 player who was not a senior or grad student. In past years about ' + D.stay + '% of those regulars came back, so expect some of these names to be gone.' : '';
    const L = T.line, est = T.status === 'estimate' ? 'Up to ' : '';
    const tiles = L ? '<div class="hm-tiles">' + [['Plate appearances back', est + T.pa_back + '%', 'of their 2026 lineup'], ['Batters faced back', est + T.ip_back + '%', 'of their 2026 staff'], ['2026 offense', F3(L.h.avg) + ' / ' + F3(L.h.obp) + ' / ' + F3(L.h.slg), 'wOBA ' + F3(L.h.woba) + ', NAIA ' + F3(D.naia.woba)], ['2026 pitching', F2(L.p.era) + ' ERA', 'K ' + P1(L.p.k) + ', BB ' + P1(L.p.bb) + '. NAIA ERA ' + F2(D.naia.era)]].map(([a, b, c]) => '<div class="hm-tile"><span class="o27-l">' + a + '</span><b class="o27-v">' + b + '</b><span class="o27-s">' + c + '</span></div>').join('') + '</div>' : '';
    const nw = T.new.filter((x) => x.yr !== 'Fr'), fr = T.new.filter((x) => x.yr === 'Fr'), li = (x) => juco(T, x) || '<li><b>' + esc(x.name) + '</b> ' + esc([x.pos, x.yr, x.from].filter(Boolean).join(', ')) + '</li>', noOld = !L;
    const newer = T.new.length ? '<h3 class="hm-h3">' + (noOld ? '2027 roster' : 'New names') + '</h3><p class="hm-sub">' + (noOld ? 'No 2026 numbers for these players.' : 'None of them has 2026 NAIA stats. ' + (jcAny(T) ? 'Where they played junior college ball, those numbers are shown with what players with that line have gone on to do in the NAIA.' : 'They are transfers, redshirts and freshmen.')) + '</p>' + (nw.length ? '<ul class="o27-new">' + nw.map(li).join('') + '</ul>' : '') + (fr.length ? '<details class="o27-fr"><summary>' + fr.length + ' freshmen</summary><ul class="o27-new">' + fr.map(li).join('') + '</ul></details>' : '') : '';
    return '<div class="o27-head"><h3>' + esc(T.team) + '</h3><p>' + esc(T.dates) + ', ' + (T.where === 'home' ? 'home' : 'away') + '</p></div>' + (st ? '<p class="hm-sub">' + st + '</p>' : '') + (T.note ? '<p class="hm-sub">' + esc(T.note) + '</p>' : '') + tiles + park(T) + notes(T) +
      (T.players.length ? '<div class="hm-seg o27-side" role="group" aria-label="Hitters or pitchers"><button type="button" data-s="h" aria-pressed="' + (side === 'h') + '">Their hitters</button><button type="button" data-s="p" aria-pressed="' + (side === 'p') + '">Their pitchers</button>' + (sct(T) ? '<button type="button" data-s="u" aria-pressed="' + (side === 'u') + '">How they use pitchers</button>' : '') + '</div>' + (T.g7 >= 1 && side !== 'u' ? '<div class="hm-seg o27-side o27-yr" role="group" aria-label="Season"><button type="button" data-yr="27" aria-pressed="' + now(T) + '">2027 so far</button><button type="button" data-yr="26" aria-pressed="' + !now(T) + '">2026 season</button></div>' : '') + (side === 'u' && sct(T) ? '<p class="hm-sub">From the play-by-play of ' + sct(T).games + ' games' + (sct(T).g27 ? ', ' + sct(T).g27 + ' of them this season.' : ' in 2026.') + '</p>' + usage(T) : '<p class="hm-sub">' + (side === 'h' && sct(T) ? 'Tap a hitter for his spray chart. ' : '') + (now(T) ? '2027 numbers through ' + T.g7 + ' games.' : '2026 season numbers.') + ' The percentile ranks him in the whole NAIA (100th is best' + (side === 'h' ? ', 60+ PA' : ', by FIP, 20+ innings') + '). Splits need 15 at-bats.</p>' + table(T, side === 'u' ? 'p' : side)) : '') + newer;
  }
  function wx() {
    if (!PRK || !PRK.bands) return ''; const t = PRK.wx_runs, h = PRK.wx_hr;
    return '<h3 class="hm-h3">Ballparks and weather</h3><p class="hm-sub">Runs and home runs a game by temperature, both teams together, from ' + PRK.wx_games.toLocaleString() + ' home games at these 14 schools (' + PRK.seasons.replace('-', ' to ') + ').' + (Math.abs(t.temp10) > 2 * t.temp_se ? ' In the same park, 10 degrees warmer has meant ' + Math.abs(t.temp10).toFixed(1) + (t.temp10 > 0 ? ' more' : ' fewer') + ' runs and ' + Math.abs(h.temp10).toFixed(1) + (h.temp10 > 0 ? ' more' : ' fewer') + ' home runs a game.' : ' In the same park, temperature alone has not changed scoring by a clear amount.') + (Math.abs(t.wind10) > 2 * t.wind_se ? ' 10 mph more wind has meant ' + Math.abs(t.wind10).toFixed(1) + (t.wind10 > 0 ? ' more' : ' fewer') + ' runs; the weather record does not say if it blew in or out.' : '') + ' Over the five seasons, no park here changed total runs by an amount we can separate from luck, so only home runs are listed by park.</p><div class="hm-tw"><table class="hm-ctable"><thead><tr><th>Game temperature</th><th>Games</th><th>Runs a game</th><th>Home runs a game</th></tr></thead><tbody>' + PRK.bands.map((b) => '<tr><td class="cname">' + b.label + '</td><td>' + b.n + '</td><td>' + b.runs.toFixed(1) + '</td><td>' + b.hr.toFixed(2) + '</td></tr>').join('') + '</tbody></table></div>';
  }
  function overview() {
    return '<div class="hm-tw"><table class="hm-ctable o27-all"><thead><tr><th>Opponent</th><th>When</th><th>Where</th><th>2027 roster</th><th>PA back</th><th>Batters faced back</th><th>2026 wOBA</th><th>2026 ERA</th><th>Park, homers</th></tr></thead><tbody>' + D.teams.map((T, i) => '<tr><td class="cname"><a href="#" data-i="' + i + '">' + esc(T.team) + '</a></td><td>' + esc(T.dates) + '</td><td>' + (T.where === 'home' ? 'Home' : 'Away') + '</td><td>' + ({ posted: 'Posted', estimate: 'Estimated', playing: 'From 2027 games', none: 'No data' }[T.status]) + '</td><td>' + (T.pa_back == null ? '—' : (T.status === 'estimate' ? 'up to ' : '') + T.pa_back + '%') + '</td><td>' + (T.ip_back == null ? '—' : (T.status === 'estimate' ? 'up to ' : '') + T.ip_back + '%') + '</td><td>' + (T.line ? F3(T.line.h.woba) : '—') + '</td><td>' + (T.line ? F2(T.line.p.era) : '—') + '</td>' + ['hr'].map((k) => { const p = PRK && PRK.parks[T.team]; return '<td>' + (p && p[k] ? (p[k] >= 1 ? '+' : '−') + Math.abs(Math.round(100 * (p[k] - 1))) + '%' : '—') + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>' + wx();
  }
  function draw() {
    const T = D.teams.find((x) => x.team === team);
    host.innerHTML = '<label class="o27-pick"><span>Opponent</span><select><option value="">All opponents</option>' + D.teams.map((x) => '<option' + (x === T ? ' selected' : '') + ' value="' + esc(x.team) + '">' + esc(x.dates + ': ' + x.team) + '</option>').join('') + '</select></label>' + (T ? detail(T) : overview());
  }
  function pick(t) { team = t; sort = null; all = false; open = null; try { sessionStorage.setItem(KEY, t || ''); } catch (e) { /* storage blocked */ } draw(); }
  host.addEventListener('change', (e) => { if (e.target.matches('select')) pick(e.target.value); });
  function sorter(e) { const th = e.target.closest('.o27-t th'); if (!th) return; const k = th.dataset.k; sort = sort && sort[0] === k ? [k, -sort[1]] : [k, k === 'name' || k === 'pos' || k === 'era' || k === 'fip' ? 1 : -1]; draw(); }
  host.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-i]'); if (a) { e.preventDefault(); pick(D.teams[+a.dataset.i].team); host.closest('.hm-view').scrollIntoView(); return; }
    const h = e.target.closest('[data-h]'); if (h) { const k = h.dataset.h; open = open === k ? null : k; draw(); const b = [...host.querySelectorAll('[data-h]')].find((q) => q.dataset.h === k); if (b) b.focus({ preventScroll: true }); return; }
    const y = e.target.closest('[data-yr]'); if (y) { yr27 = y.dataset.yr === '27'; sort = null; all = false; draw(); return; }
    const s = e.target.closest('[data-s]'); if (s) { side = s.dataset.s; sort = null; all = false; draw(); return; }
    if (e.target.closest('.o27-more')) { all = !all; draw(); return; } sorter(e);
  });
  host.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('th')) sorter(e); });
  fetch('data/opp_2027.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { D = d; draw(); return fetch('data/scout_2027.json').then((r) => (r.ok ? r.json() : null)).then((q) => { SCT = q; draw(); }).catch(() => {}); }).then(() => Promise.all(['juco_2027', 'parks_2027'].map((n) => fetch('data/' + n + '.json').then((r) => (r.ok ? r.json() : null)).catch(() => null)))).then((q) => { [JUC, PRK] = q || []; if (D && (JUC || PRK)) draw(); }).catch(() => { host.innerHTML = '<p class="hm-sub">The opponent list could not load. Check your connection and try again.</p>'; });
})();
