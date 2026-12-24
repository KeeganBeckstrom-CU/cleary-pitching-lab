// ---------- Deep dive for every hitter (data/h_deep.json, built by tools/build_hdeep.py from the Synergy export)
// Follows the hitter picked on the Hitters page. "Lineup" = every 2026 Cleary hitter added together.
(function () {
  const view = document.getElementById('v-deep');
  if (!view) return;
  const $ = (s) => view.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const F = (v, f) => (v === null || v === undefined || v === '' || (typeof v === 'number' && isNaN(v))) ? '—' : f === 'runs' ? (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) : window.hmFmt(v, f);
  const SHORT = { 'Indiana Purdue University Columbus': 'IU Columbus', 'University Cincinnati Clermont': 'UC Clermont', 'Indiana Institute of Technology': 'Indiana Tech', 'Rochester Christian University Warriors': 'Rochester Christian', 'University of Rio Grande (OH)': 'Rio Grande', 'Lawrence Technological University': 'Lawrence Tech', 'University of Northwestern Ohio': 'Northwestern Ohio', 'University of Michigan - Dearborn': 'Michigan-Dearborn', 'Wright State - Lake': 'Wright State-Lake' };
  let D = null, B = {}, drawn = '';

  function table(rows, cols, cls) {   // cols = [key or fn, label, fmt, volumeKey]
    return '<div class="hm-tw dp-tw' + (cls ? ' ' + cls : '') + '"><table><thead><tr>' + cols.map((c) => '<th' + (c[2] ? ' class="n"' : '') + '>' + esc(c[1]) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r) => '<tr' + (r._on ? ' class="on"' : '') + '>' + cols.map((c) => {
        const v = typeof c[0] === 'function' ? c[0](r) : r[c[0]], thin = c[3] && r[c[3]] !== undefined && r[c[3]] < 30;
        return '<td class="' + (c[2] ? 'n' : '') + (thin ? ' thin' : '') + '"' + (thin ? ' title="Small sample: fewer than 30"' : '') + '>' + (c[2] ? F(v, c[2]) : esc(v)) + '</td>';
      }).join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  const tile = (lab, big, note, term) => '<div class="hm-tile"><div class="lab"' + (term ? ' data-term="' + term + '"' : '') + '>' + esc(lab) + '</div><div class="big">' + big + '</div><div class="note">' + note + '</div></div>';
  const vol = (n, u) => '<small class="dd-n' + (n < 30 ? ' thin' : '') + '">' + n + ' ' + u + '</small>';
  // him next to the lineup: rows = [label, his value, lineup value, his sample]
  const pair = (title, rows, fmt, unit) => '<div class="hm-card"><h4>' + esc(title) + '</h4><div class="hd-pairs">' + rows.map((r) => {
    const max = Math.max(...rows.flatMap((x) => [+x[1] || 0, +x[2] || 0])) || 1;
    return '<div class="hd-pair"><span>' + esc(r[0]) + ' ' + vol(r[3], unit) + '</span><i class="me"><i style="width:' + 100 * (+r[1] || 0) / max + '%"></i></i><b>' + F(r[1], fmt) + '</b><i class="us"><i style="width:' + 100 * (+r[2] || 0) / max + '%"></i></i><em>' + F(r[2], fmt) + '</em></div>';
  }).join('') + '</div><p class="hd-key"><span class="me">Him</span><span class="us">Cleary lineup</span></p></div>';
  const li = (it) => '<li><a href="#' + it.go + '"><b>' + esc(it.t) + '</b><span>' + it.s + '</span></a></li>';
  const by = (rows, l) => rows.find((r) => r.label === l) || {};

  // ---- strengths and costs
  function findings(d, T, h) {
    const S = d.season, U = T.season, good = [], bad = [], pa = h.pa_off || 0, P = 'plate appearances';
    const add = (up, size, t, s, go) => (up ? good : bad).push({ score: size, t, s, go });
    const near = (v, avg, step, hiGood, tg, tb, txt, n, u, go) => {   // more than one step from the average gets listed
      if (v == null || avg == null) return; const x = (v - avg) / step * (hiGood ? 1 : -1);
      if (Math.abs(x) >= 1) add(x > 0, Math.abs(x), x > 0 ? tg : tb, txt + ' ' + vol(n, u), go);
    };
    const L = (v) => ' (lineup ' + v + ')', N = (v) => ' (NAIA ' + v + ')', p = (v) => F(v, 'pct'), a = (v) => F(v, 'avg');
    if (pa >= 25) {
      near(h.k_pct_off, B.h_k_pct, 4, false, 'Puts it in play', 'Strikes out too much', p(h.k_pct_off) + ' strikeout rate' + N(p(B.h_k_pct)), pa, P, 'd-counts');
      near(h.bb_pct_off, B.h_bb_pct, 3, true, 'Draws walks', 'Not enough walks', p(h.bb_pct_off) + ' walk rate' + N(p(B.h_bb_pct)), pa, P, 'd-decisions');
      near(h.iso_off, B.h_iso, 0.045, true, 'Extra-base power', 'Mostly singles', a(h.iso_off) + ' ISO, ' + h.xbh_off + ' extra-base ' + (h.xbh_off === 1 ? 'hit' : 'hits') + N(a(B.h_iso)), pa, P, 'd-contact');
      if ((h.hbp_off || 0) >= 5 && 100 * h.hbp_off / pa >= B.h_hbp_pct * 1.6) add(true, 1, 'Wears pitches', h.hbp_off + ' hit by pitch, ' + p(100 * h.hbp_off / pa) + N(p(B.h_hbp_pct)) + ' ' + vol(pa, P), 'd-summary');
    }
    if (S.oz >= 40) near(S.chase_pct, U.chase_pct, 4, false, 'Lays off bad pitches', 'Chases', p(S.chase_pct) + ' chase rate' + L(p(U.chase_pct)), S.oz, 'pitches off the plate', 'd-decisions');
    if (S.iz_sw >= 30) near(S.z_contact_pct, U.z_contact_pct, 4, true, "Doesn't miss strikes", 'Misses strikes', p(S.z_contact_pct) + ' contact on strikes' + L(p(U.z_contact_pct)), S.iz_sw, 'swings', 'd-decisions');
    const hz = d.regions.slice(0, 2).reduce((o, r) => ({ n: o.n + r.pitches, s: o.s + r.swing }), { n: 0, s: 0 });
    if (hz.n >= 60 && S.z_swing_pct - U.z_swing_pct <= -5) add(false, (U.z_swing_pct - S.z_swing_pct) / 5, 'Lets strikes go by', 'Swings at ' + p(S.z_swing_pct) + ' of strikes' + L(p(U.z_swing_pct)) + ' ' + vol(S.iz, 'strikes seen'), 'd-decisions');
    if (S.graded >= 25) near(S.hard_pct, U.hard_pct, 5, true, 'Hits it hard', 'Not enough hard contact', p(S.hard_pct) + ' hard-hit' + L(p(U.hard_pct)), S.graded, 'graded balls', 'd-contact');
    if (S.bip >= 30) {
      near(S.ld_pct, U.ld_pct, 5, true, 'Line drives', 'Few line drives', p(S.ld_pct) + ' line drives' + L(p(U.ld_pct)), S.bip, 'balls in play', 'd-contact');
      if (S.gb_pct - U.gb_pct >= 8) add(false, (S.gb_pct - U.gb_pct) / 8, 'Too many grounders', p(S.gb_pct) + ' ground balls' + L(p(U.gb_pct)) + ' ' + vol(S.bip, 'balls in play'), 'd-contact');
      if (S.pu_pct - U.pu_pct >= 4) add(false, (S.pu_pct - U.pu_pct) / 4, 'Popups', p(S.pu_pct) + ' popups' + L(p(U.pu_pct)) + ' ' + vol(S.bip, 'balls in play'), 'd-contact');
    }
    d.pitches.forEach((x) => {
      const u = by(T.pitches, x.label); if (x.label === 'Cutter') return;
      if (x.pa >= 25) near(x.woba, u.woba, 0.07, true, 'Hits the ' + x.label.toLowerCase(), 'Trouble with the ' + x.label.toLowerCase(), a(x.woba) + ' wOBA when it ends on one' + L(a(u.woba)), x.pa, P, 'd-pitches');
      else if (x.swing >= 30) near(x.whiff_pct, u.whiff_pct, 9, false, 'Stays on the ' + x.label.toLowerCase(), 'Swings through the ' + x.label.toLowerCase(), p(x.whiff_pct) + ' whiffs' + L(p(u.whiff_pct)), x.swing, 'swings', 'd-pitches');
    });
    const fast = by(d.velo, '84 and up'), uf = by(T.velo, '84 and up');
    if (fast.pa >= 20) near(fast.woba, uf.woba, 0.08, true, 'Handles velocity', 'Beaten by velocity', a(fast.woba) + ' wOBA on fastballs 84 and up' + L(a(uf.woba)), fast.pa, P, 'd-pitches');
    if (d.two.reached >= 25) near(d.two.k_pct, T.two.k_pct, 7, false, 'Battles with two strikes', 'Done at two strikes', p(d.two.k_pct) + ' of two-strike at-bats were strikeouts' + L(p(T.two.k_pct)), d.two.reached, 'at-bats', 'd-counts');
    if (S.k >= 12 && d.two.looking_pct >= 42) add(false, d.two.looking_pct / 42, 'Caught looking', d.two.looking + ' of ' + S.k + ' strikeouts were looking' + L(p(T.two.looking_pct)), 'd-counts');
    const [R, Lh] = d.hand;
[[R, 'righties', 0], [Lh, 'lefties', 1]].forEach(([x, nm, k]) => {   // each side against the lineup's own number, not his other side
      if (x.pa >= 25) near(x.woba, T.hand[k].woba, 0.075, true, 'Hits ' + nm, 'Struggles against ' + nm, a(x.woba) + ' wOBA' + L(a(T.hand[k].woba)), x.pa, P, 'd-hand');
    });
    if ((h.sb || 0) >= 8 && h.sb / (h.sb + (h.cs || 0)) >= 0.75) add(true, 1 + h.sb / 20, 'Steals bases', h.sb + ' for ' + (h.sb + (h.cs || 0)), 'd-summary');
    if (!good.length && pa >= 25) {   // nothing clearly above average: name the part of his game closest to it
      const o = [['strikeouts', (B.h_k_pct - h.k_pct_off) / 4, p(h.k_pct_off) + ' strikeout rate' + N(p(B.h_k_pct)), 'd-counts'], ['walks', (h.bb_pct_off - B.h_bb_pct) / 3, p(h.bb_pct_off) + ' walk rate' + N(p(B.h_bb_pct)), 'd-decisions'],
        ['chase rate', (U.chase_pct - S.chase_pct) / 4, p(S.chase_pct) + ' chase rate' + L(p(U.chase_pct)), 'd-decisions'], ['contact on strikes', (S.z_contact_pct - U.z_contact_pct) / 4, p(S.z_contact_pct) + ' contact on strikes' + L(p(U.z_contact_pct)), 'd-decisions'],
        ['power', (h.iso_off - B.h_iso) / 0.045, a(h.iso_off) + ' ISO' + N(a(B.h_iso)), 'd-contact']].sort((m, n) => n[1] - m[1])[0];
      add(true, 0, 'Best part of his game: ' + o[0], o[2] + ' ' + vol(pa, P), o[3]);
    }
    const top = (x) => x.sort((m, n) => n.score - m.score).slice(0, 5);
    return { good: top(good), bad: top(bad) };
  }

  function render() {
    const bz = dash.data('basis'), hh = dash.data('h_hitters');
    if (!D || view.hidden || bz.status !== 'ok' || hh.status !== 'ok') return;
    B = bz.data[0];
    const who = window.hmPitcher(), d = D[who], T = D._team, h = hh.data.find((r) => r.hitter === who) || {};
    const sel = $('.dp-pick'), all = window.labAll(), list = hh.data.filter((r) => D[r.hitter] && (r.hitter === who || ((all || r.group === 'Returning') && r.pa_off >= 10)));
    const sig = who + all; if (sig === drawn) return; drawn = sig;
    sel.innerHTML = list.map((r) => '<option value="' + esc(r.hitter) + '">' + esc(r.label) + '</option>').join(''); sel.value = who;
    $('.dp-name').textContent = h.label || who;
    $('.dp-meta').textContent = 'Deep dive · ' + ['Bats ' + (h.bats || '?'), h.pos, h.year + ' in 2026', h.group === 'Returning' ? 'returning' : 'left after 2026'].join(' · ');
    const im = window.labHead && window.labHead(h.name || '');
    $('.dp-av').innerHTML = im ? '<img src="' + im + '" alt="">' : esc((h.name || who).split(' ').map((w) => w[0]).join('').slice(0, 2));
    if (!d) { $('.dp-say').textContent = 'No Synergy pitches for this hitter.'; return; }
    const S = d.season, U = T.season, fx = findings(d, T, h), low = (s) => s.charAt(0).toLowerCase() + s.slice(1);

    // summary
    $('.dp-say').textContent = (h.pa_off < 25 ? 'Not enough at-bats to say much yet. ' : (fx.good[0] ? (/^Best part/.test(fx.good[0].t) ? fx.good[0].t : 'Best at: ' + low(fx.good[0].t)) + (fx.good[1] ? ', ' + low(fx.good[1].t) : '') + '. ' : '') + (fx.bad[0] ? 'First thing to fix: ' + low(fx.bad[0].t) + '. ' : '')) +
      F(h.avg_off, 'avg') + ' / ' + F(h.obp_off, 'avg') + ' / ' + F(h.slg_off, 'avg') + ' in ' + h.pa_off + ' plate appearances, OPS+ ' + h.ops_plus + '.';
    const thin = $('.dp-thin'); thin.hidden = h.pa_off >= B.min_pa; thin.className = 'dp-thin hm-note';
    thin.textContent = h.pa_off >= B.min_pa ? '' : 'Small sample: ' + h.pa_off + ' plate appearances. Read these as early signs, not settled numbers.';
    $('.dp-good').innerHTML = fx.good.map(li).join('') || '<li class="none">Nothing clearly above average' + (h.pa_off < 25 ? ' with this few at-bats' : '') + '.</li>';
    $('.dp-bad').innerHTML = fx.bad.map(li).join('') || '<li class="none">Nothing clearly below average' + (h.pa_off < 25 ? ' with this few at-bats' : '') + '.</li>';
    $('.dp-season').innerHTML = '<div class="hm-tiles">' +
      tile('AVG / OBP / SLG', F(h.avg_off, 'avg') + ' / ' + F(h.obp_off, 'avg') + ' / ' + F(h.slg_off, 'avg'), 'NAIA ' + F(B.h_avg, 'avg') + ' / ' + F(B.h_obp, 'avg') + ' / ' + F(B.h_slg, 'avg'), 'avg') +
      tile('OPS+', F(h.ops_plus, 'int'), '100 is the NAIA average', 'ops_plus') + tile('wOBA', F(h.woba_off, 'avg'), 'NAIA ' + F(B.h_woba, 'avg'), 'woba') +
      tile('Strikeout rate', F(h.k_pct_off, 'pct'), h.k_off + ' K · NAIA ' + F(B.h_k_pct, 'pct'), 'k_pct') + tile('Walk rate', F(h.bb_pct_off, 'pct'), h.bb_off + ' BB · NAIA ' + F(B.h_bb_pct, 'pct'), 'bb_pct') +
      tile('Power (ISO)', F(h.iso_off, 'avg'), h.xbh_off + ' XBH · NAIA ' + F(B.h_iso, 'avg'), 'iso') + tile('Chase %', F(S.chase_pct, 'pct'), 'Lineup ' + F(U.chase_pct, 'pct'), 'chase_pct') +
      tile('Contact % on strikes', F(S.z_contact_pct, 'pct'), 'Lineup ' + F(U.z_contact_pct, 'pct'), 'z_contact_pct') + tile('Hard-hit %', F(S.hard_pct, 'pct'), S.graded + ' graded · lineup ' + F(U.hard_pct, 'pct'), 'hard_pct') +
      tile('Pitches per PA', F(S.ppa, 'n2'), 'Lineup ' + F(U.ppa, 'n2'), 'p_per_pa') + '</div>';

    // swing decisions
    const per = (x, r, n) => (n ? 100 * r / n : null);
    $('.dp-decide').innerHTML = '<div class="hm-tiles">' +
      tile('Runs per 100 swings', F(per(0, d.decide.swing, d.decide.n_swing), 'runs'), d.decide.n_swing + ' swings · lineup ' + F(per(0, T.decide.swing, T.decide.n_swing), 'runs')) +
      tile('Runs per 100 takes', F(per(0, d.decide.take, d.decide.n_take), 'runs'), d.decide.n_take + ' takes · lineup ' + F(per(0, T.decide.take, T.decide.n_take), 'runs')) +
      tile('First-pitch swing %', F(S.fp_swing_pct, 'pct'), 'Lineup ' + F(U.fp_swing_pct, 'pct'), 'fp_swing_pct') + tile('Swing % on strikes', F(S.z_swing_pct, 'pct'), 'Lineup ' + F(U.z_swing_pct, 'pct'), 'z_swing_pct') + '</div>' +
      '<div class="hm-grid2">' + pair('How often he swings', d.regions.map((r, i) => [r.label, r.swing_pct, T.regions[i].swing_pct, r.pitches]), 'pct', 'pitches') + pair('How often he misses', d.regions.map((r, i) => [r.label, r.whiff_pct, T.regions[i].whiff_pct, r.swing]), 'pct', 'swings') + '</div>' +
      '<h3 class="dd-foldh">What each choice was worth</h3>' + table(d.regions, [['label', 'Where'], ['pitches', 'Pitches', 'int'], ['swing_pct', 'Swing %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct', 'swing'], ['ab', 'AB', 'int'], ['avg', 'AVG', 'avg', 'ab'], ['slg', 'SLG', 'avg', 'ab'], ['sw_runs', 'Runs: swings', 'runs'], ['tk_runs', 'Runs: takes', 'runs'], ['runs', 'Total', 'runs']]) +
      '<p class="hm-sub">Takes well off the plate always add up, because they are balls. The rows to study are swings off the plate and takes in the zone. Run values are on the MLB scale.</p>';

    // pitches
    const T2 = (rows, u, k) => rows.map((r) => Object.assign({ _u: by(u, r.label)[k] }, r));
    const spots = d.where.filter((w) => w.pitches >= 25 && w.per100 != null).map((w) => { const u = T.where.find((x) => x.family === w.family && x.label === w.label); return Object.assign({ gap: w.per100 - u.per100 }, w); }).sort((x, y) => y.gap - x.gap);
    const sp = (w) => '<li><b>' + esc(w.family + ' ' + w.label.toLowerCase()) + '</b><span>' + F(w.per100, 'runs') + ' runs per 100, ' + F(Math.abs(w.gap), 'n1') + (w.gap >= 0 ? ' better' : ' worse') + ' than the lineup. Whiffs ' + F(w.whiff_pct, 'pct') + ', ' + (w.ab ? w.h + '-for-' + w.ab : 'no at-bats') + ' ' + vol(w.pitches, 'pitches') + '</span></li>';
    const best = spots.filter((w) => w.gap > 0.5).slice(0, 3), worst = spots.filter((w) => w.gap < -0.5).slice(-3).reverse();
    $('.dp-pitches').innerHTML = (spots.length ? '<div class="dd-two hd-spots"><div class="dd-list good"><h3>Where he does damage</h3><ul>' + (best.map(sp).join('') || '<li class="none">No spot stands out.</li>') + '</ul></div><div class="dd-list bad"><h3>How they get him out</h3><ul>' + (worst.map(sp).join('') || '<li class="none">No spot stands out.</li>') + '</ul></div></div>' : '') +
      '<h3 class="dd-foldh">By pitch type</h3>' + table(T2(d.pitches, T.pitches, 'woba'), [['label', 'Pitch'], ['pitches', 'Seen', 'int'], ['usage_pct', 'Share', 'pct'], ['swing_pct', 'Swing %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct', 'swing'], ['chase_pct', 'Chase %', 'pct', 'oz'], ['pa', 'PA ended', 'int'], ['avg', 'AVG', 'avg', 'ab'], ['slg', 'SLG', 'avg', 'ab'], ['woba', 'wOBA', 'avg', 'pa'], ['_u', 'Lineup wOBA', 'avg'], ['per100', 'Runs / 100', 'runs', 'pitches']]) +
      '<h3 class="dd-foldh">Fastballs by speed</h3>' + table(T2(d.velo, T.velo, 'woba').filter((x) => x.pitches), [['label', 'Speed (mph)'], ['pitches', 'Seen', 'int'], ['swing_pct', 'Swing %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct', 'swing'], ['pa', 'PA ended', 'int'], ['avg', 'AVG', 'avg', 'ab'], ['slg', 'SLG', 'avg', 'ab'], ['woba', 'wOBA', 'avg', 'pa'], ['_u', 'Lineup wOBA', 'avg'], ['per100', 'Runs / 100', 'runs', 'pitches']]) +
      '<h3 class="dd-foldh">How they pitch him</h3><div class="hm-grid2">' + pair('Fastballs by count', d.attack.map((r, i) => [r.label, r.fb_pct, T.attack[i].fb_pct, r.pitches]), 'pct', 'pitches') + pair('Strikes by count', d.attack.map((r, i) => [r.label, r.zone_pct, T.attack[i].zone_pct, r.pitches]), 'pct', 'pitches') + '</div>' +
      table(d.attack, [['label', 'Count'], ['pitches', 'Pitches', 'int'], ['fb_pct', 'Fastball', 'pct', 'pitches'], ['brk_pct', 'Breaking', 'pct', 'pitches'], ['ch_pct', 'Changeup', 'pct', 'pitches'], ['zone_pct', 'In the zone', 'pct', 'pitches'], ['away_pct', 'Away', 'pct', 'pitches'], ['in_pct', 'In', 'pct', 'pitches'], ['up_pct', 'Up', 'pct', 'pitches'], ['down_pct', 'Down', 'pct', 'pitches']]);

    // location
    $('.dp-location').innerHTML = '<h3 class="dd-foldh">Up, down, in and away, by pitch</h3><p class="hm-sub">A pitch can count twice, such as down and away. Pitches over the middle in both directions are left out.</p>' +
      table(d.where.filter((w) => w.pitches), [[(r) => r.family + ' ' + r.label.toLowerCase(), 'Where'], ['pitches', 'Pitches', 'int'], ['swing_pct', 'Swing %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct', 'swing'], ['chase_pct', 'Chase %', 'pct', 'oz'], ['ab', 'AB', 'int'], ['h', 'H', 'int'], ['avg', 'AVG', 'avg', 'ab'], ['slg', 'SLG', 'avg', 'ab'], ['per100', 'Runs / 100', 'runs', 'pitches']]);

    // contact
    $('.dp-contact').innerHTML = '<div class="hm-grid2">' + pair('What he hits', [['Ground balls', 'gb_pct'], ['Line drives', 'ld_pct'], ['Fly balls', 'fb_pct'], ['Popups', 'pu_pct']].map(([l, k]) => [l, S[k], U[k], S.bip]), 'pct', 'balls in play') +
      pair('How hard', [['Hard', 'hard_pct'], ['Soft', 'soft_pct']].map(([l, k]) => [l, S[k], U[k], S.graded]), 'pct', 'graded') + '</div>' +
      '<h3 class="dd-foldh">What each kind turned into</h3>' + table(d.batted.map((r) => Object.assign({ _u: by(T.batted, r.label).avg }, r)), [['label', 'Batted ball'], ['bip', 'How many', 'int'], ['share', 'Share', 'pct'], ['h', 'H', 'int'], ['avg', 'AVG', 'avg', 'bip'], ['_u', 'Lineup AVG', 'avg'], ['slg', 'SLG', 'avg', 'bip'], ['hard_pct', 'Hard-hit %', 'pct', 'graded']]) +
      '<h3 class="dd-foldh">Contact by pitch</h3>' + table(d.contact, [['label', 'Off of'], ['bip', 'Balls in play', 'int'], ['gb_pct', 'GB %', 'pct', 'bip'], ['ld_pct', 'LD %', 'pct', 'bip'], ['fb_pct', 'FB %', 'pct', 'bip'], ['pu_pct', 'Popup %', 'pct', 'bip'], ['graded', 'Graded', 'int'], ['hard_pct', 'Hard-hit %', 'pct', 'graded'], ['soft_pct', 'Soft-hit %', 'pct', 'graded']]) +
      '<p class="hm-sub">Hardness is Synergy\'s hard / medium / soft grade. There is no exit velocity, and about 38% of balls in play have no grade.</p>';

    // counts
    const W = d.two, WT = T.two;
    $('.dp-counts').innerHTML = '<div class="hm-tiles">' + tile('Two-strike at-bats', W.reached, F(W.k_pct, 'pct') + ' ended in a K · lineup ' + F(WT.k_pct, 'pct'), 'two_k_pct') + tile('Strikeouts looking', W.looking + ' of ' + S.k, 'Lineup ' + F(WT.looking_pct, 'pct')) +
      tile('Chase % at two strikes', F(W.chase_pct, 'pct'), 'Lineup ' + F(WT.chase_pct, 'pct') + ' · ' + W.oz + ' pitches', 'chase_pct') + tile('Whiff % at two strikes', F(W.whiff_pct, 'pct'), 'Lineup ' + F(WT.whiff_pct, 'pct') + ' · ' + W.swing + ' swings', 'whiff_pct') + '</div>' +
      '<h3 class="dd-foldh">How the at-bat went</h3>' + table(d.flow.map((r) => Object.assign({ _u: by(T.flow, r.label).woba }, r)), [['label', 'At-bats where he…'], ['pa', 'PA', 'int'], ['avg', 'AVG', 'avg', 'ab'], ['obp', 'OBP', 'avg', 'pa'], ['slg', 'SLG', 'avg', 'ab'], ['woba', 'wOBA', 'avg', 'pa'], ['_u', 'Lineup wOBA', 'avg'], ['k_pct', 'K %', 'pct', 'pa'], ['bb_pct', 'BB %', 'pct', 'pa']]) +
      '<h3 class="dd-foldh">Every count</h3><p class="hm-sub">Swings and misses are on every pitch in that count. AVG and SLG are for at-bats that ended there.</p>' + table(d.counts, [['label', 'Count'], ['pitches', 'Pitches', 'int'], ['swing_pct', 'Swing %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct', 'swing'], ['chase_pct', 'Chase %', 'pct', 'oz'], ['pa', 'Ended here', 'int'], ['h', 'H', 'int'], ['avg', 'AVG', 'avg', 'ab'], ['slg', 'SLG', 'avg', 'ab'], ['bb', 'BB', 'int'], ['k', 'K', 'int'], ['per100', 'Runs / 100', 'runs', 'pitches']]);

    // hand
    const line = [['label', ''], ['pa', 'PA', 'int'], ['avg', 'AVG', 'avg', 'ab'], ['obp', 'OBP', 'avg', 'pa'], ['slg', 'SLG', 'avg', 'ab'], ['woba', 'wOBA', 'avg', 'pa'], ['_u', 'Lineup wOBA', 'avg'], ['k_pct', 'K %', 'pct', 'pa'], ['bb_pct', 'BB %', 'pct', 'pa'], ['whiff_pct', 'Whiff %', 'pct', 'swing'], ['chase_pct', 'Chase %', 'pct', 'oz']];
    $('.dp-hand').innerHTML = table(T2(d.hand, T.hand, 'woba'), [['label', 'Pitchers']].concat(line.slice(1))) + '<div class="hm-grid2">' + pair('wOBA', d.hand.map((r, i) => [r.label, r.woba, T.hand[i].woba, r.pa]), 'avg', 'PA') + pair('Whiff %', d.hand.map((r, i) => [r.label, r.whiff_pct, T.hand[i].whiff_pct, r.swing]), 'pct', 'swings') + '</div>' +
      '<h3 class="dd-foldh">By pitch</h3>' + table(d.handmix.filter((r) => r.pitches), [['label', 'Pitch'], ['pitches', 'Seen', 'int'], ['swing_pct', 'Swing %', 'pct', 'pitches'], ['whiff_pct', 'Whiff %', 'pct', 'swing'], ['chase_pct', 'Chase %', 'pct', 'oz'], ['ab', 'AB', 'int'], ['avg', 'AVG', 'avg', 'ab'], ['slg', 'SLG', 'avg', 'ab']]);

    // situations
    $('.dp-sit').innerHTML = table(T2(d.situations, T.situations, 'woba').filter((r) => r.pa), [['label', 'Situation']].concat(line.slice(1))) +
      '<h3 class="dd-foldh">His 1st, 2nd and 3rd time up</h3>' + table(T2(d.ups, T.ups, 'woba').filter((r) => r.pa), [['label', 'In the game']].concat(line.slice(1))) +
      '<h3 class="dd-foldh">Seeing the same pitcher again</h3>' + table(T2(d.same, T.same, 'woba').filter((r) => r.pa), [['label', 'Same game']].concat(line.slice(1))) + '<p class="hm-sub">One season is a small sample for any situation. Greyed numbers rest on fewer than 30.</p>';

    // season
    const Rl = d.roll || []; let chart = '';
    if (Rl.length >= 10) {
      const phone = innerWidth <= 640, w = phone ? 420 : 820, H = 190, L0 = 46, x = (i) => L0 + i * (w - L0 - 12) / (Rl.length - 1), vs = Rl.map((r) => r.woba).concat(B.h_woba), lo = Math.min(...vs) - .03, hi = Math.max(...vs) + .03, y = (v) => 10 + (hi - v) / (hi - lo) * (H - 38), md = (s) => (+s.slice(5, 7)) + '/' + (+s.slice(8));
      chart = '<div class="hm-card"><h4>Last 40 plate appearances, as the season went <span class="hm-cap">wOBA</span></h4><svg class="hd-roll" viewBox="0 0 ' + w + ' ' + H + '" role="img" aria-label="Rolling 40 plate appearance wOBA"><line x1="' + L0 + '" x2="' + (w - 12) + '" y1="' + y(B.h_woba) + '" y2="' + y(B.h_woba) + '" class="avg"/><text x="' + (w - 12) + '" y="' + (y(B.h_woba) - 6) + '" text-anchor="end">NAIA ' + F(B.h_woba, 'avg') + '</text>' +
        [hi - .03, lo + .03].map((v) => '<text x="' + (L0 - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + F(v, 'avg') + '</text>').join('') + '<path d="' + Rl.map((r, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(r.woba).toFixed(1)).join('') + '"/><text x="' + L0 + '" y="' + (H - 4) + '">' + md(Rl[0].date) + '</text><text x="' + (w - 12) + '" y="' + (H - 4) + '" text-anchor="end">' + md(Rl[Rl.length - 1].date) + '</text></svg></div>';
    }
    $('.dp-games').innerHTML = chart + '<h3 class="dd-foldh">Month by month</h3>' + table(T2(d.months, T.months, 'woba'), [['label', 'Month']].concat(line.slice(1))) + '<h3 class="dd-foldh">Every game</h3>' +
      table(d.games.slice().reverse(), [[(r) => (+r.date.slice(5, 7)) + '/' + (+r.date.slice(8)), 'Date'], [(r) => SHORT[r.opp] || r.opp.replace(/ (College|University)$/, ''), 'Opponent'], ['pa', 'PA', 'int'], ['ab', 'AB', 'int'], ['h', 'H', 'int'], ['xbh', 'XBH', 'int'], ['hr', 'HR', 'int'], ['bb', 'BB', 'int'], ['hbp', 'HBP', 'int'], ['k', 'K', 'int'], ['pitches', 'Pitches', 'int']]) + '<p class="hm-sub">Charted games only. Synergy has ' + S.pa + ' of his ' + h.pa_off + ' official plate appearances.</p>';

    plan(d, T, h, fx);
  }

  function plan(d, T, h, fx) {
    const S = d.season, U = T.season, el = $('.dp-plan');
    const M = [['Strikeout rate', h.k_pct_off, B.h_k_pct, 'pct', 0, 'NAIA'], ['Walk rate', h.bb_pct_off, B.h_bb_pct, 'pct', 1, 'NAIA'], ['On-base %', h.obp_off, B.h_obp, 'avg', 1, 'NAIA'], ['Power (ISO)', h.iso_off, B.h_iso, 'avg', 1, 'NAIA'],
      ['Chase %', S.chase_pct, U.chase_pct, 'pct', 0, 'Lineup'], ['Contact % on strikes', S.z_contact_pct, U.z_contact_pct, 'pct', 1, 'Lineup'], ['Hard-hit %', S.hard_pct, U.hard_pct, 'pct', 1, 'Lineup'], ['K % once at two strikes', d.two.k_pct, T.two.k_pct, 'pct', 0, 'Lineup']];
    const rows = M.map(([l, v, a, f, hi, src]) => { const ok = v != null && (hi ? v >= a : v <= a); return '<tr' + (ok ? '' : ' class="on"') + '><td>' + (ok ? esc(l) : '<b>' + esc(l) + '</b>') + '</td><td class="n">' + F(v, f) + '</td><td class="n">' + (hi ? F(a, f) + '+' : '≤ ' + F(a, f)) + '</td><td>' + src + ' average</td><td class="dp-tr ' + (ok ? 'up' : 'dn') + '">' + (v == null ? '—' : ok ? 'There. Keep it.' : 'Get to average') + '</td></tr>'; }).join('');
    const dv = dash.data('h_dev'), tg = dv.status === 'ok' ? dv.data.filter((x) => x.hitter === h.label) : [], pj = dash.data('h_projection'), pr = pj.status === 'ok' ? pj.data.find((x) => x.hitter === h.hitter) : null;
    el.innerHTML = (h.group !== 'Returning' ? '<p class="hm-note">He left after 2026. This is kept for reference.</p>' : '') + (h.pa_off < B.min_pa ? '<p class="hm-note">Only ' + h.pa_off + ' plate appearances in 2026, so treat every target as a starting point. Fall and winter at-bats will tell more.</p>' : '') +
      (fx.bad.length ? '<h3 class="dd-foldh">Focus list</h3><ol class="dp-focus">' + fx.bad.slice(0, 3).map((b) => '<li><b>' + esc(b.t) + '.</b> ' + b.s + '</li>').join('') + '</ol>' : '') +
      '<h3 class="dd-foldh">Average to beat</h3><div class="hm-tw dp-tw"><table><thead><tr><th>Measure</th><th class="n">2026</th><th class="n">Target</th><th>Based on</th><th>Where he is</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (tg.length ? '<h3 class="dd-foldh">What would move his numbers most</h3><p class="hm-sub">The goal is the top third of the 2026 lineup. 10 wOBA points is .010. These are estimates for picking priorities.</p>' + table(tg, [['target', 'Target'], ['now', 'Now', 'n1'], ['goal', 'Goal', 'n1'], ['woba_pts', 'wOBA points', 'n1'], ['how', 'How']]) : '') +
      (pr && pr.pa >= 10 ? '<h3 class="dd-foldh">2027 projection</h3><div class="hm-tiles">' + tile('Projected wOBA', F(pr.woba_proj, 'avg'), 'Was ' + F(pr.woba_now, 'avg') + ' in 2026', 'proj') + tile('Projected K %', F(pr.k_proj, 'pct'), 'Was ' + F(pr.k_now, 'pct'), 'proj') + tile('Projected BB %', F(pr.bb_proj, 'pct'), 'Was ' + F(pr.bb_now, 'pct'), 'proj') + '</div><p class="hm-sub">Small samples are pulled hard toward the team average, so a cautious number is not a knock on him.</p>' : '') +
      '<p class="hm-sub">There are no fall 2026 hitting numbers in the Lab yet, so this plan rests on the 2026 season alone.</p>';
  }

  [...view.querySelectorAll('.lab-secs button')].forEach((b, i, all) => {   // next-section buttons
    const n = all[i + 1], go = document.createElement('button'); go.type = 'button'; go.className = 'dd-next'; go.textContent = n ? 'Next: ' + n.textContent + ' ›' : '‹ Back to Summary'; go.onclick = () => (n || all[0]).click();
    view.querySelector('.hm-sec[data-panel="' + b.dataset.p + '"]').appendChild(go);
  });
  view.addEventListener('change', (e) => { if (e.target.classList.contains('dp-pick')) dash.setParams({ hitter: e.target.value }); });
  const after = () => { render(); if (window.labSrc) window.labSrc.decorate(); };
  fetch('data/h_deep.json').then((r) => r.json()).then((j) => { D = j; window.labHDeep = j; after(); });
  dash.onData(render);
  new MutationObserver(after).observe(view, { attributes: true, attributeFilter: ['hidden'] });
})();
