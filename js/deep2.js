// ---------- Deep dive for every pitcher (data/deep.json, built by tools/build_deep.py from the Synergy export)
// Follows the same picked pitcher as the Pitchers page. Rule (Keegan, Dec 26, 2026): only what the main report does not show, and the same layout for every pitcher.
(function () {
  const view = document.getElementById('v-deep');
  if (!view) return;
  const $ = (s, r) => (r || view).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const F = (v, f) => (v === null || v === undefined || v === '' || (typeof v === 'number' && isNaN(v))) ? '—' : window.hmFmt(v, f);
  let NAIA = {};   // filled from data/basis.json before anything is drawn
  let D = null;

  // a table: cols = [[key, label, fmt, volumeKey?]]
  function table(rows, cols, opts) {
    const o = opts || {};
    const th = cols.map((c) => '<th' + (c[2] ? ' class="n"' : '') + '>' + esc(c[1]) + '</th>').join('');
    const tr = rows.map((r) => '<tr' + (r._on ? ' class="on"' : '') + '>' + cols.map((c) => {
      const v = typeof c[0] === 'function' ? c[0](r) : r[c[0]];
      const thin = c[3] && r[c[3]] !== undefined && r[c[3]] < 30;
      return '<td' + (c[2] ? ' class="n' + (thin ? ' thin' : '') + '"' : '') + (thin ? ' title="Small sample: fewer than 30"' : '') + '>' + (c[2] ? F(v, c[2]) : esc(v)) + '</td>';
    }).join('') + '</tr>').join('');
    return '<div class="hm-tw dp-tw' + (o.cls ? ' ' + o.cls : '') + '"><table><thead><tr>' + th + '</tr></thead><tbody>' + tr + '</tbody></table></div>';
  }
  const li = (it) => '<li><a href="#' + it.go + '"><b>' + esc(it.t) + '</b><span>' + it.s + '</span></a></li>';
  const vol = (n, u) => '<small class="dd-n' + (n < 30 ? ' thin' : '') + '">' + n + ' ' + u + '</small>';

  // ---- strengths and costs: compare with the NAIA average or the rest of the staff
  function findings(d, st) {
    const S = d.season, T = st.season, good = [], bad = [];
    const add = (arr, score, t, s, go) => arr.push({ score, t, s, go });
    const pa = S.pa || 0;
    const kd = S.k_pct - NAIA.k_pct;
    if (pa >= 20) {
      if (kd >= 3) add(good, kd / 4, 'Misses bats', F(S.k_pct, 'pct') + ' of batters struck out (NAIA ' + F(NAIA.k_pct, 'pct') + ') ' + vol(pa, 'batters'), 's-bench');
      if (kd <= -4) add(bad, -kd / 4, 'Not many strikeouts', F(S.k_pct, 'pct') + ' strikeout rate (NAIA ' + F(NAIA.k_pct, 'pct') + ') ' + vol(pa, 'batters'), 's-bench');
      const bd = S.bb_pct - NAIA.bb_pct;
      if (bd <= -3) add(good, -bd / 3, 'Limits walks', F(S.bb_pct, 'pct') + ' walk rate (NAIA ' + F(NAIA.bb_pct, 'pct') + ') ' + vol(pa, 'batters'), 'd-situations');
      if (bd >= 2) add(bad, bd / 3, 'Too many walks', F(S.bb_pct, 'pct') + ' walk rate (NAIA ' + F(NAIA.bb_pct, 'pct') + ') ' + vol(pa, 'batters'), 'd-situations');
      const hd = S.hbp_pct - NAIA.hbp_pct;
      if (hd >= 1.5) add(bad, hd / 2, 'Hits too many batters', S.hbp + ' hit by pitch, ' + F(S.hbp_pct, 'pct') + ' (NAIA ' + F(NAIA.hbp_pct, 'pct') + ') ' + vol(pa, 'batters'), 'd-situations');
      if (S.hr === 0 && pa >= 50) add(good, 1.5, 'Keeps it in the park', 'No home runs in ' + pa + ' batters', 's-bench');
      else if (S.hr / pa * 100 >= 3.5) add(bad, 1.5, 'Home runs', S.hr + ' allowed in ' + pa + ' batters', 's-bench');
    }
    if (S.bip >= 20) {
      const g = S.gb_pct - T.gb_pct;
      if (g >= 6) add(good, g / 6, 'Keeps the ball on the ground', F(S.gb_pct, 'pct') + ' ground balls (staff ' + F(T.gb_pct, 'pct') + ') ' + vol(S.bip, 'balls in play'), 's-bench');
      if (g <= -8) add(bad, -g / 8, 'Balls in the air', F(S.gb_pct, 'pct') + ' ground balls (staff ' + F(T.gb_pct, 'pct') + ') ' + vol(S.bip, 'balls in play'), 's-bench');
    }
    if (S.swing >= 40) {
      const w = S.whiff_pct - T.whiff_pct;
      if (w >= 4) add(good, w / 4, 'Swing-and-miss stuff', F(S.whiff_pct, 'pct') + ' of swings miss (staff ' + F(T.whiff_pct, 'pct') + ') ' + vol(S.swing, 'swings'), 's-arsenal');
      if (w <= -5) add(bad, -w / 5, 'Hitters make contact', F(S.whiff_pct, 'pct') + ' of swings miss (staff ' + F(T.whiff_pct, 'pct') + ') ' + vol(S.swing, 'swings'), 's-arsenal');
    }
    if (S.oz >= 40) {
      const c = S.chase_pct - T.chase_pct;
      if (c >= 4) add(good, c / 4, 'Gets chases', F(S.chase_pct, 'pct') + ' of pitches off the plate swung at (staff ' + F(T.chase_pct, 'pct') + ') ' + vol(S.oz, 'pitches'), 's-location');
      if (c <= -5) add(bad, -c / 5, 'Hitters lay off', F(S.chase_pct, 'pct') + ' chase rate (staff ' + F(T.chase_pct, 'pct') + ') ' + vol(S.oz, 'pitches'), 's-location');
    }
    const L = (i) => d.leverage[i];
    if (L(0).den >= 15) {
      const f = L(0).value - L(0).benchmark;
      if (f >= 4) add(good, f / 4, 'Gets strike one', F(L(0).value, 'pct') + ' first-pitch strikes (target ' + L(0).benchmark + '%) ' + vol(L(0).den, 'batters'), 's-counts');
      if (f <= -5) add(bad, -f / 4, 'Falls behind 1-0', F(L(0).value, 'pct') + ' first-pitch strikes (target ' + L(0).benchmark + '%) ' + vol(L(0).den, 'batters'), 's-counts');
    }
    if (L(8).den >= 15) {
      const f = L(8).value - L(8).benchmark;
      if (f >= 5) add(good, f / 5, 'Finishes hitters', F(L(8).value, 'pct') + ' of 2-strike batters became outs (target ' + L(8).benchmark + '%) ' + vol(L(8).den, 'batters'), 'd-counts');
      if (f <= -7) add(bad, -f / 5, "Can't finish at 2 strikes", F(L(8).value, 'pct') + ' of 2-strike batters became outs (target ' + L(8).benchmark + '%) ' + vol(L(8).den, 'batters'), 'd-counts');
    }
    if (S.pitches >= 60) {
      const s = S.strike_pct - 63;
      if (s >= 3) add(good, s / 3, 'Pounds the zone', F(S.strike_pct, 'pct') + ' strikes (target 63%) ' + vol(S.pitches, 'pitches'), 's-counts');
      if (s <= -4) add(bad, -s / 3, 'Strike throwing', F(S.strike_pct, 'pct') + ' strikes (target 63%) ' + vol(S.pitches, 'pitches'), 's-counts');
    }
    // best and worst pitch
    const ars = d.arsenal.filter((a) => a.swing >= 30 && a.pitch !== 'Fastball');
    const best = ars.slice().sort((a, b) => b.whiff_pct - a.whiff_pct)[0];
    if (best && best.whiff_pct >= 33) add(good, (best.whiff_pct - T.whiff_pct) / 6, best.pitch + ' gets misses', F(best.whiff_pct, 'pct') + ' of swings miss ' + vol(best.swing, 'swings'), 's-arsenal');
    d.arsenal.filter((a) => a.n >= 40 && a.strike_pct < 54).forEach((a) => add(bad, (58 - a.strike_pct) / 3, a.pitch + ' strikes', 'Only ' + F(a.strike_pct, 'pct') + ' strikes ' + vol(a.n, 'pitches'), 's-arsenal'));
    // platoon gap
    const [l, r] = d.platoon;
    if (l.ab >= 15 && r.ab >= 15 && l.avg != null && r.avg != null) {
      const gap = l.avg - r.avg;
      if (Math.abs(gap) >= 0.07) {
        const [hi, lo, hs, ls] = gap > 0 ? [l, r, 'Lefties', 'righties'] : [r, l, 'Righties', 'lefties'];
        add(bad, Math.abs(gap) * 20, hs + ' hit him', hs + ' ' + F(hi.avg, 'avg') + ', ' + ls + ' ' + F(lo.avg, 'avg') + ' ' + vol(hi.ab, 'at-bats'), 's-platoon');
        if (lo.avg <= 0.22) add(good, 1.2, 'Shuts down ' + ls, ls[0].toUpperCase() + ls.slice(1) + ' hit ' + F(lo.avg, 'avg') + ' ' + vol(lo.ab, 'at-bats'), 's-platoon');
      }
    }
    // fade
    const e = d.situations[6], m = d.situations[7];
    if (e.pa >= 25 && m.pa >= 20 && e.k_pct - m.k_pct >= 8) add(bad, (e.k_pct - m.k_pct) / 8, 'Fades later in games', 'Strikeouts ' + F(e.k_pct, 'pct') + ' in innings 1-3, ' + F(m.k_pct, 'pct') + ' in 4-6 ' + vol(m.pa, 'batters'), 's-situations');
    // predictable when behind
    if (L(10).den >= 15 && L(10).value >= 88) add(bad, 0.8, 'Predictable when behind', F(L(10).value, 'pct') + " fastballs in 2-0, 2-1, 3-0 and 3-1 " + vol(L(10).den, 'pitches'), 'a-pred');
    if (!good.length && pa >= 15) {
      // nothing clearly above average: name the part of his game closest to it
      const opts = [['Strikeouts', S.k_pct - NAIA.k_pct, F(S.k_pct, 'pct') + ' strikeout rate (NAIA ' + F(NAIA.k_pct, 'pct') + ')', 's-bench'],
        ['Walks', NAIA.bb_pct - S.bb_pct, F(S.bb_pct, 'pct') + ' walk rate (NAIA ' + F(NAIA.bb_pct, 'pct') + ')', 'd-situations'],
        ['Ground balls', S.gb_pct - T.gb_pct, F(S.gb_pct, 'pct') + ' ground balls (staff ' + F(T.gb_pct, 'pct') + ')', 's-bench'],
        ['Swing and miss', S.whiff_pct - T.whiff_pct, F(S.whiff_pct, 'pct') + ' whiffs (staff ' + F(T.whiff_pct, 'pct') + ')', 's-arsenal'],
        ['Chases', S.chase_pct - T.chase_pct, F(S.chase_pct, 'pct') + ' chase rate (staff ' + F(T.chase_pct, 'pct') + ')', 's-location']].filter((o) => o[1] != null && !isNaN(o[1]));
      const b = opts.sort((x, y) => y[1] - x[1])[0];
      if (b) add(good, 0, 'Best part of his game: ' + b[0].toLowerCase(), b[2] + ' ' + vol(pa, 'batters'), b[3]);
    }
    const by = (a) => a.sort((x, y) => y.score - x.score).slice(0, 4);
    return { good: by(good), bad: by(bad) };
  }

  function render() {
    const bz = dash.data('basis');
    if (!D || view.hidden || bz.status !== 'ok') return;
    NAIA = Object.assign({ k_minus_bb: bz.data[0].kbb_pct }, bz.data[0]);
    const who = window.hmPitcher(), d = D[who], st = D._staff;
    $('.dp-body').hidden = !d; $('.dp-none').hidden = !!d; if (!d) return;
    const bio = d.bio || {}, S = d.season;
    $('.dp-name').textContent = (bio.num ? '#' + bio.num + ' ' : '') + (bio.name || who);
    $('.dp-meta').textContent = 'Deep dive · ' + [bio.throws, bio.year, bio.group === 'Returning' ? 'returning' : 'left after 2026'].filter(Boolean).join(' · ');
    const av = $('.dp-av'), h = window.labHead && window.labHead(bio.name || who);
    av.innerHTML = h ? '<img src="' + h + '" alt="">' : esc((bio.name || who).split(' ').map((w) => w[0]).join('').slice(0, 2));
    // picker: same list as the Pitchers page
    const sel = $('.dp-pick'), sp = dash.data('staff_pitchers');
    if (sp.status === 'ok') {
      const all = window.labAll(), rows = sp.data.filter((r) => all || r.group === 'Returning' || r.pitcher === who);
      sel.innerHTML = rows.map((r) => '<option value="' + esc(r.pitcher) + '">' + esc(r.label) + '</option>').join('');
      sel.value = who;
    }

    // summary
    const fx = findings(d, st);
    const thin = $('.dp-thin');
    thin.hidden = S.pa >= 60;
    thin.className = 'dp-thin hm-note';
    thin.textContent = S.pa < 60 ? 'Small sample: ' + S.pa + ' batters. Read these as early signs, not settled numbers.' : '';
    $('.dp-good').innerHTML = fx.good.length ? fx.good.map(li).join('') : '<li class="none">Nothing clearly above average yet.</li>';
    $('.dp-bad').innerHTML = fx.bad.length ? fx.bad.map(li).join('') : '<li class="none">Nothing clearly below average.</li>';
    const run = (v) => (v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1)), pc = (v) => F(v, 'pct'), av3 = (v) => F(v, 'avg'), low = (x) => x.toLowerCase();
    const take = (sel, t) => { const el = $(sel); el.textContent = t || ''; el.hidden = !t; };      // one plain line on top of each part, only when the sample can carry it
    const A = d.arsenal, MP = d.money_pitch, PR = d.pitch_results.filter((r) => r.pa), stP = (n) => (st.pitch_results || []).find((r) => r.pitch === n) || {};

    // ---- pitches
    const big = PR.filter((r) => r.pa >= 25).sort((x, y) => x.woba - y.woba);
    take('.dp-t-end', big.length > 1 ? 'Best way to end an at-bat: his ' + low(big[0].pitch) + ' (' + av3(big[0].woba) + ' wOBA). Toughest: his ' + low(big[big.length - 1].pitch) + ' (' + av3(big[big.length - 1].woba) + ').' : '');
    $('.dp-end').innerHTML = table(PR.map((r) => Object.assign({ _s: stP(r.pitch).woba }, r)), [['pitch', 'Pitch'], ['pa', 'Batters', 'int'], ['woba', 'wOBA', 'avg', 'pa'], ['_s', 'Staff wOBA', 'avg'], ['free_pass_pct', 'Walked or hit', 'pct', 'pa']]);
    const MISS = (r) => [['chase', (r.chase_pct || 0) >= 25], ['zone', (r.zone_pct || 0) >= 40], ['swinging strike', (r.swstr_pct || 0) >= 11]].filter((x) => !x[1]).map((x) => x[0]).join(', ') || 'Nothing';
    const mb = MP.filter((r) => r.n >= 40).sort((x, y) => y.passes - x.passes || y.swstr_pct - x.swstr_pct)[0];
    take('.dp-t-money', mb ? (mb.passes === 3 ? 'His ' + low(mb.pitch) + ' passes all three.' : 'No pitch passes all three.' + (mb.passes === 2 ? ' His ' + low(mb.pitch) + ' is closest, with 2.' : '')) : '');
    $('.dp-money').innerHTML = MP.length ? table(MP, [['pitch', 'Pitch'], ['swstr_pct', 'Swinging strikes', 'pct', 'n'], [(r) => r.grade + (r.passes === 3 ? '' : ', short on ' + MISS(r)), 'Passes']]) : '<p class="hm-sub">Not enough pitches to grade.</p>';
    const HP = A.map((x) => x.pitch).filter((q) => d.heights.filter((r) => r.pitch === q).reduce((o, r) => o + r.pitches, 0) >= 15), drawH = (q) => {
      const R = d.heights.filter((r) => r.pitch === q).map((r) => Object.assign({ _s: ((st.heights || []).find((x) => x.pitch === q && x.label === r.label) || {}).whiff_pct }, r));
      $('.dp-high').innerHTML = seg('Pitch', HP.map((x) => [x, x]), q) + table(R, [['label', 'How high'], ['pitches', 'Pitches', 'int'], ['swing_pct', 'Swing %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct', 'swing'], ['_s', 'Staff whiff %', 'pct'], ['k', 'K', 'int'], ['h', 'H', 'int'], ['avg', 'AVG', 'avg', 'ab']]);
      const g = R.filter((r) => r.swing >= 20).sort((x, y) => y.whiff_pct - x.whiff_pct), lo = g[g.length - 1];
      take('.dp-t-high', g.length > 1 && g[0].whiff_pct - lo.whiff_pct >= 8 ? q + ': most misses ' + WHERE[g[0].label] + ' (' + pc(g[0].whiff_pct) + '), fewest ' + WHERE[lo.label] + ' (' + pc(lo.whiff_pct) + ').' : '');
    };
    const WHERE = { 'Above the zone': 'above the zone', 'Top third': 'in the top third', 'Middle third': 'in the middle third', 'Bottom third': 'in the bottom third', 'Below the zone': 'below the zone' };
    const seg = (lab, L, cur) => '<div class="pm-seg" role="group" aria-label="' + lab + '">' + L.map(([v, t]) => '<button type="button" data-v="' + esc(v) + '" aria-pressed="' + (v === cur) + '">' + esc(t) + '</button>').join('') + '</div>';
    if (HP.length) drawH(HP[0]); else { $('.dp-high').innerHTML = '<p class="hm-sub">Not enough pitches with a location.</p>'; take('.dp-t-high', ''); }
    $('.dp-high').onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { drawH(b.dataset.v); $('.dp-high [aria-pressed="true"]').focus({ preventScroll: true }); } };
    const SD = d.pitch_side.filter((r) => r.L_n + r.R_n >= 8), gp = SD.filter((r) => r.L_n >= 30 && r.R_n >= 30).map((r) => [r, r.L_strike - r.R_strike]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))[0];
    take('.dp-t-side', gp && Math.abs(gp[1]) >= 6 ? 'His ' + low(gp[0].pitch) + ' is a strike more often to ' + (gp[1] > 0 ? 'lefties' : 'righties') + ': ' + pc(gp[1] > 0 ? gp[0].L_strike : gp[0].R_strike) + ' against ' + pc(gp[1] > 0 ? gp[0].R_strike : gp[0].L_strike) + ' to ' + (gp[1] > 0 ? 'righties' : 'lefties') + '.' : '');
    $('.dp-side').innerHTML = table(SD, [['pitch', 'Pitch'], ['L_strike', 'Strikes, L', 'pct', 'L_n'], ['R_strike', 'Strikes, R', 'pct', 'R_n'], ['L_avg', 'AVG, L', 'avg', 'L_ab'], ['R_avg', 'AVG, R', 'avg', 'R_ab']]);
    const V = d.velo_bands, vg = V.length === 2 && V[0].whiff_pct != null && V[1].whiff_pct != null ? V[0].whiff_pct - V[1].whiff_pct : null;
    take('.dp-t-velo', vg == null || Math.min(V[0].pitches, V[1].pitches) < 80 ? '' : Math.abs(vg) < 7 ? 'Throwing harder did not change his misses much.' : 'His ' + (vg > 0 ? 'harder' : 'slower') + ' fastballs got more misses: ' + pc(Math.max(V[0].whiff_pct, V[1].whiff_pct)) + ' against ' + pc(Math.min(V[0].whiff_pct, V[1].whiff_pct)) + '.');
    $('.dp-speed').innerHTML = V.length ? table(V, [['label', 'Fastballs'], ['pitches', 'Pitches', 'int'], ['strike_pct', 'Strike %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct'], ['pa', 'Batters', 'int'], ['k', 'K', 'int'], ['avg', 'AVG', 'avg']]) : '<p class="hm-sub">Fewer than 30 fastballs with a speed.</p>';
    const G = d.gamelog.filter((g) => g.pitches >= 8), hasC = G.some((g) => g.ch_pct);
    $('.dp-mix').innerHTML = table(G.slice().reverse(), [[(g) => (+g.date.slice(5, 7)) + '/' + (+g.date.slice(8)) + ' ' + g.opp, 'Game'], ['fb_pct', 'Fastball', 'pct', 'pitches'], ['brk_pct', 'Breaking', 'pct', 'pitches']].concat(hasC ? [['ch_pct', 'Change / cut', 'pct', 'pitches']] : []));

    // ---- counts
    const GO = [[1, 'One of the first two pitches is a strike'], [2, '0-1 becomes 0-2'], [8, 'Two strikes becomes an out'], [11, 'Walks that came on a full count']];
    const off = GO.slice(0, 3).map(([i, t]) => [t, d.leverage[i]]).filter((x) => x[1].den >= 15).sort((x, y) => (x[1].value - x[1].benchmark) - (y[1].value - y[1].benchmark));
    take('.dp-t-goal', off.length && S.pa >= 60 ? (off[0][1].value >= off[0][1].benchmark ? 'He met every goal.' : 'Furthest from the goal: ' + low(off[0][0]) + ', ' + pc(off[0][1].value) + ' against a goal of ' + off[0][1].benchmark + '%.') : '');
    $('.dp-goals').innerHTML = '<div class="hm-tw dp-tw"><table><thead><tr><th>Count</th><th class="n">Him</th><th class="n">Goal</th><th class="n">Staff</th></tr></thead><tbody>' + GO.map(([i, t]) => { const x = d.leverage[i], ok = x.benchmark != null && x.den >= 15 ? (x.value >= x.benchmark ? ' up' : ' dn') : ''; return '<tr><td>' + esc(t) + ' ' + vol(x.den, i === 11 ? 'walks' : 'times') + '</td><td class="n dp-tr' + ok + '"><b>' + pc(x.value) + '</b></td><td class="n">' + (x.benchmark != null ? x.benchmark + '%' : '—') + '</td><td class="n">' + pc(st.leverage[i].value) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    const CR = d.count_runs, cr = CR.filter((r) => S.pa >= 60 && r.pitches >= 15).sort((x, y) => y.runs - x.runs), mx = Math.max(...CR.map((r) => Math.abs(r.runs)), 0.1);
    take('.dp-t-runs', cr.length > 1 && cr[cr.length - 1].runs < 0 ? 'Costliest count: ' + cr[cr.length - 1].count + ' (' + run(cr[cr.length - 1].runs) + ' runs).' + (cr[0].runs > 0 ? ' Best: ' + cr[0].count + ' (' + run(cr[0].runs) + ').' : '') : cr.length > 1 ? 'Best count: ' + cr[0].count + ' (' + run(cr[0].runs) + ' runs).' : '');
    $('.dp-runs').innerHTML = '<div class="hm-card dv">' + CR.map((r) => { const s2 = ((st.count_runs || []).find((x) => x.count === r.count) || {}).per100; return '<div class="dv-r"><b>' + r.count + '</b><span class="dv-b"><i class="' + (r.runs < 0 ? 'neg' : 'pos') + '" style="width:' + (50 * Math.abs(r.runs) / mx).toFixed(1) + '%"></i></span><em class="' + (r.pitches < 30 ? 'thin' : '') + '">' + run(r.runs) + '</em><small>' + r.pitches + ' pitches</small></div>'; }).join('') + '</div>';
    const drawM = (sd) => { const R = d.count_mix.filter((r) => r.side === sd), C = [['fastball_pct', 'Fastball'], ['slider_pct', 'Slider'], ['curveball_pct', 'Curveball'], ['changeup_pct', 'Changeup'], ['cutter_pct', 'Cutter']].filter(([k]) => d.count_mix.some((r) => r[k])); $('.dp-cmix').innerHTML = seg('Hitter side', [['LHH', 'To lefties'], ['RHH', 'To righties']], sd) + table(R, [['count', 'Count'], ['pitches', 'Pitches', 'int']].concat(C.map(([k, l]) => [k, l, 'pct', 'pitches']))); };
    drawM('RHH'); $('.dp-cmix').onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { drawM(b.dataset.v); $('.dp-cmix [aria-pressed="true"]').focus({ preventScroll: true }); } };

    // ---- situations
    const DL = d.delivery || [], cmp = DL.length === 2 && DL.every((x) => x.pitches >= 15), one = DL.slice().sort((x, y) => y.pitches - x.pitches)[0];
    if (cmp) {
      const [w, z] = DL, DS = [['Strike %', 'strike_pct', 'pct', 1], ['First-pitch strike %', 'fps_pct', 'pct', 1], ['Whiff %', 'whiff_pct', 'pct', 1], ['Chase %', 'chase_pct', 'pct', 1], ['Ground-ball %', 'gb_pct', 'pct', 1], ['Average against', 'avg', 'avg', -1], ['Strikeout rate', 'k_pct', 'pct', 1], ['Walk rate', 'bb_pct', 'pct', -1], ['Hit batters', 'hbp', 'int', 0], ['Breaking-ball use', 'brk_usage_pct', 'pct', 0], ['Fastball speed', 'fb_velo', 'n1', 0]];
      const df = Math.min(w.pitches, z.pitches) >= 100 ? [['strikes', 'strike_pct', 4], ['misses', 'whiff_pct', 6], ['ground balls', 'gb_pct', 12]].map(([t, k, n]) => [t, w[k] - z[k], n, k]).filter((x) => Math.abs(x[1]) >= x[2]) : [];
      take('.dp-t-del', df.length ? df.map((x, i) => (i ? '' : '') + 'More ' + x[0] + ' from the ' + (x[1] > 0 ? 'windup' : 'stretch') + ' (' + pc(x[1] > 0 ? w[x[3]] : z[x[3]]) + ' against ' + pc(x[1] > 0 ? z[x[3]] : w[x[3]]) + ').').join(' ') : Math.min(w.pitches, z.pitches) < 100 ? 'Small sample from the ' + (w.pitches < z.pitches ? 'windup' : 'stretch') + ', so treat this as a first look.' : 'Close to the same pitcher from both.');
      $('.dp-deliv').innerHTML = '<div class="hm-tw dp-tw"><table><thead><tr><th>Stat</th><th class="n">Windup</th><th class="n">Stretch</th></tr></thead><tbody><tr><td>Pitches</td><td class="n">' + w.pitches + '</td><td class="n">' + z.pitches + '</td></tr>' + DS.map(([t, k, f, g]) => { const o = g && w[k] != null && z[k] != null ? (w[k] - z[k]) * g : 0; return '<tr><td>' + t + '</td><td class="n">' + (o > 0 ? '<b class="dp-win">' : '') + F(w[k], f) + (o > 0 ? '</b>' : '') + '</td><td class="n">' + (o < 0 ? '<b class="dp-win">' : '') + F(z[k], f) + (o < 0 ? '</b>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div><p class="hm-sub">Green is the better side.</p>';
    } else { take('.dp-t-del', ''); $('.dp-deliv').innerHTML = '<p class="hm-note">' + (one ? 'He threw ' + (DL.length > 1 ? 'all but ' + (S.pitches - one.pitches) + ' of his' : 'all of his') + ' pitches from the ' + low(one.label) + ', so there is nothing to compare.' : 'No delivery tags for him.') + '</p>'; }
    const SI = d.situations.filter((r) => r.pitches >= 1), v1 = SI.find((r) => /1-3/.test(r.label)) || {}, v2 = SI.find((r) => /4-6/.test(r.label)) || {};
    take('.dp-t-sit', v1.fb_velo && v2.fb_velo && v2.pitches >= 80 && v1.pitches >= 80 ? (v1.fb_velo - v2.fb_velo >= 0.7 ? 'His fastball lost ' + (v1.fb_velo - v2.fb_velo).toFixed(1) + ' mph from innings 1-3 to innings 4-6.' : 'His fastball held its speed into innings 4-6.') : '');
    $('.dp-sit').innerHTML = table(SI, [['label', 'Situation'], ['pitches', 'Pitches', 'int'], ['fb_velo', 'FB speed', 'n1'], ['chase_pct', 'Chase %', 'pct']]);
    const HW = d.hbp_when;
    $('.dp-hbp').innerHTML = S.hbp ? '<p class="dp-take">' + pc(S.hbp_pct) + ' of batters, against ' + pc(NAIA.hbp_pct) + ' for the NAIA. ' + d.hbp_side.R + (d.hbp_side.R === 1 ? ' righty, ' : ' righties, ') + d.hbp_side.L + (d.hbp_side.L === 1 ? ' lefty.' : ' lefties.') + '</p>' + table(HW, [['label', 'When he was'], ['hbp', 'Hit batters', 'int'], ['pitches', 'Pitches thrown', 'int']]) : '<p class="hm-sub">He did not hit a batter.</p>';
    plan(d, fx);
  }

  function plan(d, fx) {
    const S = d.season, bio = d.bio || {}, el = $('.dp-plan');
    const FD = window.labFallData, f = FD ? FD.S.find((r) => r.pitcher === bio.name) : null;
    const num = (v) => (v === '' || v == null || isNaN(+v) ? null : +v);
    const fp = (k) => (f && num(f[k]) != null ? 100 * num(f[k]) : null);
    const fa = (k) => (f && num(f[k]) != null ? num(f[k]) : null);
    const [l, r] = d.platoon, L = d.leverage;
    const csw = S.csw_pct;
    // every measure we can follow from the season into the fall
    const M = {
      strike: ['Strike %', S.strike_pct, fp('strike_pct'), 63, 'pct', true],
      fps: ['First-pitch strike %', L[0].value, fp('fps_pct'), 59, 'pct', true],
      csw: ['CSW %', csw, fp('csw_pct'), 30, 'pct', true],
      kbb: ['K / BB', S.k_bb, fa('k_bb'), 2.0, 'n2', true],
      lhh: ['AVG by lefties', l.avg, fa('lh_baa'), 0.291, 'avg', false],
      rhh: ['AVG by righties', r.avg, fa('rh_baa'), 0.291, 'avg', false],
      velo: ['Fastball velo', S.fb_velo, fa('fb_avg'), null, 'n1', true],
    };
    // concerns pick which rows lead
    const lead = [];
    fx.bad.forEach((b) => {
      const t = b.t.toLowerCase();
      if (/strike throwing|strikes$/.test(t)) lead.push('strike');
      if (/behind 1-0/.test(t)) lead.push('fps');
      if (/walks|hits too many/.test(t)) lead.push('kbb');
      if (/contact|strikeouts|finish/.test(t)) lead.push('csw');
      if (/lefties hit/.test(t)) lead.push('lhh');
      if (/righties hit/.test(t)) lead.push('rhh');
    });
    const keys = [...new Set(lead.concat(['strike', 'fps', 'csw', 'kbb', 'lhh', 'rhh', 'velo']))];
    const rows = keys.map((k) => {
      const [lab, s, fv, tgt, fmt, hi] = M[k];
      let trend = '—', cls = '';
      if (s != null && fv != null) {
        const dlt = fv - s, eps = fmt === 'avg' ? 0.015 : fmt === 'n2' ? 0.2 : fmt === 'n1' ? 0.5 : 2;
        if (Math.abs(dlt) < eps) trend = 'About the same';
        else { const up = (dlt > 0) === hi; trend = up ? 'Better this fall' : 'Worse this fall'; cls = up ? 'up' : 'dn'; }
      }
      const met = fv != null && tgt != null ? (hi ? fv >= tgt : fv <= tgt) : null;
      return '<tr' + (lead.includes(k) ? ' class="on"' : '') + '><td>' + (lead.includes(k) ? '<b>' + esc(lab) + '</b>' : esc(lab)) + '</td><td class="n">' + F(s, fmt) + '</td><td class="n">' + F(fv, fmt) +
        '</td><td class="n">' + (tgt != null ? (hi ? '' : '≤ ') + F(tgt, fmt) + (hi ? '+' : '') : '—') + '</td><td class="dp-tr ' + cls + '">' + trend + (met === true ? ' · <span class="met">at target</span>' : '') + '</td></tr>';
    }).join('');
    const gone = bio.group && bio.group !== 'Returning';
    el.innerHTML = (gone ? '<p class="hm-note">He left after 2026. This is kept for reference.</p>' : '') +
      (f ? '' : '<p class="hm-note">No fall 2026 outings for him, so only the 2026 season is shown.</p>') +
      '<div class="hm-tw dp-tw"><table><thead><tr><th>Measure</th><th class="n">2026</th><th class="n">Fall</th><th class="n">Target</th><th>Trend</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="hm-sub">Bold rows are the things the Summary flagged as costing him. Fall K/BB and AVG come from fall live outings, which are fewer batters than a season; treat them as a direction, not a final number.</p>' +
      (f ? '<p><a class="hm-btn sm" href="#v-fall" data-fallpick="' + esc(bio.name) + '">His full fall 2026 page ›</a></p>' : '');
  }
  [...view.querySelectorAll('.lab-secs button')].forEach((b, i, all) => {   // next-section buttons
    const n = all[i + 1], go = document.createElement('button'); go.type = 'button'; go.className = 'dd-next'; go.textContent = n ? 'Next: ' + n.textContent + ' ›' : '‹ Back to Summary'; go.onclick = () => (n || all[0]).click();
    view.querySelector('.hm-sec[data-panel="' + b.dataset.p + '"]').appendChild(go);
  });
  view.addEventListener('click', (e) => { const a = e.target.closest('[data-fallpick]'); if (a && window.labFall) window.labFall.show(a.dataset.fallpick); });
  view.addEventListener('change', (e) => { if (e.target.classList.contains('dp-pick')) dash.setParams({ pitcher: e.target.value }); });
  fetch('data/deep.json').then((r) => r.json()).then((j) => { D = j; window.labDeep = j; render(); if (window.labSrc) window.labSrc.decorate(); });
  dash.onData(render);
  new MutationObserver(render).observe(view, { attributes: true, attributeFilter: ['hidden'] });
})();
