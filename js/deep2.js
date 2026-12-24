// ---------- Deep dive for every pitcher (data/deep.json, built by tools/build_deep.py from the Synergy export)
// Follows the same picked pitcher as the Pitchers page. Hector also keeps his hand-written page (#v-hector).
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
  const tile = (lab, big, note, term) => '<div class="hm-tile"><div class="lab"' + (term ? ' data-term="' + term + '"' : '') + '>' + esc(lab) + '</div><div class="big">' + big + '</div><div class="note">' + note + '</div></div>';
  const bars = (rows, fmt, unit) => {
    const max = Math.max(...rows.map((r) => +r.v || 0)) || 1;
    return '<div class="dd-bars dp-bars">' + rows.map((r) => '<div class="dd-row' + (r.on ? ' on' : '') + '"><span>' + esc(r.lab) +
      (r.n != null ? ' <small class="dd-n' + (r.n < 30 ? ' thin' : '') + '">' + r.n + ' ' + (r.unit || unit) + '</small>' : '') + '</span><b>' + F(r.v, fmt) +
      '</b><i><i style="width:' + (100 * (+r.v || 0) / max) + '%"></i></i></div>').join('') + '</div>';
  };
  const li = (it) => '<li><a href="#' + it.go + '"><b>' + esc(it.t) + '</b><span>' + it.s + '</span></a></li>';
  const vol = (n, u) => '<small class="dd-n' + (n < 30 ? ' thin' : '') + '">' + n + ' ' + u + '</small>';

  // ---- strengths and costs: compare with the NAIA average or the rest of the staff
  function findings(d, st) {
    const S = d.season, T = st.season, good = [], bad = [];
    const add = (arr, score, t, s, go) => arr.push({ score, t, s, go });
    const pa = S.pa || 0;
    const kd = S.k_pct - NAIA.k_pct;
    if (pa >= 20) {
      if (kd >= 3) add(good, kd / 4, 'Misses bats', F(S.k_pct, 'pct') + ' of batters struck out (NAIA ' + F(NAIA.k_pct, 'pct') + ') ' + vol(pa, 'batters'), 'd-summary');
      if (kd <= -4) add(bad, -kd / 4, 'Not many strikeouts', F(S.k_pct, 'pct') + ' strikeout rate (NAIA ' + F(NAIA.k_pct, 'pct') + ') ' + vol(pa, 'batters'), 'd-summary');
      const bd = S.bb_pct - NAIA.bb_pct;
      if (bd <= -3) add(good, -bd / 3, 'Limits walks', F(S.bb_pct, 'pct') + ' walk rate (NAIA ' + F(NAIA.bb_pct, 'pct') + ') ' + vol(pa, 'batters'), 'd-freebases');
      if (bd >= 2) add(bad, bd / 3, 'Too many walks', F(S.bb_pct, 'pct') + ' walk rate (NAIA ' + F(NAIA.bb_pct, 'pct') + ') ' + vol(pa, 'batters'), 'd-freebases');
      const hd = S.hbp_pct - NAIA.hbp_pct;
      if (hd >= 1.5) add(bad, hd / 2, 'Hits too many batters', S.hbp + ' hit by pitch, ' + F(S.hbp_pct, 'pct') + ' (NAIA ' + F(NAIA.hbp_pct, 'pct') + ') ' + vol(pa, 'batters'), 'd-freebases');
      if (S.hr === 0 && pa >= 50) add(good, 1.5, 'Keeps it in the park', 'No home runs in ' + pa + ' batters', 'd-summary');
      else if (S.hr / pa * 100 >= 3.5) add(bad, 1.5, 'Home runs', S.hr + ' allowed in ' + pa + ' batters', 'd-summary');
    }
    if (S.bip >= 20) {
      const g = S.gb_pct - T.gb_pct;
      if (g >= 6) add(good, g / 6, 'Keeps the ball on the ground', F(S.gb_pct, 'pct') + ' ground balls (staff ' + F(T.gb_pct, 'pct') + ') ' + vol(S.bip, 'balls in play'), 'd-summary');
      if (g <= -8) add(bad, -g / 8, 'Balls in the air', F(S.gb_pct, 'pct') + ' ground balls (staff ' + F(T.gb_pct, 'pct') + ') ' + vol(S.bip, 'balls in play'), 'd-summary');
    }
    if (S.swing >= 40) {
      const w = S.whiff_pct - T.whiff_pct;
      if (w >= 4) add(good, w / 4, 'Swing-and-miss stuff', F(S.whiff_pct, 'pct') + ' of swings miss (staff ' + F(T.whiff_pct, 'pct') + ') ' + vol(S.swing, 'swings'), 'd-arsenal');
      if (w <= -5) add(bad, -w / 5, 'Hitters make contact', F(S.whiff_pct, 'pct') + ' of swings miss (staff ' + F(T.whiff_pct, 'pct') + ') ' + vol(S.swing, 'swings'), 'd-arsenal');
    }
    if (S.oz >= 40) {
      const c = S.chase_pct - T.chase_pct;
      if (c >= 4) add(good, c / 4, 'Gets chases', F(S.chase_pct, 'pct') + ' of pitches off the plate swung at (staff ' + F(T.chase_pct, 'pct') + ') ' + vol(S.oz, 'pitches'), 'd-location');
      if (c <= -5) add(bad, -c / 5, 'Hitters lay off', F(S.chase_pct, 'pct') + ' chase rate (staff ' + F(T.chase_pct, 'pct') + ') ' + vol(S.oz, 'pitches'), 'd-location');
    }
    const L = (i) => d.leverage[i];
    if (L(0).den >= 15) {
      const f = L(0).value - L(0).benchmark;
      if (f >= 4) add(good, f / 4, 'Gets strike one', F(L(0).value, 'pct') + ' first-pitch strikes (target ' + L(0).benchmark + '%) ' + vol(L(0).den, 'batters'), 'd-counts');
      if (f <= -5) add(bad, -f / 4, 'Falls behind 1-0', F(L(0).value, 'pct') + ' first-pitch strikes (target ' + L(0).benchmark + '%) ' + vol(L(0).den, 'batters'), 'd-counts');
    }
    if (L(8).den >= 15) {
      const f = L(8).value - L(8).benchmark;
      if (f >= 5) add(good, f / 5, 'Finishes hitters', F(L(8).value, 'pct') + ' of 2-strike batters became outs (target ' + L(8).benchmark + '%) ' + vol(L(8).den, 'batters'), 'd-counts');
      if (f <= -7) add(bad, -f / 5, "Can't finish at 2 strikes", F(L(8).value, 'pct') + ' of 2-strike batters became outs (target ' + L(8).benchmark + '%) ' + vol(L(8).den, 'batters'), 'd-counts');
    }
    if (S.pitches >= 60) {
      const s = S.strike_pct - 63;
      if (s >= 3) add(good, s / 3, 'Pounds the zone', F(S.strike_pct, 'pct') + ' strikes (target 63%) ' + vol(S.pitches, 'pitches'), 'd-counts');
      if (s <= -4) add(bad, -s / 3, 'Strike throwing', F(S.strike_pct, 'pct') + ' strikes (target 63%) ' + vol(S.pitches, 'pitches'), 'd-counts');
    }
    // best and worst pitch
    const ars = d.arsenal.filter((a) => a.swing >= 30 && a.pitch !== 'Fastball');
    const best = ars.slice().sort((a, b) => b.whiff_pct - a.whiff_pct)[0];
    if (best && best.whiff_pct >= 33) add(good, (best.whiff_pct - T.whiff_pct) / 6, best.pitch + ' gets misses', F(best.whiff_pct, 'pct') + ' of swings miss ' + vol(best.swing, 'swings'), 'd-arsenal');
    d.arsenal.filter((a) => a.n >= 40 && a.strike_pct < 54).forEach((a) => add(bad, (58 - a.strike_pct) / 3, a.pitch + ' strikes', 'Only ' + F(a.strike_pct, 'pct') + ' strikes ' + vol(a.n, 'pitches'), 'd-arsenal'));
    // platoon gap
    const [l, r] = d.platoon;
    if (l.ab >= 15 && r.ab >= 15 && l.avg != null && r.avg != null) {
      const gap = l.avg - r.avg;
      if (Math.abs(gap) >= 0.07) {
        const [hi, lo, hs, ls] = gap > 0 ? [l, r, 'Lefties', 'righties'] : [r, l, 'Righties', 'lefties'];
        add(bad, Math.abs(gap) * 20, hs + ' hit him', hs + ' ' + F(hi.avg, 'avg') + ', ' + ls + ' ' + F(lo.avg, 'avg') + ' ' + vol(hi.ab, 'at-bats'), 'd-platoon');
        if (lo.avg <= 0.22) add(good, 1.2, 'Shuts down ' + ls, ls[0].toUpperCase() + ls.slice(1) + ' hit ' + F(lo.avg, 'avg') + ' ' + vol(lo.ab, 'at-bats'), 'd-platoon');
      }
    }
    // fade
    const e = d.situations[6], m = d.situations[7];
    if (e.pa >= 25 && m.pa >= 20 && e.k_pct - m.k_pct >= 8) add(bad, (e.k_pct - m.k_pct) / 8, 'Fades later in games', 'Strikeouts ' + F(e.k_pct, 'pct') + ' in innings 1-3, ' + F(m.k_pct, 'pct') + ' in 4-6 ' + vol(m.pa, 'batters'), 'd-situations');
    // predictable when behind
    if (L(10).den >= 15 && L(10).value >= 88) add(bad, 0.8, 'Predictable when behind', F(L(10).value, 'pct') + " fastballs in 2-0, 2-1, 3-0 and 3-1 " + vol(L(10).den, 'pitches'), 'd-counts');
    if (!good.length && pa >= 15) {
      // nothing clearly above average: name the part of his game closest to it
      const opts = [['Strikeouts', S.k_pct - NAIA.k_pct, F(S.k_pct, 'pct') + ' strikeout rate (NAIA ' + F(NAIA.k_pct, 'pct') + ')', 'd-summary'],
        ['Walks', NAIA.bb_pct - S.bb_pct, F(S.bb_pct, 'pct') + ' walk rate (NAIA ' + F(NAIA.bb_pct, 'pct') + ')', 'd-freebases'],
        ['Ground balls', S.gb_pct - T.gb_pct, F(S.gb_pct, 'pct') + ' ground balls (staff ' + F(T.gb_pct, 'pct') + ')', 'd-summary'],
        ['Swing and miss', S.whiff_pct - T.whiff_pct, F(S.whiff_pct, 'pct') + ' whiffs (staff ' + F(T.whiff_pct, 'pct') + ')', 'd-arsenal'],
        ['Chases', S.chase_pct - T.chase_pct, F(S.chase_pct, 'pct') + ' chase rate (staff ' + F(T.chase_pct, 'pct') + ')', 'd-location']].filter((o) => o[1] != null && !isNaN(o[1]));
      const b = opts.sort((x, y) => y[1] - x[1])[0];
      if (b) add(good, 0, 'Best part of his game: ' + b[0].toLowerCase(), b[2] + ' ' + vol(pa, 'batters'), b[3]);
    }
    const by = (a) => a.sort((x, y) => y.score - x.score).slice(0, 4);
    return { good: by(good), bad: by(bad) };
  }

  function say(d, fx) {
    const S = d.season, g = fx.good[0], b = fx.bad[0];
    let t = '';
    if (g) t += g.t.replace(/^./, (c) => c) + '. ';
    if (b) t += 'What holds him back: ' + b.t.toLowerCase() + '. ';
    t += S.pa + ' batters, ' + S.pitches + ' pitches charted in ' + S.g + ' games.';
    return t;
  }

  function render() {
    const bz = dash.data('basis');
    if (!D || view.hidden || bz.status !== 'ok') return;
    NAIA = Object.assign({ k_minus_bb: bz.data[0].kbb_pct }, bz.data[0]);
    const who = window.hmPitcher(), d = D[who], st = D._staff;
    if (!d) { $('.dp-say').textContent = 'No Synergy pitches for this pitcher.'; return; }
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
    $('.dp-hector').hidden = who !== 'Montilla, H.';

    // summary
    const fx = findings(d, st);
    $('.dp-say').textContent = say(d, fx);
    const thin = $('.dp-thin');
    thin.hidden = S.pa >= 60;
    thin.className = 'dp-thin hm-note';
    thin.textContent = S.pa < 60 ? 'Small sample: ' + S.pa + ' batters. Read these as early signs, not settled numbers.' : '';
    $('.dp-good').innerHTML = fx.good.length ? fx.good.map(li).join('') : '<li class="none">Nothing clearly above average yet.</li>';
    $('.dp-bad').innerHTML = fx.bad.length ? fx.bad.map(li).join('') : '<li class="none">Nothing clearly below average.</li>';
    const E = d.estimators || [];
    $('.dp-season').innerHTML = '<div class="hm-tiles">' +
      tile('Opponent AVG / OBP / SLG', F(S.avg, 'avg') + ' / ' + F(S.obp, 'avg') + ' / ' + F(S.slg, 'avg'), S.hr + ' HR · BABIP ' + F(S.babip, 'avg'), 'avg') +
      tile('Strikeout rate', F(S.k_pct, 'pct'), S.k + ' K · NAIA ' + F(NAIA.k_pct, 'pct'), 'k_pct') +
      tile('Walk rate', F(S.bb_pct, 'pct'), S.bb + ' BB · NAIA ' + F(NAIA.bb_pct, 'pct'), 'bb_pct') +
      tile('Hit-by-pitch rate', F(S.hbp_pct, 'pct'), S.hbp + ' HBP · NAIA ' + F(NAIA.hbp_pct, 'pct'), 'hbp_pct') +
      tile('Strikeout-to-walk ratio', F(S.k_bb, 'n2'), S.k + ' K, ' + S.bb + ' BB', 'kbb') +
      tile('Strike %', F(S.strike_pct, 'pct'), 'First-pitch strike ' + F(S.fps_pct, 'pct'), 'strike_pct') +
      tile('Whiff %', F(S.whiff_pct, 'pct'), 'CSW ' + F(S.csw_pct, 'pct'), 'whiff') +
      tile('Chase %', F(S.chase_pct, 'pct'), 'Zone ' + F(S.zone_pct, 'pct'), 'chase') +
      tile('Ground-ball %', F(S.gb_pct, 'pct'), 'Line drives ' + F(S.ld_pct, 'pct'), 'gb') +
      E.map((e) => tile(e.stat, F(e.value, 'n2'), e.stat + '+ ' + F(e.plus, 'int') + ' · NAIA ' + F(e.naia, 'n2'), e.stat.toLowerCase())).join('') +
      '</div>' + (d.official ? '<p class="hm-sub">Official line: ' + esc(d.official.ip) + ' IP, ' + d.official.k_off + ' K, ' + d.official.bb_off + ' BB, ' + d.official.hbp_off + ' HBP, ' + F(d.official.era, 'n2') + ' ERA. Synergy charted ' + S.pa + ' of his ' + (d.official.bf || '?') + ' batters.</p>' : '');

    // arsenal
    const A = d.arsenal;
    $('.dp-arsenal').innerHTML = table(A, [['pitch', 'Pitch'], ['n', 'Pitches', 'int'], ['usage_pct', 'Use', 'pct'], [(r) => r.velo, 'Velo', 'n1'], ['vmax', 'Max', 'n1'],
      ['strike_pct', 'Strike %', 'pct', 'n'], ['zone_pct', 'Zone %', 'pct', 'located'], ['whiff_pct', 'Whiff %', 'pct', 'swing'], ['chase_pct', 'Chase %', 'pct'], ['csw_pct', 'CSW %', 'pct', 'n'],
      ['gb_pct', 'GB %', 'pct', 'bip'], ['iz_avg', 'AVG in zone', 'avg']]) +
      '<div class="hm-grid2"><div class="hm-card"><h4>Whiff % by pitch</h4>' + bars(A.map((a) => ({ lab: a.pitch, v: a.whiff_pct, n: a.swing })), 'pct', 'swings') +
      '</div><div class="hm-card"><h4>Strike % by pitch</h4>' + bars(A.map((a) => ({ lab: a.pitch, v: a.strike_pct, n: a.n })), 'pct', 'pitches') + '</div></div>' +
      '<h3 class="dd-foldh">Results when the at-bat ended on it</h3>' +
      table(d.pitch_results, [['pitch', 'Pitch'], ['pa', 'Batters', 'int'], ['k', 'K', 'int'], ['bb', 'BB', 'int'], ['hbp', 'HBP', 'int'], ['h', 'H', 'int'], ['avg', 'AVG', 'avg', 'ab'], ['slg', 'SLG', 'avg', 'ab'], ['woba', 'wOBA', 'avg', 'pa'], ['two_strike', '2-strike pitches', 'int'], ['putaway_pct', 'Put-away %', 'pct', 'two_strike']]) +
      (d.money_pitch.length ? '<h3 class="dd-foldh">Money-pitch check</h3><p class="hm-sub">A pitch passes a test for each of: chase 25%+, in the zone 40%+, swinging strike 11%+.</p>' +
      table(d.money_pitch, [['pitch', 'Pitch'], ['n', 'Pitches', 'int'], ['chase_pct', 'Chase %', 'pct'], ['zone_pct', 'Zone %', 'pct'], ['swstr_pct', 'Swinging strike %', 'pct'], ['grade', 'Passes']]) : '') +
      (d.velo_bands.length ? '<h3 class="dd-foldh">Fastball velocity bands</h3><p class="hm-sub">His fastballs split at his own middle velocity.</p>' +
      table(d.velo_bands, [['label', 'Band'], ['pitches', 'Pitches', 'int'], ['velo', 'Avg', 'n1'], ['strike_pct', 'Strike %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct'], ['avg', 'AVG', 'avg']]) : '');

    // location
    const az = d.attack_zones;
    $('.dp-location').innerHTML = '<h3 class="dd-foldh">Attack zones</h3><p class="hm-sub">Heart = middle-middle. Shadow = the edges, in or just out of the zone. Chase/waste = well off the plate.</p>' +
      table(az, [['grid', 'Pitches'], ['located', 'Located', 'int'], ['heart_pct', 'Heart', 'pct', 'located'], ['shadow_pct', 'Shadow', 'pct', 'located'], ['chase_waste_pct', 'Chase / waste', 'pct', 'located']]) +
      '<h3 class="dd-foldh">Up, down, in and out</h3>' +
      table(d.locations, [['label', 'Where'], ['pitches', 'Pitches', 'int'], ['swing_pct', 'Swing %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct', 'swing'], ['k', 'K', 'int'], ['h', 'H', 'int'], ['avg', 'AVG', 'avg']]);

    // counts
    const lev = d.leverage.map((x) => Object.assign({}, x, { _on: x.benchmark != null }));
    $('.dp-counts').innerHTML = '<div class="hm-tw dp-tw"><table><thead><tr><th>Measure</th><th class="n">Him</th><th class="n">Out of</th><th class="n">Target</th><th class="n">Staff</th></tr></thead><tbody>' +
      lev.map((x, i) => '<tr><td>' + esc(x.metric) + '</td><td class="n' + (x.den < 30 ? ' thin' : '') + '"><b>' + F(x.value, 'pct') + '</b></td><td class="n">' + x.den + '</td><td class="n">' + (x.benchmark != null ? x.benchmark + '%' : '—') + '</td><td class="n">' + F(st.leverage[i].value, 'pct') + '</td></tr>').join('') +
      '</tbody></table></div>' +
      '<h3 class="dd-foldh">Every count</h3>' +
      table(d.counts, [['count', 'Count'], ['pitches', 'Pitches', 'int'], ['strike_pct', 'Strike %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct'], ['fb_pct', 'Fastball %', 'pct', 'pitches'], ['brk_pct', 'Breaking %', 'pct', 'pitches'], ['ch_pct', 'Change/cut %', 'pct', 'pitches'], ['pa', 'Ended here', 'int'], ['k', 'K', 'int'], ['bb', 'BB', 'int'], ['avg', 'AVG', 'avg', 'ab']]) +
      '<h3 class="dd-foldh">Pitch mix by count and hitter side</h3>' +
      table(d.count_mix, [['side', 'Hitter'], ['count', 'Count'], ['pitches', 'Pitches', 'int'], ['fastball_pct', 'FB', 'pct', 'pitches'], ['slider_pct', 'SL', 'pct', 'pitches'], ['curveball_pct', 'CB', 'pct', 'pitches'], ['changeup_pct', 'CH', 'pct', 'pitches'], ['cutter_pct', 'CT', 'pct', 'pitches']], { cls: 'tall' });

    // platoon
    const P = d.platoon;
    $('.dp-platoon').innerHTML = '<div class="hm-grid2"><div class="hm-card"><h4>Batting average against</h4>' + bars(P.map((p) => ({ lab: p.side, v: p.avg, n: p.ab })), 'avg', 'at-bats') +
      '</div><div class="hm-card"><h4>Walked or hit</h4>' + bars(P.map((p) => ({ lab: p.side, v: p.free_pass_pct, n: p.pa })), 'pct', 'batters') + '</div></div>' +
      table(P, [['side', 'Hitters'], ['pa', 'Batters', 'int'], ['pitches', 'Pitches', 'int'], ['avg', 'AVG', 'avg', 'ab'], ['obp', 'OBP', 'avg', 'pa'], ['slg', 'SLG', 'avg', 'ab'], ['woba', 'wOBA', 'avg', 'pa'], ['k_pct', 'K %', 'pct', 'pa'], ['bb_pct', 'BB %', 'pct', 'pa'], ['strike_pct', 'Strike %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct'], ['fb_pct', 'FB use', 'pct', 'pitches'], ['brk_pct', 'Breaking use', 'pct', 'pitches'], ['ch_pct', 'Change/cut use', 'pct', 'pitches']]);

    // free bases
    const cnt = (c) => d.counts.find((x) => x.count === c) || { bb: 0, hbp: 0 };
    const fbRows = [{ lab: 'Full count (3-2)', v: cnt('3-2').bb }, { lab: '3-0 or 3-1', v: cnt('3-0').bb + cnt('3-1').bb }];
    $('.dp-free').innerHTML = '<div class="hm-tiles">' + tile('Walks', S.bb, F(S.bb_pct, 'pct') + ' of batters · NAIA ' + F(NAIA.bb_pct, 'pct')) + tile('Hit by pitch', S.hbp, F(S.hbp_pct, 'pct') + ' of batters · NAIA ' + F(NAIA.hbp_pct, 'pct')) + tile('Free passes', S.bb + S.hbp, F(S.free_pass_pct, 'pct') + ' of batters') + '</div>' +
      '<div class="hm-grid2"><div class="hm-card"><h4>Walks by count</h4>' + bars(fbRows, 'int', '') +
      '</div><div class="hm-card"><h4>Walked or hit, by outs</h4>' + bars(d.situations.slice(3, 6).map((x) => ({ lab: x.label, v: x.free_pass_pct, n: x.pa })), 'pct', 'batters') + '</div></div>' +
      table(d.pitch_results, [['pitch', 'Pitch that ended it'], ['bb', 'Walks', 'int'], ['hbp', 'HBP', 'int'], ['free_pass_pct', 'Free pass %', 'pct', 'pa'], ['pa', 'Batters', 'int']]);

    // situations
    $('.dp-sit').innerHTML = table(d.situations, [['group', 'Group'], ['label', 'Situation'], ['pa', 'Batters', 'int'], ['pitches', 'Pitches', 'int'], ['avg', 'AVG', 'avg', 'ab'], ['obp', 'OBP', 'avg', 'pa'], ['k_pct', 'K %', 'pct', 'pa'], ['bb_pct', 'BB %', 'pct', 'pa'], ['strike_pct', 'Strike %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct'], ['fb_velo', 'FB velo', 'n1']]) +
      '<div class="hm-grid2"><div class="hm-card"><h4>Strikeout rate by innings</h4>' + bars(d.situations.slice(6, 9).filter((x) => x.pa).map((x) => ({ lab: x.label, v: x.k_pct, n: x.pa })), 'pct', 'batters') +
      '</div><div class="hm-card"><h4>Whiff % by base state</h4>' + bars(d.situations.slice(0, 3).map((x) => ({ lab: x.label, v: x.whiff_pct, n: x.pitches })), 'pct', 'pitches') + '</div></div>';

    // windup vs stretch
    const DL = d.delivery || [], de = $('.dp-deliv');
    if (!DL.length) de.innerHTML = '<p class="hm-note">No delivery tags for him.</p>';
    else {
      const only = DL.length === 1 || DL.some((x) => x.pitches < 15);
      const main = DL.slice().sort((a, b) => b.pitches - a.pitches)[0];
      de.innerHTML = (only ? '<p class="hm-note">He threw ' + F(100 * main.pitches / S.pitches, 'int') + '% of his pitches from the ' + main.label.toLowerCase() + (DL.length > 1 ? ' (' + DL.filter((x) => x !== main).map((x) => x.pitches + ' from the ' + x.label.toLowerCase()).join('') + ', too few to compare)' : '') + '.</p>' : '') +
        (DL.length > 1 && !only ? '<div class="hm-grid2"><div class="hm-card"><h4>Strike %</h4>' + bars(DL.map((x) => ({ lab: x.label, v: x.strike_pct, n: x.pitches })), 'pct', 'pitches') +
        '</div><div class="hm-card"><h4>Whiff %</h4>' + bars(DL.map((x) => ({ lab: x.label, v: x.whiff_pct, n: x.pitches })), 'pct', 'pitches') +
        '</div><div class="hm-card"><h4>Ground-ball %</h4>' + bars(DL.map((x) => ({ lab: x.label, v: x.gb_pct, n: x.bip, unit: 'balls in play' })), 'pct', '') +
        '</div><div class="hm-card"><h4>Breaking-ball use</h4>' + bars(DL.map((x) => ({ lab: x.label, v: x.brk_usage_pct, n: x.pitches })), 'pct', 'pitches') + '</div></div>' : '') +
        table(DL, [['label', 'Delivery'], ['pitches', 'Pitches', 'int'], ['pa', 'Batters', 'int'], ['strike_pct', 'Strike %', 'pct', 'pitches'], ['fps_pct', 'First-pitch strike %', 'pct', 'pa'], ['whiff_pct', 'Whiff %', 'pct'], ['chase_pct', 'Chase %', 'pct'],
          ['brk_usage_pct', 'Breaking use', 'pct', 'pitches'], ['fb_velo', 'FB velo', 'n1'], ['gb_pct', 'GB %', 'pct', 'bip'], ['air_pct', 'Air %', 'pct', 'bip'], ['avg', 'AVG', 'avg', 'ab'], ['k', 'K', 'int'], ['bb', 'BB', 'int'], ['hbp', 'HBP', 'int']]);
    }
    // 2027 plan
    plan(d, fx);
    // games
    const G = d.gamelog, fv = G.filter((g) => g.fb_velo);
    const lo = Math.min(...fv.map((g) => g.fb_velo)) - 1, hi = Math.max(...fv.map((g) => g.fb_velo)) + 0.5;
    $('.dp-games').innerHTML = (fv.length > 1 ? '<div class="hm-card"><h4>Fastball velocity by game</h4><div class="dp-velo">' + fv.map((g) => '<div title="' + esc(g.date + ' ' + g.opp) + '"><i style="height:' + (100 * (g.fb_velo - lo) / (hi - lo)) + '%"></i><b>' + F(g.fb_velo, 'n1') + '</b><small>' + esc(g.date.slice(5).replace('-', '/')) + '</small></div>').join('') + '</div></div>' : '') +
      table(G.slice().reverse(), [['date', 'Date'], ['opp', 'Opponent'], ['pitches', 'Pitches', 'int'], ['pa', 'Batters', 'int'], ['h', 'H', 'int'], ['k', 'K', 'int'], ['bb', 'BB', 'int'], ['hbp', 'HBP', 'int'], ['strike_pct', 'Strike %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct'], ['fb_velo', 'FB velo', 'n1']]);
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
      csw: ['CSW % (called + swinging strikes)', csw, fp('csw_pct'), 30, 'pct', true],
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
      '<div class="hm-tw dp-tw"><table><thead><tr><th>Measure</th><th class="n">2026 season</th><th class="n">Fall 2026</th><th class="n">Spring target</th><th>Trend</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="hm-sub">Bold rows are the things the Summary flagged as costing him. Fall K/BB and AVG come from fall live outings, which are fewer batters than a season; treat them as a direction, not a final number.</p>' +
      (fx.bad.length ? '<h3 class="dd-foldh">Focus list</h3><ol class="dp-focus">' + fx.bad.map((b) => '<li><b>' + esc(b.t) + '.</b> ' + b.s + '</li>').join('') + '</ol>' : '') +
      (f ? '<p><a class="hm-btn sm" href="#v-fall" data-fallpick="' + esc(bio.name) + '">His full fall 2026 page ›</a></p>' : '');
  }
  view.addEventListener('click', (e) => { const a = e.target.closest('[data-fallpick]'); if (a && window.labFall) window.labFall.show(a.dataset.fallpick); });
  view.addEventListener('change', (e) => { if (e.target.classList.contains('dp-pick')) dash.setParams({ pitcher: e.target.value }); });
  fetch('data/deep.json').then((r) => r.json()).then((j) => { D = j; window.labDeep = j; render(); if (window.labSrc) window.labSrc.decorate(); });
  dash.onData(render);
  new MutationObserver(render).observe(view, { attributes: true, attributeFilter: ['hidden'] });
})();
