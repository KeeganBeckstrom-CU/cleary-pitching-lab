// ---------- 2027 opponents: who is back, who left, who is new (data/opp_2027.json, tools/build_opp27.py)
(function () {
  const host = document.getElementById('opp27'); if (!host) return;
  const HIT = !!window.LAB_SOURCES, esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const F3 = (v) => (v == null ? '—' : v.toFixed(3).replace(/^0/, '')), P1 = (v) => (v == null ? '—' : v.toFixed(1) + '%'), F2 = (v) => (v == null ? '—' : v.toFixed(2));
  const cut = (a) => (a && a[1] >= 15 ? F3(a[0] / a[1]) + '<i>' + a[1] + ' AB</i>' : '—');
  const ord = (n) => n + ((n % 100 > 10 && n % 100 < 14) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10 < 4 ? n % 10 : 0]);
  const KEY = 'clearyLab.opp27'; let edit = false, ED = {}, edMsg = '', D = null, SCT = null, JUC = null, PRK = null, USE = null, ABIO = null, open = null, yr = null, team = null, side = HIT ? 'p' : 'h', sort = null, all = false;
  try { team = sessionStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
  const tag = (x) => (x.st === 'transfer' ? '<em class="o27-tag new">From ' + esc(x.from) + '</em>' : x.st === 'maybe' ? '' : x.st === 'new' ? '<em class="o27-tag new">New</em>' : '<em class="o27-tag">Back</em>');
  const cls = (p) => (p == null ? '' : p >= 80 ? ' class="hi"' : p <= 20 ? ' class="lo"' : '');
  const H = [['name', 'Hitter'], ['b', 'Bats'], ['pos', 'Pos'], ['yr', 'Class'], ['pa', 'PA'], ['ab', 'AB'], ['avg', 'AVG', F3], ['obp', 'OBP', F3], ['slg', 'SLG', F3], ['woba', 'wOBA', F3], ['pct', 'NAIA %ile'], ['k', 'K %', P1], ['bb', 'BB %', P1], ['hr', 'HR'], ['sb', 'SB'], ['l', 'vs LHP'], ['r', 'vs RHP']];
  const P = [['name', 'Pitcher'], ['t', 'Throws'], ['yr', 'Class'], ['ipn', 'IP'], ['gs', 'GS'], ['era', 'ERA', F2], ['fip', 'FIP', F2], ['pct', 'NAIA %ile'], ['k', 'K %', P1], ['bb', 'BB %', P1], ['hbp', 'HBP %', P1], ['hr', 'HR'], ['l', 'vs LHH'], ['r', 'vs RHH']];
  // then the rest of what is on his card (js/scoutcard.js)
  const SC = window.ScoutCard, DEF = { h: SC.BATS, p: SC.ARMS }, more = (C, s, ks) => C.concat(ks.map((k) => [k, DEF[s][k].l]));
  const H_ = more(H, 'h', ['cs', 'ppa', 'fp', 'sw', 'miss', 'gb']), P_ = more(P, 'p', ['whip', 'w', 'lo', 'sv', 'g', 'bf', 'so', 'bbn', 'h', 'wp', 'ppa', 'fps', 'sw', 'miss', 'gb', 'ips', 'nps', 'npmax', 'rest', 'fin', 'sba']), low = (s, k) => !!(DEF[s][k] && DEF[s][k].low);
  const val = (x, k, s) => (k === 'name' ? x.name : k === 'pos' ? x.pos : k === 'b' || k === 't' ? x[k] : k === 'yr' ? ['Fr', 'So', 'Jr', 'Sr', 'Gr'].indexOf(x.yr) : (k === 'l' || k === 'r') ? (x[s][k][1] >= 15 ? x[s][k][0] / x[s][k][1] : null) : null);
  // ---- what the coaches changed by hand: players who are gone, and sides we did not have. Saved for every coach in the Cleary database (team_data, row opp_edits).
  const ROW = 'opp_edits', LOCAL = 'clearyLab.oppEdits', kn = (n) => String(n).normalize('NFKD').toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, '').replace(/[^a-z ]/g, '').trim();
  const mineOf = (T) => ED[T.team] || {}, edOf = (T, x) => mineOf(T)[kn(x.name)] || {};
  const canEdit = window.LAB_NAME === undefined;      // the players' version only reads
  async function loadEdits() {
    try { ED = JSON.parse(localStorage.getItem(LOCAL) || '{}'); } catch (e) { ED = {}; }
    try { if (!window.LabVault) return; const c = await LabVault.sb(); if (!c) return; const { data, error } = await c.from('team_data').select('data').eq('id', ROW).maybeSingle(); if (!error && data && data.data) ED = data.data; } catch (e) { /* offline: keep this device's copy */ }
    if (canEdit) { waiting().forEach((c) => put(ED, c.t, c.n, c.p)); flush(); }      // what this device has not sent yet goes back on top, then out
  }
  // only the fields that changed are written, onto the newest copy, so two coaches working on one opponent do not wipe out each other
  const FIELDS = ['gone', 'b', 't', 'num', 'path', 'type', 'note', 'spot', 'skip', 'add', 'pos', 'pnote'];
  function put(all, tm, name, patch) { const t = all[tm] = Object.assign({}, all[tm]), k = kn(name), v = Object.assign({ n: name }, t[k]); Object.keys(patch).forEach((f) => { if (patch[f]) v[f] = patch[f]; else delete v[f]; }); if (FIELDS.some((f) => v[f])) t[k] = v; else delete t[k]; }
  // Changes wait in a list on this device until the database has them: [{ id, t: team, n: player, p: what changed }]. Sent again when the signal is back, when the page is looked at, and every 30 seconds.
  const WAIT = 'clearyLab.oppUnsent'; let mem = [], busy = false, again = 0;
  const waiting = () => { try { return JSON.parse(localStorage.getItem(WAIT) || '[]'); } catch (e) { return mem; } };
  const keep = (l) => { mem = l; try { if (l.length) localStorage.setItem(WAIT, JSON.stringify(l)); else localStorage.removeItem(WAIT); } catch (e) { /* storage blocked: kept until the page closes */ } };
  const waitTxt = () => { const n = canEdit && !busy ? waiting().length : 0; return n ? n + (n === 1 ? ' change is' : ' changes are') + ' waiting to send. Saved on this device until the signal is back.' : ''; };
  function saveEdits(tm, name, patch) {
    try { localStorage.setItem(LOCAL, JSON.stringify(ED)); } catch (e) { /* storage blocked */ }
    const l = waiting(), i = l.findIndex((c) => c.t === tm && kn(c.n) === kn(name)), old = i < 0 ? null : l.splice(i, 1)[0];
    l.push({ id: Date.now() + '-' + Math.random(), t: tm, n: name, p: Object.assign({}, old && old.p, patch) }); keep(l); edMsg = 'Saving…'; say(); flush();
  }
  function flush() {
    const l = waiting(); if (busy || !l.length) return; busy = true; clearTimeout(again);
    push(l).then((ok) => {
      busy = false; if (ok) keep(waiting().filter((c) => !l.some((x) => x.id === c.id)));
      if (ok && waiting().length) { flush(); return; }      // typed while that one was sending
      edMsg = ok ? 'Saved for every coach.' : 'Saved on this device, not sent yet.'; say(); if (!ok) again = setTimeout(flush, 30000);
    });
  }
  if (canEdit) { window.addEventListener('online', flush); document.addEventListener('visibilitychange', () => { if (!document.hidden) flush(); }); }
  const say = () => { host.querySelectorAll('.o27-msg').forEach((m) => { m.textContent = edMsg; }); const w = host.querySelector('.o27-wait'); if (w) w.textContent = waitTxt(); };
  async function push(l) {
    try {
      if (!window.LabVault) return false; const c = await LabVault.sb(); if (!c) return false;
      const r = await c.from('team_data').select('data').eq('id', ROW).maybeSingle(); if (r.error) return false;
      const now = (r.data && r.data.data) || {}; l.forEach((x) => put(now, x.t, x.n, x.p));
      const { error } = await c.from('team_data').upsert({ id: ROW, data: now, updated_at: new Date().toISOString() }); return !error;
    } catch (e) { return false; }
  }
  function change(T, name, patch, quiet) { put(ED, T.team, name, patch); saveEdits(T.team, name, patch); if (!quiet) draw(); }
  // the team as it stands: their data with the coaches' changes on top
  function live(T0) {
    const m = mineOf(T0), T = Object.assign({}, T0), out = [];
    T.players = T0.players.filter((x) => { const e = m[kn(x.name)]; if (e && e.gone) { out.push(x); return false; } return true; }).map((x) => { const e = m[kn(x.name)]; return e && (e.b || e.t) ? Object.assign({}, x, e.b ? { b: e.b } : {}, e.t ? { t: e.t } : {}) : x; });
    T.new = T0.new.filter((x) => { const e = m[kn(x.name)]; if (e && e.gone) { out.push(x); return false; } return true; });
    T.out = out;
    if (T.line && out.length) { const was = out.filter((x) => x.st !== 'transfer'), pa = was.reduce((a, x) => a + (x.h ? x.h.pa : 0), 0), bf = was.reduce((a, x) => a + (x.p ? x.p.bf : 0), 0); T.pa_back = Math.max(0, Math.round(T0.pa_back - 100 * pa / T.line.h.pa)); T.ip_back = Math.max(0, Math.round(T0.ip_back - 100 * bf / T.line.p.bf)); }
    return T;
  }
  const has7 = (T) => T.g7 >= 1, season = (T) => yr || (has7(T) ? 'both' : '26'), sfx = { 26: '', 27: '7', all: 'c' };
  function table(T, s) {
    const sn = season(T), both = sn === 'both', C = s === 'h' ? H_ : P_, vol = s === 'h' ? 'pa' : 'ipn';
    const of = (x, w) => (w === 'all' ? x[s + 'c'] || x[s + '7'] || x[s] : x[s + sfx[w]]), main = both ? 'all' : sn;
    const min = (s === 'h' ? 30 : 8) * (sn === '27' ? Math.min(1, (T.g7 || 1) / 25) : 1); let rows = T.players.filter((x) => { const o = of(x, main); return o && o[vol] > 0; });
    const big = rows.filter((x) => of(x, main)[vol] >= min), hidden = rows.length - big.length; if (!all && big.length) rows = big;
    const so = sort || [vol, -1], pbp = (x) => (s === 'h' ? spr(T, x) || {} : Object.assign({}, (mate(useT(T), 'arms', x) || {}).hit, mate(sct(T), 'arms', x))), by = DEF[s][so[0]];
    const got = (x, k, o, w) => { const d = DEF[s][k]; if (!d || k === 'l' || k === 'r') return val({ name: x.name, pos: x.pos, yr: x.yr, b: x.b, t: x.t, o }, k, 'o'); const q = d.s && (w === '27' || (w === '26' && sct(T) && sct(T).g27)) ? {} : pbp(x); return SC.stat(d, o, q); };
    const V = (x) => got(x, so[0], of(x, main), main), short = (x) => !!(by && (by.ok ? !by.ok(of(x, main), pbp(x)) : ((by.t && by.k !== 'ipn') || by.low) && of(x, main)[vol] < min));      // too little behind it to rank: listed last
    rows = rows.slice().sort((a, b) => { const u = V(a), v = V(b), z = short(a) - short(b); if (u == null) return v == null ? 0 : 1; if (v == null) return -1; return z || (typeof u === 'string' ? u.localeCompare(v) : u - v) * so[1] || of(b, main)[vol] - of(a, main)[vol]; });
    if (!rows.length) return '<p class="hm-note">' + (sn === '27' ? 'No 2027 games yet. Their numbers fill in here on their own once the season starts in February.' : 'Nobody on this list has 2026 NAIA ' + (s === 'h' ? 'hitting' : 'pitching') + ' stats.') + '</p>';
    const FIX = ['name', 'b', 't', 'pos', 'yr'];
    const fixed = (x, k, n) => { const sp = n > 1 ? ' rowspan="' + n + '"' : '';
      if (k === 'name') return '<td class="cname"' + sp + '>' + (can(T, x, s) ? '<button type="button" class="o27-open" data-h="' + esc(x.name) + '" aria-expanded="' + (open === x.name) + '">' + esc(x.name) + '</button>' : '<b>' + esc(x.name) + '</b>') + '<small class="o27-sub">' + [x[s === 'h' ? 'b' : 't'] ? (s === 'h' ? 'Bats ' : 'Throws ') + x[s === 'h' ? 'b' : 't'] : '', x.pos, x.yr].filter(Boolean).map(esc).join(' · ') + '</small>' + tag(x) + (edit ? '<button type="button" class="o27-rm" data-gone="' + esc(x.name) + '">Remove, he\'s gone</button>' : '') + '</td>';
      if (k === 'b' || k === 't') { if (edit) return '<td' + sp + '><span class="o27-hand" role="group" aria-label="' + (k === 'b' ? 'Bats' : 'Throws') + '">' + (k === 'b' ? ['R', 'L', 'S'] : ['R', 'L']).map((q) => '<button type="button" data-hand="' + q + '" data-k="' + k + '" data-n="' + esc(x.name) + '" aria-pressed="' + (x[k] === q) + '">' + q + '</button>').join('') + '</span></td>'; return '<td class="o27-lr ' + (x[k] || 'no') + '"' + sp + (x[k] ? ' title="' + ({ R: 'Right', L: 'Left', S: 'Switch' }[x[k]]) + '"' : ' title="Not listed on their roster page"') + '>' + (x[k] || '—') + '</td>'; }
      return '<td class="o27-info"' + sp + '>' + esc(x[k] || '—') + '</td>'; };
    const num = (x, w, o, [k, , f]) => { const on = so[0] === k ? ' class="o27-on"' : ''; if (!o) return '<td class="o27-none">—</td>'; if (k === 'ipn') return '<td' + on + '>' + o.ip + '</td>'; if (k === 'l' || k === 'r') return '<td class="o27-cut">' + cut(o[k]) + '</td>'; if (k === 'pct') return '<td' + cls(o.pct) + '>' + (o.pct == null ? '—' : ord(o.pct)) + '</td>'; const v = got(x, k, o, w); return '<td' + on + '>' + (v == null ? '—' : f ? f(v) : SC.statTxt(DEF[s][k], v)) + '</td>'; };
    const A = C.filter((c) => FIX.includes(c[0])), B = C.filter((c) => !FIX.includes(c[0])), th = ([k, l]) => '<th data-k="' + k + '"' + (DEF[s][k] ? ' title="' + esc(DEF[s][k].n) + '"' : '') + ' tabindex="0" class="' + (k === 'pos' || k === 'yr' ? 'o27-info ' : k === 'b' || k === 't' ? 'o27-lrh ' : '') + (so[0] === k ? 'sorted' + (so[1] > 0 ? ' asc' : '') : '') + '"' + '>' + l + '</th>';
    const row = (x) => { const L = both ? [['2026', x[s], '26'], ['2027', x[s + '7'], '27'], ['Both', x[s + 'c'] || (x[s + '7'] && x[s] ? null : x[s + '7'] || x[s]), 'all']] : [[null, of(x, sn), sn]];
      return L.map(([w, o, wh], i) => '<tr class="' + (both ? 'o27-y y' + i : '') + '">' + (i ? '' : A.map((c) => fixed(x, c[0], L.length)).join('')) + (both ? '<th scope="row" class="o27-w">' + w + '</th>' : '') + B.map((c) => num(x, wh, o, c)).join('') + '</tr>').join('') +
        (open === x.name && can(T, x, s) ? '<tr class="o27-x"><td colspan="' + (C.length + (both ? 1 : 0)) + '"><div class="o27-xin">' + (s === 'h' ? batter(T, x) : armOf(T, x, of(x, main))) + '</div></td></tr>' : ''); };
    return SC.rankPick(SC[s === 'h' ? 'bats' : 'arms'].filter((d) => C.some((c) => c[0] === d.k)), so[0], 'Pick one, or tap a heading.') + '<div class="hm-tw"><table class="hm-ctable o27-t' + (edit ? ' ed' : '') + (both ? ' both' : '') + '"><thead><tr>' + A.map(th).join('') + (both ? '<th>Season</th>' : '') + B.map(th).join('') + '</tr></thead><tbody>' + rows.map(row).join('') + '</tbody></table></div>' +
      (hidden && (all || big.length) ? '<button type="button" class="hm-btn sm o27-more">' + (all ? 'Show regulars only' : 'Show ' + hidden + ' more with a small sample') + '</button>' : '');
  }
  // ---- how they use him (js/oppuse.js): found by name in the usage file and the play-by-play
  const mate = (o, k, x) => { if (!o || !o[k] || x.st === 'transfer') return null; const ix = '_' + k; if (!o[ix]) { o[ix] = {}; Object.keys(o[k]).forEach((n) => { o[ix][fold(n)] = o[k][n]; }); } return o[ix][fold(x.name)] || null; };
  const useT = (T) => (USE && USE.teams[T.team]) || null, useOf = (T, x) => mate(useT(T), 'hit', x);
  const can = (T, x, s) => (s === 'h' ? !!(spr(T, x) || useOf(T, x)) : !!window.OppUse);
  const armOf = (T, x, p) => OppUse.arm({ x, p, a: mate(sct(T), 'arms', x), v: mate(useT(T), 'arms', x), bio: SHEET && ABIO && ABIO.teams[T.team] ? ABIO.teams[T.team][x.name] : null, e: edOf(T, x), coach: SHEET, lg: SCT && SCT.lg, msg: edMsg });
  function batter(T, x) {   // what pitchers see: one page on a computer, tabs on a phone, like the coaches' report
    const q = spr(T, x), u = useOf(T, x), e = edOf(T, x), h = u ? OppUse.bat(u, useT(T)) : '', main = (e.note ? '<p class="ou-lead"><b>Notes:</b> ' + esc(e.note).replace(/\n/g, '<br>') + '</p>' : '') + (q ? ScoutCard.hitter(x.name, q, SCT.lg, paOf(x)) : '');
    if (small.matches && main && h) return '<article class="ou">' + OppUse.tabs([['s', 'Scouting', main], ['u', 'Usage', h]]) + '</article>';
    return main + (h ? '<details class="ou-more-l bk-use"' + (q ? '' : ' open') + '><summary>Usage: lineup spots, positions and last games</summary>' + h + '</details>' : '');
  }
  // ---- the coaches' scouting sheet (js/oppsheet.js)
  const SHEET = canEdit && !!window.OppSheet, bat = (x) => /(^|\/)\s*(IF|INF|OF|C|1B|2B|3B|SS|LF|CF|RF|UT|UTL|UTIL|DH)\b/i.test(x.pos || '');
  let addNew = false, view = 'sheet', BIO = null, tsort = null; const bioOf = (T, x) => { const t = BIO && BIO.teams[T.team]; return (t && t[x.name]) || null; }; const small = window.matchMedia('(max-width: 760px)');
  const newBats = (T) => T.new.filter((x) => bat(x) || (x.ann && !x.pos));
  const paOf = (x) => ((x.h && x.h.pa) || 0) + ((x.h7 && x.h7.pa) || 0);
  const x_ann = (T) => T.new.some((x) => x.ann);
  function sheetRows(T) {
    const sn = season(T), of = (x) => (sn === 'both' ? x.hc || x.h7 || x.h : x['h' + sfx[sn]]), min = 30 * (sn === '27' ? Math.min(1, (T.g7 || 1) / 25) : 1), wantNew = addNew || !T.players.length || x_ann(T);
    const mk = (x, o) => { const r = mk0(x, o), q = spr(T, x); const u = useOf(T, x); if (r.bio || q || u) r.prof = () => OppSheet.profile(r, T.team, q ? ScoutCard.hitter(x.name, q, SCT.lg, paOf(x)) : '', u && window.OppUse ? OppUse.bat(u, useT(T), r.bio && r.bio.pos && r.bio.pos.pos) : '', small.matches); return r; };
    const mk0 = (x, o) => { const e = edOf(T, x), q = spr(T, x); return { x, o: o || {}, s: q || {}, e, num: e.num || x.num || '', tag: tag(x), bio: bioOf(T, x), prof: null }; };
    const have = T.players.filter((x) => of(x) && of(x).pa > 0).map((x) => mk(x, of(x))), big = have.filter((r) => r.o.pa >= min || r.e.spot), rows = all || !big.length ? have : big;
    newBats(T).forEach((x) => { if (wantNew || edOf(T, x).spot) rows.push(mk(x)); });
    const known = new Set(T.players.concat(T.new).map((x) => kn(x.name))), m = mineOf(T); Object.keys(m).forEach((q) => { if (m[q].add && !known.has(q)) rows.push(mk({ name: m[q].n, pos: m[q].pos || '', b: m[q].b, yr: '', st: 'maybe', hand: 1 })); });      // typed in by a coach
    const k = sort && sort[0], d = sort && sort[1], by = (a, b) => { const u = OppSheet.val(a, k), v = OppSheet.val(b, k); return u == null ? (v == null ? 0 : 1) : v == null ? -1 : (typeof u === 'string' ? u.localeCompare(v) : u - v) * d; };
    rows.sort(sort ? by : (a, b) => (+a.e.spot || 99) - (+b.e.spot || 99) || (b.o.pa || 0) - (a.o.pa || 0)); return { rows, hidden: have.length - big.length, some: big.length };
  }
  const when = (T) => ({ 26: '2026 season', 27: '2027 season', both: '2026 and 2027 added together' }[season(T)]);
  function sheet(T) {
    const tb = view === 'table', keep = sort; if (tb) sort = null; const { rows, hidden, some } = sheetRows(T); sort = keep; const nb = newBats(T).length, c = { edit, open, sort };
    const adder = '<form class="osr-form"><label>Add a hitter<input type="text" name="n" placeholder="Name" autocomplete="off" required></label><label>Pos<input type="text" name="p" maxlength="7" autocomplete="off"></label><button type="submit" class="hm-btn sm">Add</button></form>';
    if (!rows.length) return '<p class="hm-note">' + (season(T) === '27' ? 'No 2027 games yet. Pick 2026 to see last season.' : 'No player list for this team yet. Type in their hitters here and the sheet builds as you go.') + '</p>' + adder;
    return OppSheet.lists + '<div class="osr-bar"><div class="hm-seg o27-side" role="group" aria-label="View">' + [['sheet', 'Scouting report'], ['table', 'Stat table']].map(([k, l]) => '<button type="button" data-view27="' + k + '" aria-pressed="' + (view === k) + '">' + l + '</button>').join('') + '</div><button type="button" class="hm-btn osr-go">Print ' + (tb ? 'stat table' : 'scouting report') + '</button>' + (tb ? '' : '<label class="osr-sort">Order <select><option value="">Lineup spot</option>' + OppSheet.SORTS.map((q) => '<option value="' + q[0] + '"' + (sort && sort[0] === q[0] ? ' selected' : '') + '>' + q[1] + '</option>').join('') + '</select></label>') + (nb && T.players.length && !x_ann(T) ? '<button type="button" class="hm-btn sm osr-add" aria-pressed="' + addNew + '">' + (addNew ? 'Hide' : 'Add') + ' ' + nb + ' new hitters</button>' : '') + '<span class="o27-msg" role="status">' + esc(edMsg) + '</span></div>' + (tb ? OppSheet.table(rows, { sort: tsort, open }) : small.matches ? OppSheet.cards(rows, c) : '<div class="hm-tw">' + OppSheet.grid(rows, c) + '</div>') +
      (tb ? '' : '<p class="hm-note">' + OppSheet.KEY + ' 1st P and S/M come from the play-by-play, not Synergy.' + (T.numyr && T.numyr < 2027 ? ' Jersey numbers are from 2026 until their new roster is posted.' : '') + '</p>') + (hidden && (all || some) ? '<button type="button" class="hm-btn sm o27-more">' + (all ? 'Show regulars only' : 'Show ' + hidden + ' more with a small sample') + '</button>' : '') + adder;
  }
  // names only, on purpose: once a player is off the team his 2026 numbers do not matter to us
  function leaving(T) {
    const g = T.gone.map((x) => '<li><b>' + esc(x.name) + '</b> ' + esc([x.pos, x.why].filter(Boolean).join(', ')) + '</li>').join(''), o = T.out.map((x) => '<li><b>' + esc(x.name) + '</b> ' + esc(x.pos || '') + (canEdit ? ' <button type="button" class="o27-back" data-put="' + esc(x.name) + '">Put back</button>' : '') + '</li>').join('');
    return (o ? '<h3 class="hm-h3">Removed by a coach</h3><ul class="o27-new">' + o + '</ul>' : '') + (g ? '<details class="o27-fr"><summary>Gone from the 2026 team (' + T.gone.length + ')</summary><ul class="o27-new">' + g + '</ul></details>' : '');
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
    if (b) o.push('<b>Top bat:</b> ' + esc(b.name) + back(b) + '. He hit ' + [b.h.avg, b.h.obp, b.h.slg].map(F3).join('/') + ' in ' + b.h.pa + ' PA' + (b.h.pct == null ? '' : ', better than ' + b.h.pct + '% of NAIA hitters') + '.');
    if (a) o.push('<b>Top arm:</b> ' + esc(a.name) + back(a) + '. ' + F2(a.p.fip) + ' FIP and ' + P1(a.p.k) + ' strikeouts in ' + a.p.ip + ' innings.');
    const run = T.players.filter((x) => x.h && x.h.sb >= 10).sort((x, y) => y.h.sb - x.h.sb);
    if (run.length) o.push('<b>Runners:</b> ' + run.slice(0, 4).map((x) => esc(x.name) + ' (' + x.h.sb + ' of ' + (x.h.sb + x.h.cs) + ')').join(', ') + '.');
    const wild = p.filter((x) => x.p.bb + x.p.hbp >= 20).sort((x, y) => y.p.bb + y.p.hbp - x.p.bb - x.p.hbp);
    if (wild.length) o.push('<b>Free passes:</b> ' + wild.slice(0, 3).map((x) => esc(x.name) + ' walked or hit ' + P1(x.p.bb + x.p.hbp)).join(', ') + '.');
    const L = h.filter((x) => x.h.pa >= 100 && x.b), lf = L.filter((x) => x.b === 'L').length, sw = L.filter((x) => x.b === 'S').length;
    if (L.length >= 4) o.push('<b>Lineup sides:</b> of the ' + L.length + ' regulars we know, ' + (L.length - lf - sw) + ' bat right, ' + lf + ' left' + (sw ? ' and ' + sw + ' switch' : '') + '.');
    const g = T.gone.slice(0, 5);
    if (g.length) o.push('<b>' + (T.status === 'estimate' ? 'Should be gone:' : 'Not on the 2027 roster:') + '</b> ' + g.map((x) => esc(x.name)).join(', ') + (T.gone.length > 5 ? ' and ' + (T.gone.length - 5) + ' more' : '') + '.');
    return o.length ? '<ul class="hm-insights">' + o.map((x) => '<li>' + x + '</li>').join('') + '</ul>' : '';
  }
  function detail(T) {
    const st = T.status === 'posted' ? 'From their 2027 roster (' + esc(T.site) + ', read ' + new Date(D.read + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + '). Anyone not on it is off this page.' : T.status === 'playing' ? 'From everyone who has played for them in 2027, plus 2026 players who could still be back.' : T.status === 'estimate' ? 'Their 2027 roster is not posted yet. This lists every 2026 player who was not a senior or grad student. In past years about ' + D.stay + '% of those regulars came back, so expect some of these names to be gone. When their official roster is posted, anyone not on it comes off.' : '';
    const L = T.line, est = T.status === 'estimate' ? 'Up to ' : '';
    const tiles = L ? '<div class="hm-tiles">' + [['Plate appearances back', est + T.pa_back + '%', 'of their 2026 lineup'], ['Batters faced back', est + T.ip_back + '%', 'of their 2026 staff'], ['2026 offense', F3(L.h.avg) + ' / ' + F3(L.h.obp) + ' / ' + F3(L.h.slg), 'wOBA ' + F3(L.h.woba) + ', NAIA ' + F3(D.naia.woba)], ['2026 pitching', F2(L.p.era) + ' ERA', 'K ' + P1(L.p.k) + ', BB ' + P1(L.p.bb) + '. NAIA ERA ' + F2(D.naia.era)]].map(([a, b, c]) => '<div class="hm-tile"><span class="o27-l">' + a + '</span><b class="o27-v">' + b + '</b><span class="o27-s">' + c + '</span></div>').join('') + '</div>' : '';
    const nw = T.new.filter((x) => x.yr !== 'Fr'), fr = T.new.filter((x) => x.yr === 'Fr'), li = (x) => juco(T, x) || '<li><b>' + esc(x.name) + '</b> ' + esc([x.pos, x.yr, x.from].filter(Boolean).join(', ')) + '</li>', noOld = !L;
    const newer = T.new.length ? '<h3 class="hm-h3">' + (T.new[0].ann ? 'Announced so far' : noOld ? '2027 roster' : 'New names') + '</h3><p class="hm-sub">' + (noOld ? 'No 2026 numbers for these players.' : 'None of them has 2026 NAIA stats. ' + (jcAny(T) ? 'Where they played junior college ball, those numbers are shown with what players with that line have gone on to do in the NAIA.' : 'They are transfers, redshirts and freshmen.')) + '</p>' + (nw.length ? '<ul class="o27-new">' + nw.map(li).join('') + '</ul>' : '') + (fr.length ? '<details class="o27-fr"><summary>' + fr.length + ' freshmen</summary><ul class="o27-new">' + fr.map(li).join('') + '</ul></details>' : '') : '';
    return '<div class="o27-head"><h3>' + esc(T.team) + '</h3><p>' + esc(T.dates) + ', ' + (T.where === 'home' ? 'home' : 'away') + '</p></div>' + (st ? '<p class="hm-sub">' + st + '</p>' : '') + (T.note ? '<p class="hm-sub">' + esc(T.note) + '</p>' : '') + tiles + park(T) + notes(T) +
      (T.players.length || SHEET ? '<div class="hm-seg o27-side" role="group" aria-label="Hitters or pitchers"><button type="button" data-s="h" aria-pressed="' + (side === 'h') + '">Their hitters</button><button type="button" data-s="p" aria-pressed="' + (side === 'p') + '">Their pitchers</button>' + (sct(T) && Object.keys(sct(T).arms).length ? '<button type="button" data-s="u" aria-pressed="' + (side === 'u') + '">How they use pitchers</button>' : '') + '</div>' + (side !== 'u' ? '<div class="o27-bar"><div class="hm-seg o27-side o27-yr" role="group" aria-label="Season">' + [['26', '2026'], ['27', '2027'], ['both', SHEET && side === 'h' ? 'Added together' : 'Side by side']].map(([k, l]) => '<button type="button" data-yr="' + k + '" aria-pressed="' + (season(T) === k) + '">' + l + '</button>').join('') + '</div>' + (canEdit ? '<button type="button" class="hm-btn sm o27-ed" aria-pressed="' + edit + '">' + (edit ? 'Done editing' : 'Edit roster') + '</button>' : '') + '</div>' + (edit ? '<p class="hm-note">Take off anyone you know is gone, or fix a side' + (SHEET && side === 'h' ? ' or number' : '') + '. <span class="o27-msg" role="status">' + esc(edMsg) + '</span></p>' : '') : '') + (side === 'u' && sct(T) && Object.keys(sct(T).arms).length ? '<p class="hm-sub">From the play-by-play of ' + sct(T).games + ' games' + (sct(T).g27 ? ', ' + sct(T).g27 + ' of them this season.' : ' in 2026.') + '</p>' + usage(T) : SHEET && side === 'h' ? '<p class="hm-sub">' + (view === 'table' ? 'Tap a stat to sort the team by it. Tap a hitter for his bio, career and how he did against us.' : 'Tap a hitter for his bio, career and how he did against us. Bat path, type, notes and lineup spots save for every coach and print the way you see them.') + '</p>' + sheet(T) : '<p class="hm-sub">' + (side === 'h' && sct(T) ? 'Tap a hitter for his spray chart, lineup spots and positions. ' : side === 'p' ? 'Tap a pitcher for how they use him, his outings' + (SHEET ? ', background and your notes. Notes save for every coach and show in the Cleary app. ' : ' and notes. ') : '') + (season(T) === '27' ? (has7(T) ? '2027 numbers through ' + T.g7 + ' games.' : '') : season(T) === 'both' ? '2026, 2027 and the two added together' + (has7(T) ? '.' : '. The 2027 line fills in once games are played.') : '2026 season numbers.') + ' The percentile ranks him in the whole NAIA (100th is best' + (side === 'h' ? ', 60+ PA' : ', by FIP, 20+ innings') + '). Splits need 15 at-bats.</p>' + table(T, side === 'u' ? 'p' : side)) : '') + newer + leaving(T);
  }
  function wx() {
    if (!PRK || !PRK.bands) return ''; const t = PRK.wx_runs, h = PRK.wx_hr;
    return '<h3 class="hm-h3">Ballparks and weather</h3><p class="hm-sub">Runs and home runs a game by temperature, both teams together, from ' + PRK.wx_games.toLocaleString() + ' home games at these 14 schools (' + PRK.seasons.replace('-', ' to ') + ').' + (Math.abs(t.temp10) > 2 * t.temp_se ? ' In the same park, 10 degrees warmer has meant ' + Math.abs(t.temp10).toFixed(1) + (t.temp10 > 0 ? ' more' : ' fewer') + ' runs and ' + Math.abs(h.temp10).toFixed(1) + (h.temp10 > 0 ? ' more' : ' fewer') + ' home runs a game.' : ' In the same park, temperature alone has not changed scoring by a clear amount.') + (Math.abs(t.wind10) > 2 * t.wind_se ? ' 10 mph more wind has meant ' + Math.abs(t.wind10).toFixed(1) + (t.wind10 > 0 ? ' more' : ' fewer') + ' runs; the weather record does not say if it blew in or out.' : '') + ' Over the five seasons, no park here changed total runs by an amount we can separate from luck, so only home runs are listed by park.</p><div class="hm-tw"><table class="hm-ctable"><thead><tr><th>Game temperature</th><th>Games</th><th>Runs a game</th><th>Home runs a game</th></tr></thead><tbody>' + PRK.bands.map((b) => '<tr><td class="cname">' + b.label + '</td><td>' + b.n + '</td><td>' + b.runs.toFixed(1) + '</td><td>' + b.hr.toFixed(2) + '</td></tr>').join('') + '</tbody></table></div>';
  }
  function overview() {
    return '<div class="hm-tw"><table class="hm-ctable o27-all"><thead><tr><th>Opponent</th><th>When</th><th>Where</th><th>2027 roster</th><th>PA back</th><th>Batters faced back</th><th>2026 wOBA</th><th>2026 ERA</th><th>Park, homers</th></tr></thead><tbody>' + D.teams.map(live).map((T, i) => '<tr><td class="cname"><a href="#" data-i="' + i + '">' + esc(T.team) + '</a></td><td>' + esc(T.dates) + '</td><td>' + (T.where === 'home' ? 'Home' : 'Away') + '</td><td>' + ({ posted: 'Posted', estimate: 'Estimated', playing: 'From 2027 games', none: 'No data' }[T.status]) + '</td><td>' + (T.pa_back == null ? '—' : (T.status === 'estimate' ? 'up to ' : '') + T.pa_back + '%') + '</td><td>' + (T.ip_back == null ? '—' : (T.status === 'estimate' ? 'up to ' : '') + T.ip_back + '%') + '</td><td>' + (T.line ? F3(T.line.h.woba) : '—') + '</td><td>' + (T.line ? F2(T.line.p.era) : '—') + '</td>' + ['hr'].map((k) => { const p = PRK && PRK.parks[T.team]; return '<td>' + (p && p[k] ? (p[k] >= 1 ? '+' : '−') + Math.abs(Math.round(100 * (p[k] - 1))) + '%' : '—') + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>' + wx();
  }
  function draw() {
    const T = D.teams.find((x) => x.team === team);
    host.innerHTML = '<label class="o27-pick"><span>Opponent</span><select><option value="">All opponents</option>' + D.teams.map((x) => '<option' + (x === T ? ' selected' : '') + ' value="' + esc(x.team) + '">' + esc(x.dates + ': ' + x.team) + '</option>').join('') + '</select></label><p class="o27-wait" role="status">' + waitTxt() + '</p>' + (T ? detail(live(T)) : overview());
  }
  function pick(t) { team = t; sort = null; all = false; open = null; edit = false; addNew = false; edMsg = ''; try { sessionStorage.setItem(KEY, t || ''); } catch (e) { /* storage blocked */ } draw(); }
  host.addEventListener('change', (e) => {
    if (e.target.matches('.osr-rank select')) { rank(e.target.value); return; }
    if (e.target.matches('.osr-sort select')) { const k = e.target.value; sort = k ? [k, k === 'name' ? 1 : -1] : null; draw(); return; }
    if (e.target.matches('select')) { pick(e.target.value); return; }
    const T = D && D.teams.find((x) => x.team === team), i = e.target; if (!T) return;
    if (i.dataset.print) { change(T, i.dataset.print, { skip: i.checked ? null : 1 }, true); const b = i.closest('tbody, .osr-card'); if (b) b.classList.toggle('osr-skip', !i.checked); return; }
    if (i.dataset.f) { const f = i.dataset.f, v = f === 'spot' ? i.value.replace(/\D/g, '') : i.value.trim(); change(T, i.dataset.n, { [f]: v || null }, f !== 'spot'); }
  });
  host.addEventListener('submit', (e) => { e.preventDefault(); const T = D && D.teams.find((x) => x.team === team), f = e.target, n = f.n.value.trim(); if (!T || !kn(n)) return; change(T, n, { add: 1, pos: f.p.value.trim().toUpperCase() || null, gone: null }); const i = host.querySelector('.osr-form input'); if (i) i.focus(); });
  small.addEventListener('change', () => { if (D) draw(); });
  // picked from the Rank by list: best first, and the table slides over so its column sits next to the names
  function rank(k) {
    if (!k) return; const tb = !!host.querySelector('.osr-bb'), s = tb ? 'h' : side === 'u' ? 'p' : side, so = [k, low(s, k) ? 1 : -1]; if (tb) tsort = so; else sort = so; draw();
    const h = host.querySelector(tb ? '.osr-bb th[data-tk="' + k + '"]' : '.o27-t th[data-k="' + k + '"]'), w = h && h.closest('.osr-tw, .hm-tw'), n = h && h.parentNode.querySelector(tb ? '.nm' : 'th'); if (w) w.scrollLeft += h.getBoundingClientRect().left - Math.max(w.getBoundingClientRect().left, 0) - (getComputedStyle(n).position === 'sticky' ? n.offsetWidth : 0) - 6;
    const l = host.querySelector('.osr-rank select'); if (l) l.focus({ preventScroll: true });
  }
  function sorter(e) { const th = e.target.closest('.o27-t th'); if (!th) return; const k = th.dataset.k; sort = sort && sort[0] === k ? [k, -sort[1]] : [k, k === 'name' || k === 'pos' || low(side === 'u' ? 'p' : side, k) ? 1 : -1]; draw(); }
  const wide = () => host.querySelector('.osr-bb') && host.querySelector('.osr-bb').parentElement;
  function tableSort(e) { const h = e.target.closest('.osr-bb th[data-tk]'); if (!h) return false; const k = h.dataset.tk, cur = tsort || ['pa', -1], up = ['name', 'pos', 'num', 'yr'].includes(k) || low('h', k); tsort = cur[0] === k ? [k, -cur[1]] : [k, up ? 1 : -1]; const x = wide().scrollLeft; draw(); wide().scrollLeft = x; const t = host.querySelector('.osr-bb th[data-tk="' + k + '"]'); if (t) t.focus({ preventScroll: true }); return true; }
  host.addEventListener('click', (e) => {
    const vb = e.target.closest('[data-view27]'); if (vb) { view = vb.dataset.view27; open = null; draw(); return; }
    if (tableSort(e)) return;
    if (e.target.closest('.osr-add')) { addNew = !addNew; draw(); return; }
    if (e.target.closest('.osr-go')) { const T = live(D.teams.find((x) => x.team === team)), rows = sheetRows(T).rows.filter((r) => view === 'table' || !r.e.skip); if (!rows.length) return; OppSheet.print(rows, T.team + ' hitters', T.dates + ', ' + (T.where === 'home' ? 'home' : 'away') + '. Stats: ' + when(T), view === 'table' ? tsort || ['pa', -1] : null); return; }
    const a = e.target.closest('a[data-i]'); if (a) { e.preventDefault(); pick(D.teams[+a.dataset.i].team); host.closest('.hm-view').scrollIntoView(); return; }
    const h = e.target.closest('[data-h]'); if (h) { const k = h.dataset.h; open = open === k ? null : k; draw(); const b = [...host.querySelectorAll('[data-h]')].find((q) => q.dataset.h === k); if (b) b.focus({ preventScroll: true }); return; }
    const y = e.target.closest('[data-yr]'); if (y) { yr = y.dataset.yr; sort = null; all = false; draw(); return; }
    const s = e.target.closest('[data-s]'); if (s) { side = s.dataset.s; open = null; sort = null; all = false; draw(); return; }
    const T = D && D.teams.find((x) => x.team === team);
    if (e.target.closest('.o27-ed')) { edit = !edit; edMsg = ''; draw(); return; }
    const g = e.target.closest('[data-gone]'); if (g) { const e0 = mineOf(T)[kn(g.dataset.gone)]; change(T, g.dataset.gone, e0 && e0.add ? { add: null, spot: null } : { gone: 1 }); return; }
    const bk = e.target.closest('[data-put]'); if (bk) { change(T, bk.dataset.put, { gone: null }); return; }
    const hd = e.target.closest('[data-hand]'); if (hd) { change(T, hd.dataset.n, { [hd.dataset.k]: hd.dataset.hand }); return; }
    if (e.target.closest('.o27-more')) { all = !all; draw(); return; } sorter(e);
  });
  window.labOpp27 = (t) => { side = side || 'h'; const go = () => (D ? pick(t) : setTimeout(go, 150)); go(); };      // search opens a team here
  host.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('th') && !tableSort(e)) sorter(e); });
  fetch('data/opp_2027.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { D = d; draw(); loadEdits().then(draw); return fetch('data/scout_2027.json').then((r) => (r.ok ? r.json() : null)).then((q) => { SCT = q; draw(); }).catch(() => {}); }).then(() => Promise.all(['juco_2027', 'parks_2027'].concat(SHEET ? ['opp_use_2027', 'opp_bio_2027', 'opp_armbio_2027'] : ['opp_use_2027']).map((n) => fetch('data/' + n + '.json').then((r) => (r.ok ? r.json() : null)).catch(() => null)))).then((q) => { [JUC, PRK, USE, BIO, ABIO] = q || []; if (D && (JUC || PRK || USE || BIO)) draw(); }).catch(() => { host.innerHTML = '<p class="hm-sub">The opponent list could not load. Check your connection and try again.</p>'; });
})();
