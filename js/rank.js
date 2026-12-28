// ---------- Stat ranks: pick any stat, see Cleary, the WHAC, the whole NAIA, the playoff teams and the World Series teams (players and teams), Cleary highlighted
// Data: data/rank_2026.json and data/rank_2027.json (tools/build_rank.py)
(async function () {
  const $ = (s) => document.querySelector(s), esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const qs = new URLSearchParams(location.search);
  const st = { season: qs.get('season') === '2027' ? 2027 : 2026, stat: qs.get('stat') || '', mode: qs.get('mode') === 'teams' ? 'teams' : 'players', min: qs.get('min'), col: 0 };
  const get = (n) => fetch('data/' + n + '.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  let R, F;
  try { [R, F] = await Promise.all([get('rank_2026'), get('rank_2027')]); } catch (e) { $('#rkHead').innerHTML = '<p class="hm-sub">The rankings could not load. Check your connection and try again.</p>'; document.documentElement.classList.add('lab-ready'); return; }

  // ---- number formats
  const FM = { pct: (v) => v.toFixed(1) + '%', avg: (v) => v.toFixed(3).replace(/^(-?)0\./, '$1.'), n2: (v) => v.toFixed(2), n1: (v) => v.toFixed(1), int: (v) => Math.round(v).toLocaleString(), mph: (v) => v.toFixed(1), sgn: (v) => (v > 0 ? '+' : '') + v.toFixed(2), sg3: (v) => (v > 0 ? '+' : '') + v.toFixed(3).replace(/^(-?)0\./, '$1.'), ip: (v) => { const w = Math.floor(v + 1e-6), o = Math.round((v - w) * 3); return w.toLocaleString() + (o ? '.' + o : '.0'); } };
  const ord = (n) => n.toLocaleString() + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]);
  const d = (a, b, m) => (b > 0 ? (m || 1) * a / b : null);

  // ---- official stats: worked out the same way for a player, a team or a whole league
  const pB1 = (x) => x.h - x.d - x.t - x.hr, pDen = (x) => x.ab + x.bb + x.sf + x.hbp, tb = (x) => x.h + x.d + 2 * x.t + 3 * x.hr;
  const woba = (x) => d(0.69 * (x.bb - x.ibb) + 0.72 * x.hbp + 0.89 * pB1(x) + 1.27 * x.d + 1.62 * x.t + 2.1 * x.hr, pDen(x) - x.ibb);
  const obp = (x) => d(x.h + x.bb + x.hbp, pDen(x)), slg = (x) => d(tb(x), x.ab), era = (x) => d(9 * x.er, x.ip);
  const fip = (x) => (x.ip > 0 ? (13 * x.hr + 3 * (x.bb + x.hbp) - 2 * x.k) / x.ip + R.C : null);
  const P = [], H = [], T = [];
  const p = (g, id, label, fmt, hi, what, f, o) => P.push(Object.assign({ id: 'p.' + id, side: 'p', g, label, fmt, hi, what, f }, o));
  const h = (g, id, label, fmt, hi, what, f, o) => H.push(Object.assign({ id: 'h.' + id, side: 'h', g, label, fmt, hi, what, f }, o));
  const t = (g, id, label, fmt, hi, what, f, o) => T.push(Object.assign({ id: 't.' + id, side: 't', g, label, fmt, hi, what, f, teamOnly: 1 }, o));
  const CT = { count: 1 }, AB = (k, n) => ({ need: (x) => x[k] >= n, needTxt: n + '+ at-bats in that spot', vol: (x) => x[k] + ' AB' });
  let G = 'Run prevention';
  p(G, 'era', 'ERA', 'n2', 0, 'Earned runs allowed per 9 innings.', era);
  p(G, 'fip', 'FIP', 'n2', 0, 'What his ERA should look like from strikeouts, walks, hit batters and home runs alone.', fip);
  p(G, 'eraplus', 'ERA+', 'int', 1, 'ERA against the NAIA average. 100 is average, 120 is 20% better.', (x) => (x.er > 0 ? 100 * LG.p.era / era(x) : null));
  p(G, 'ra9', 'Runs allowed / 9', 'n2', 0, 'All runs allowed per 9 innings, earned or not.', (x) => d(9 * x.r, x.ip));
  p(G, 'whip', 'WHIP', 'n2', 0, 'Walks and hits per inning.', (x) => d(x.bb + x.h, x.ip));
  p(G, 'lob', 'Strand rate', 'pct', 1, 'How many of the runners he put on did not score.', (x) => { const b = x.h + x.bb + x.hbp; return d(b - x.r, b - 1.4 * x.hr, 100); });
  G = 'Strikeouts and control';
  p(G, 'k_pct', 'K %', 'pct', 1, 'Strikeouts per batter faced.', (x) => d(x.k, x.bf, 100));
  p(G, 'bb_pct', 'BB %', 'pct', 0, 'Walks per batter faced.', (x) => d(x.bb, x.bf, 100));
  p(G, 'kbb_pct', 'K − BB %', 'pct', 1, 'Strikeout rate minus walk rate.', (x) => d(x.k - x.bb, x.bf, 100));
  p(G, 'kbb', 'K / BB', 'n2', 1, 'Strikeouts for every walk.', (x) => (x.bb ? x.k / x.bb : x.k));
  p(G, 'hbp_pct', 'HBP %', 'pct', 0, 'Hit batters per batter faced.', (x) => d(x.hbp, x.bf, 100));
  p(G, 'fp_pct', 'Walk + HBP %', 'pct', 0, 'Free passes per batter faced.', (x) => d(x.bb + x.hbp, x.bf, 100));
  p(G, 'k9', 'K / 9', 'n1', 1, 'Strikeouts per 9 innings.', (x) => d(9 * x.k, x.ip));
  p(G, 'bb9', 'BB / 9', 'n1', 0, 'Walks per 9 innings.', (x) => d(9 * x.bb, x.ip));
  p(G, 'klook', 'Strikeouts looking', 'pct', 1, 'Share of his strikeouts that were called.', (x) => d(x.kl, x.k, 100), { need: (x) => x.k >= 10, needTxt: '10+ strikeouts', vol: (x) => x.k + ' K' });
  p(G, 'wp9', 'Wild pitches / 9', 'n2', 0, 'Wild pitches per 9 innings.', (x) => d(9 * x.wp, x.ip));
  G = 'Contact allowed';
  p(G, 'avg', 'Opponent AVG', 'avg', 0, 'Batting average against him.', (x) => d(x.h, x.ab));
  p(G, 'obp', 'Opponent OBP', 'avg', 0, 'On-base percentage against him.', obp);
  p(G, 'slg', 'Opponent SLG', 'avg', 0, 'Slugging percentage against him.', slg);
  p(G, 'ops', 'Opponent OPS', 'avg', 0, 'On-base plus slugging against him.', (x) => (x.ab ? obp(x) + slg(x) : null));
  p(G, 'woba', 'wOBA allowed', 'avg', 0, 'Every way of reaching base, weighted by how much it is worth.', woba);
  p(G, 'babip', 'BABIP', 'avg', 0, 'Average on balls in play. Part defense, part luck.', (x) => d(x.h - x.hr, x.ab - x.k - x.hr + x.sf));
  p(G, 'hr_pct', 'HR %', 'pct', 0, 'Home runs per batter faced.', (x) => d(x.hr, x.bf, 100));
  p(G, 'hr9', 'HR / 9', 'n2', 0, 'Home runs per 9 innings.', (x) => d(9 * x.hr, x.ip));
  p(G, 'h9', 'Hits / 9', 'n1', 0, 'Hits allowed per 9 innings.', (x) => d(9 * x.h, x.ip));
  p(G, 'gofo', 'Ground outs / fly outs', 'n2', 1, 'Over 1 means more outs on the ground than in the air.', (x) => d(x.go, x.fo), { need: (x) => x.go + x.fo >= 20, needTxt: '20+ outs in play', vol: (x) => (x.go + x.fo) + ' outs' });
  G = 'Situations';
  p(G, 'vl', 'AVG vs lefties', 'avg', 0, 'Batting average by left-handed hitters.', (x) => d(x.lh, x.la), AB('la', 15));
  p(G, 'vr', 'AVG vs righties', 'avg', 0, 'Batting average by right-handed hitters.', (x) => d(x.rh, x.ra), AB('ra', 30));
  p(G, 'on', 'AVG with runners on', 'avg', 0, 'Batting average against him with someone on base.', (x) => d(x.onh, x.ona), AB('ona', 25));
  p(G, 'o2', 'AVG with two outs', 'avg', 0, 'Batting average against him with two outs.', (x) => d(x.o2h, x.o2a), AB('o2a', 20));
  p(G, 'lead', 'Leadoff man on', 'pct', 0, 'How often the first hitter of an inning reached.', (x) => d(x.ldh, x.lda, 100), { need: (x) => x.lda >= 15, needTxt: '15+ innings started', vol: (x) => x.lda + ' leadoff' });
  G = 'Workload and totals';
  p(G, 'pip', 'Pitches / inning', 'n1', 0, 'Pitches per inning. Leaves out anyone without a pitch count.', (x) => (x.np > x.bf * 2.4 ? d(x.np, x.ip) : null), { noTeam: 1 });
  p(G, 'ip', 'Innings', 'ip', 1, 'Innings pitched.', (x) => x.ip, CT);
  p(G, 'k', 'Strikeouts', 'int', 1, 'Total strikeouts.', (x) => x.k, CT);
  p(G, 'w', 'Wins', 'int', 1, 'Pitching wins.', (x) => x.w, CT);
  p(G, 'sv', 'Saves', 'int', 1, 'Saves.', (x) => x.sv, CT);
  p(G, 'gp', 'Appearances', 'int', 1, 'Games pitched in.', (x) => x.gp, { count: 1, noTeam: 1 });
  p(G, 'gs', 'Starts', 'int', 1, 'Games started.', (x) => x.gs, { count: 1, noTeam: 1 });
  p(G, 'cg', 'Complete games', 'int', 1, 'Complete games.', (x) => x.cg, CT);
  p(G, 'sho', 'Shutouts', 'int', 1, 'Shutouts.', (x) => x.sho, CT);

  G = 'Overall';
  h(G, 'avg', 'AVG', 'avg', 1, 'Batting average.', (x) => d(x.h, x.ab));
  h(G, 'obp', 'OBP', 'avg', 1, 'On-base percentage.', obp);
  h(G, 'slg', 'SLG', 'avg', 1, 'Slugging percentage.', slg);
  h(G, 'ops', 'OPS', 'avg', 1, 'On-base plus slugging.', (x) => (x.ab ? obp(x) + slg(x) : null));
  h(G, 'opsplus', 'OPS+', 'int', 1, 'OPS against the NAIA average. 100 is average.', (x) => (x.ab ? 100 * (obp(x) / LG.h.obp + slg(x) / LG.h.slg - 1) : null));
  h(G, 'woba', 'wOBA', 'avg', 1, 'Every way of reaching base, weighted by how much it is worth.', woba);
  h(G, 'babip', 'BABIP', 'avg', 1, 'Average on balls in play. Part skill, part luck.', (x) => d(x.h - x.hr, x.ab - x.k - x.hr + x.sf));
  G = 'Plate discipline';
  h(G, 'k_pct', 'K %', 'pct', 0, 'Strikeouts per plate appearance.', (x) => d(x.k, x.pa, 100));
  h(G, 'bb_pct', 'BB %', 'pct', 1, 'Walks per plate appearance.', (x) => d(x.bb, x.pa, 100));
  h(G, 'bbk', 'BB / K', 'n2', 1, 'Walks for every strikeout.', (x) => (x.k ? x.bb / x.k : x.bb));
  h(G, 'hbp_pct', 'HBP %', 'pct', 1, 'Times hit per plate appearance.', (x) => d(x.hbp, x.pa, 100));
  h(G, 'klook', 'Strikeouts looking', 'pct', 0, 'Share of his strikeouts that were called.', (x) => d(x.kl, x.k, 100), { need: (x) => x.k >= 10, needTxt: '10+ strikeouts', vol: (x) => x.k + ' K' });
  G = 'Power';
  h(G, 'iso', 'ISO', 'avg', 1, 'Slugging minus average: extra-base power.', (x) => (x.ab ? slg(x) - x.h / x.ab : null));
  h(G, 'hr_pct', 'HR %', 'pct', 1, 'Home runs per plate appearance.', (x) => d(x.hr, x.pa, 100));
  h(G, 'xbh_pct', 'Extra-base hit %', 'pct', 1, 'Doubles, triples and homers per plate appearance.', (x) => d(x.d + x.t + x.hr, x.pa, 100));
  h(G, 'gofo', 'Ground outs / fly outs', 'n2', 0, 'Under 1 means more outs in the air than on the ground.', (x) => d(x.go, x.fo), { need: (x) => x.go + x.fo >= 25, needTxt: '25+ outs in play', vol: (x) => (x.go + x.fo) + ' outs' });
  G = 'Situations';
  h(G, 'vl', 'AVG vs lefties', 'avg', 1, 'Batting average against left-handed pitchers.', (x) => d(x.lh, x.la), AB('la', 15));
  h(G, 'vr', 'AVG vs righties', 'avg', 1, 'Batting average against right-handed pitchers.', (x) => d(x.rh, x.ra), AB('ra', 40));
  h(G, 'on', 'AVG with runners on', 'avg', 1, 'Batting average with someone on base.', (x) => d(x.onh, x.ona), AB('ona', 25));
  h(G, 'risp', 'AVG with runners in scoring position', 'avg', 1, 'Batting average with a runner on second or third.', (x) => d(x.sph, x.spa), AB('spa', 20));
  h(G, 'o2', 'AVG with two outs', 'avg', 1, 'Batting average with two outs.', (x) => d(x.o2h, x.o2a), AB('o2a', 20));
  h(G, 'load', 'AVG with bases loaded', 'avg', 1, 'Batting average with the bases loaded. Tiny samples.', (x) => d(x.blh, x.bla), AB('bla', 5));
  h(G, 'r3', 'Runner in from third', 'pct', 1, 'How often he scored a runner from third with fewer than two outs.', (x) => d(x.r3, x.r3o, 100), { need: (x) => x.r3o >= 8, needTxt: '8+ chances', vol: (x) => x.r3o + ' chances' });
  h(G, 'adv', 'Advances the runner', 'pct', 1, 'How often he moved a runner up when he had the chance.', (x) => d(x.adv, x.advo, 100), { need: (x) => x.advo >= 25, needTxt: '25+ chances', vol: (x) => x.advo + ' chances' });
  h(G, 'lead', 'Reaches leading off an inning', 'pct', 1, 'How often he got on as the first hitter of an inning.', (x) => d(x.ldh, x.lda, 100), { need: (x) => x.lda >= 10, needTxt: '10+ times leading off', vol: (x) => x.lda + ' times' });
  G = 'Speed';
  h(G, 'sb', 'Stolen bases', 'int', 1, 'Total stolen bases.', (x) => x.sb, CT);
  h(G, 'sb_g', 'Steals / game', 'n2', 1, 'Stolen bases per game played.', (x) => d(x.sb, x.gp));
  h(G, 'sb_pct', 'Steal success', 'pct', 1, 'Share of steal attempts that worked.', (x) => d(x.sb, x.sb + x.cs, 100), { need: (x) => x.sb + x.cs >= 6, needTxt: '6+ attempts', vol: (x) => (x.sb + x.cs) + ' tries' });
  G = 'Totals';
  [['h', 'Hits', (x) => x.h], ['d', 'Doubles', (x) => x.d], ['t', 'Triples', (x) => x.t], ['hr', 'Home runs', (x) => x.hr], ['xbh', 'Extra-base hits', (x) => x.d + x.t + x.hr], ['tb', 'Total bases', tb], ['r', 'Runs', (x) => x.r], ['rbi', 'RBI', (x) => x.rbi], ['r2o', 'Two-out RBI', (x) => x.r2o], ['bb', 'Walks', (x) => x.bb], ['sh', 'Sacrifice bunts', (x) => x.sh]].forEach(([k, l, f]) => h('Totals', k, l, 'int', 1, 'Total for the season.', f, CT));
  G = 'Fielding';
  h(G, 'fpct', 'Fielding %', 'avg', 1, 'Chances handled without an error.', (x) => d(x.po + x.a, x.po + x.a + x.e), { need: (x) => x.po + x.a + x.e >= 40, needTxt: '40+ chances', vol: (x) => (x.po + x.a + x.e) + ' chances' });
  h(G, 'e', 'Errors', 'int', 0, 'Total errors. Fewest first, among players with 100+ chances.', (x) => x.e, { need: (x) => x.po + x.a + x.e >= 100, needTxt: '100+ chances', vol: (x) => (x.po + x.a + x.e) + ' chances' });
  h(G, 'a', 'Assists', 'int', 1, 'Total assists.', (x) => x.a, CT);

  G = 'Team strength';
  t(G, 'bat', 'Opponent index (hitting)', 'int', 1, 'How strong a lineup is: its season wOBA against the NAIA average. 100 is average. This is the index used to adjust for who a pitcher faced.', (x) => (x.h.ab ? 100 * woba(x.h) / LG.h.woba : null));
  t(G, 'arm', 'Opponent index (pitching)', 'int', 1, 'How strong a staff is: NAIA average wOBA against its wOBA allowed. 100 is average, higher is a tougher staff.', (x) => (x.p.ab ? 100 * LG.p.woba / woba(x.p) : null));
  t(G, 'win', 'Win %', 'avg', 1, 'Wins over games decided, from pitching decisions.', (x) => d(x.p.w, x.p.w + x.p.l), { vol: (x) => x.p.w + '-' + x.p.l });
  t(G, 'diff', 'Run difference / game', 'sgn', 1, 'Runs scored minus runs allowed, per game.', (x) => d(x.h.r - x.p.r, x.h.gp));
  t(G, 'pyth', 'Expected win %', 'avg', 1, 'The win % a team should have from its runs scored and allowed.', (x) => { const a = Math.pow(x.h.r, 1.83), b = Math.pow(x.p.r, 1.83); return d(a, a + b); });
  t(G, 'rg', 'Runs scored / game', 'n2', 1, 'Runs scored per game.', (x) => d(x.h.r, x.h.gp));
  t(G, 'rag', 'Runs allowed / game', 'n2', 0, 'Runs allowed per game.', (x) => d(x.p.r, x.p.gp));
  G = 'Team defense';
  t(G, 'eg', 'Errors / game', 'n2', 0, 'Errors per game.', (x) => d(x.h.e, x.h.gp));
  t(G, 'dpg', 'Double plays / game', 'n2', 1, 'Double plays turned per game.', (x) => d(x.h.dp, x.h.gp));
  t(G, 'pbg', 'Passed balls / game', 'n2', 0, 'Passed balls per game.', (x) => d(x.h.pb, x.h.gp));
  t(G, 'hrg', 'Home runs / game', 'n2', 1, 'Home runs hit per game.', (x) => d(x.h.hr, x.h.gp));
  t(G, 'fpg', 'Free passes allowed / game', 'n2', 0, 'Walks and hit batters allowed per game.', (x) => d(x.p.bb + x.p.hbp, x.p.gp));

  // ---- Synergy stats: tracked for Cleary only
  const SY = [];
  const s = (side, g, k, label, fmt, hi, what, u, opp) => SY.push({ id: 's' + side + '.' + k, side, k, g: g, label, fmt, hi, what, u, syn: 1, opp });
  G = 'Synergy: stuff and strikes';
  [['fb_velo', 'Fastball velo', 'mph', 1, 'Average fastball in games.', '', 'op'], ['fb_max', 'Fastball max', 'mph', 1, 'Hardest fastball in a game.', ''], ['strike_pct', 'Strike %', 'pct', 1, 'Strikes per pitch.'], ['fps_pct', 'First-pitch strike %', 'pct', 1, 'First pitches that were strikes.', 'first pitches'],
    ['won11_pct', '1-1 pitch won', 'pct', 1, '1-1 pitches that became a strike or an out.', '1-1 counts'], ['won01_pct', '0-1 to 0-2 %', 'pct', 1, '0-1 pitches that made it 0-2. A strike not put in play.', '0-1 pitches'], ['whiff_pct', 'Whiff %', 'pct', 1, 'Swings that missed.', 'swings', 'op'], ['csw_pct', 'CSW %', 'pct', 1, 'Called strikes plus whiffs per pitch.'], ['swstr_pct', 'Swinging strike %', 'pct', 1, 'Whiffs per pitch.'],
    ['putaway_pct', 'Putaway %', 'pct', 1, 'Two-strike pitches that finished a strikeout.', 'two-strike pitches'], ['zone_pct', 'Zone %', 'pct', 1, 'Pitches in the strike zone.', '', 'op'], ['heart_pct', 'Heart of the zone %', 'pct', 0, 'Pitches right down the middle.'],
    ['o_swing_pct', 'Chase %', 'pct', 1, 'Pitches off the plate that hitters swung at.', '', 'op'], ['z_contact_pct', 'Zone contact %', 'pct', 0, 'Swings in the zone that made contact.'], ['guess_pct', 'Predictability', 'pct', 0, 'How often a hitter could guess the pitch type from the count.']]
    .forEach(([k, l, f, hi, w, u, o]) => s('p', G, k, l, f, hi, w, u || 'pitches', o));
  G = 'Synergy: contact and value';
  [['gb_pct', 'Ground-ball %', 'pct', 1, 'Balls in play on the ground, bunts left out.', 'balls in play'], ['ld_pct', 'Line-drive %', 'pct', 0, 'Balls in play hit on a line.', 'balls in play'], ['air_pct', 'Fly-ball %', 'pct', 0, 'Balls in play in the air.', 'balls in play'],
    ['rv100', 'Runs saved / 100 pitches', 'sgn', 1, 'Runs saved per 100 pitches from counts and results.', 'pitches'], ['opp_index', 'Strength of hitters faced', 'int', 1, 'Average opponent index of the lineups he faced. 100 is an average NAIA lineup.', 'batters'], ['woba_adj', 'wOBA allowed, adjusted for opponents', 'avg', 0, 'wOBA allowed after adjusting for the lineups he faced.', 'batters'],
    ['woba_high', 'High-pressure wOBA', 'avg', 0, 'wOBA allowed in close and late at-bats: the 7th inning or later with his team down 1 to up 2, or the 5th or later when tied, or ahead with the tying run on base or at the plate.', 'batters'], ['tto_pen', 'Second-look penalty', 'sg3', 0, 'How much better hitters got the second time they saw him that day.', 'second looks'], ['fip_proj', '2027 projected FIP', 'n2', 0, 'Projection from 2026, pulled toward average for small samples.', 'batters']]
    .forEach(([k, l, f, hi, w, u]) => s('p', G, k, l, f, hi, w, u));
  ['Fastball', 'Slider', 'Curveball', 'Changeup', 'Cutter'].forEach((pt) => [['velo', 'velo', 'mph', 1, 'Average speed.'], ['vmax', 'max velo', 'mph', 1, 'Hardest one.'], ['usage_pct', 'usage', 'pct', 1, 'Share of his pitches.'], ['strike_pct', 'strike %', 'pct', 1, 'Strikes per pitch.'], ['whiff_pct', 'whiff %', 'pct', 1, 'Swings that missed.'], ['csw_pct', 'CSW %', 'pct', 1, 'Called strikes plus whiffs per pitch.'], ['avg', 'opponent AVG', 'avg', 0, 'Batting average when the at-bat ended on it.']]
    .forEach(([k, l, f, hi, w]) => s('p', 'Synergy: ' + pt.toLowerCase(), pt + '.' + k, pt + ' ' + l, f, hi, w + ' Pitch types are Synergy’s tags.', pt.toLowerCase() + 's')));
  G = 'Synergy: swing decisions';
  [['chase_pct', 'Chase %', 0, 'Pitches off the plate he swung at.', 'located pitches', 'oh'], ['z_swing_pct', 'Zone swing %', 1, 'Strikes he swung at.', 'located pitches', 'oh'], ['swing_pct', 'Swing %', 1, 'Pitches he swung at.', 'pitches'], ['fp_swing_pct', 'First-pitch swing %', 1, 'First pitches he swung at.', 'at-bats'], ['zone_pct', 'Zone % seen', 1, 'Pitches he saw in the zone.', 'located pitches'], ['called_pct', 'Called strike %', 0, 'Pitches taken for a strike.', 'pitches'], ['two_k_pct', 'Strikeout % with two strikes', 0, 'At-bats that reached two strikes and ended in a strikeout.', 'two-strike at-bats']]
    .forEach(([k, l, hi, w, u, o]) => s('h', G, k, l, 'pct', hi, w, u, o));
  s('h', G, 'p_per_pa', 'Pitches / plate appearance', 'n2', 1, 'How many pitches he makes them throw.', 'at-bats');
  G = 'Synergy: bat to ball';
  [['whiff_pct', 'Whiff %', 0, 'Swings that missed.', 'pitches', 'oh'], ['contact_pct', 'Contact %', 1, 'Swings that made contact.', 'pitches'], ['swstr_pct', 'Swinging strike %', 0, 'Whiffs per pitch.', 'pitches'], ['z_contact_pct', 'Zone contact %', 1, 'Contact on swings in the zone.', 'located pitches'], ['o_contact_pct', 'Chase contact %', 1, 'Contact on swings off the plate.', 'located pitches'], ['whiff_fb', 'Whiff % vs fastballs', 0, 'Swings at fastballs that missed.', 'fastballs', 'oh'], ['whiff_brk', 'Whiff % vs breaking balls', 0, 'Swings at breaking balls that missed.', 'breaking balls', 'oh'], ['whiff_ch', 'Whiff % vs changeups', 0, 'Swings at changeups that missed.', 'changeups']]
    .forEach(([k, l, hi, w, u, o]) => s('h', G, k, l, 'pct', hi, w, u, o));
  G = 'Synergy: batted balls';
  [['hard_pct', 'Hard-hit %', 1, 'Graded balls in play that were hit hard.', 'graded balls'], ['soft_pct', 'Soft contact %', 0, 'Graded balls in play that were hit softly.', 'graded balls'], ['ld_pct', 'Line-drive %', 1, 'Balls in play on a line.', 'balls in play'], ['gb_pct', 'Ground-ball %', 0, 'Balls in play on the ground.', 'balls in play'], ['fb_pct', 'Fly-ball %', 1, 'Balls in play in the air.', 'balls in play'], ['pu_pct', 'Popup %', 0, 'Balls popped up.', 'balls in play'], ['pull_pct', 'Pull %', 1, 'Balls hit to his pull side.', 'charted balls'], ['cent_pct', 'Up the middle %', 1, 'Balls hit up the middle.', 'charted balls'], ['oppo_pct', 'Opposite field %', 1, 'Balls hit the other way.', 'charted balls']]
    .forEach(([k, l, hi, w, u]) => s('h', G, k, l, 'pct', hi, w, u));

  // ---- 2027: fall numbers for now
  const FL = [];
  const f = (g, k, label, fmt, hi, what, u) => FL.push({ id: 'f.' + k, k, g, side: 'p', label, fmt, hi, what, u, fall: 1 });
  G = 'Fall 2026';
  [['fb_avg', 'Fastball velo', 'mph', 1, 'Average fastball in fall games.', 'pitches'], ['fb_max', 'Fastball max', 'mph', 1, 'Hardest fastball in fall games.', 'pitches'], ['pen_fb_avg', 'Bullpen fastball velo', 'mph', 1, 'Average fastball in fall bullpens.', 'pitches'], ['strike_pct', 'Strike %', 'pct', 1, 'Strikes per pitch.', 'pitches'], ['fps_pct', 'First-pitch strike %', 'pct', 1, 'First pitches that were strikes.', 'first pitches'], ['csw_pct', 'CSW %', 'pct', 1, 'Called strikes plus whiffs per pitch.', 'pitches'], ['oneone', '1-1 pitch won', 'pct', 1, '1-1 pitches thrown for a strike.', '1-1 counts'],
    ['k', 'Strikeouts', 'int', 1, 'Fall strikeouts.', 'pitches'], ['bb', 'Walks', 'int', 0, 'Fall walks. Fewest first.', 'pitches'], ['k_bb', 'K / BB', 'n2', 1, 'Strikeouts for every walk.', 'pitches'], ['baa', 'Opponent AVG', 'avg', 0, 'Batting average against him in the fall.', 'at-bats'], ['lh_baa', 'AVG vs lefties', 'avg', 0, 'Batting average by left-handed hitters.', 'at-bats'], ['rh_baa', 'AVG vs righties', 'avg', 0, 'Batting average by right-handed hitters.', 'at-bats'], ['pen_pct', 'Bullpen execution %', 'pct', 1, 'Bullpen pitches that hit the target, from the bullpen charts.', 'pitches'], ['pitches', 'Game pitches charted', 'int', 1, 'Fall game pitches in your charts. Strike %, CSW % and K come from these.', ''], ['rap', 'Rapsodo pitches', 'int', 1, 'Every fall pitch Rapsodo tracked, games and bullpens. Speed, spin and movement come from these.', '']].forEach((a) => f(G, ...a));
  [['FB', 'Fastball'], ['SNK', 'Sinker'], ['CT', 'Cutter'], ['SL', 'Slider'], ['CB', 'Curveball'], ['CH', 'Changeup'], ['SPL', 'Splitter']].forEach(([k, n]) => [['game_velo', 'velo', 'mph', 1, 'Average speed in fall games.'], ['avg_spin', 'spin', 'int', 1, 'Average spin rate, rpm.'], ['ivb', 'vertical break', 'n1', 1, 'Induced vertical break, inches. More is ride, less is drop.'], ['hb', 'horizontal break', 'n1', 1, 'Horizontal break, inches. The sign shows the direction.'], ['spin_eff', 'spin efficiency', 'int', 1, 'Share of the spin that moves the ball, %.'], ['rel_h', 'release height', 'n1', 1, 'Release height, feet.'], ['use', 'usage in games', 'pct', 1, 'Share of his fall game pitches on Rapsodo.']]
    .forEach(([a, l, fm, hi, w]) => f('Fall Rapsodo: ' + n.toLowerCase(), k + '.' + a, n + ' ' + l, fm, hi, w, 'pitches')));
  const has = (list, k) => list.some((x) => x.v[k]);
  const FALL = FL.filter((x) => has(F.fall, x.k)), SYN = SY.filter((x) => has(R.syn[x.side], x.k));

  // ---- unpack the lines
  const mk = (keys, a, o) => { const r = {}; for (let i = 0; i < keys.length; i++) r[keys[i]] = a[i + o]; return r; };
  const add = (L) => { const z = {}; L.forEach((r) => { for (const k in r) z[k] = (z[k] || 0) + (+r[k] || 0); }); return z; };
  const unpack = (R) => {
    const teams = R.teams.map((x) => ({ n: x.n, c: x.c, w: x.w, o: x.o, u: x.u, po: x.po || 0, ws: x.ws || 0, h: mk(R.hf, x.h, 0), p: mk(R.pf, x.p, 0) }));
    const ppl = { h: R.h.map((a) => ({ n: a[0], t: teams[a[1]], y: a[2], x: mk(R.hf, a, 3) })), p: R.p.map((a) => ({ n: a[0], t: teams[a[1]], y: a[2], x: mk(R.pf, a, 3) })) };
    const all = { h: add(ppl.h.map((r) => r.x)), p: add(ppl.p.map((r) => r.x)) }, wh = { h: add(ppl.h.filter((r) => r.t.w).map((r) => r.x)), p: add(ppl.p.filter((r) => r.t.w).map((r) => r.x)) };
    const LG = { h: { obp: obp(all.h), slg: slg(all.h), woba: woba(all.h) }, p: { era: era(all.p), woba: woba(all.p) } };
    return { R, teams, ppl, all, wh, LG };
  };
  // each season has its own league: 2026 is complete, 2027 fills in from the weekly update (F.live)
  let teams, ppl, all, wh, LG;
  const CTX = { 2026: unpack(R) }, LIVE = F.live && F.live.teams.length ? F.live : null; if (LIVE) CTX[2027] = unpack(LIVE);
  const use = (y) => { ({ R, teams, ppl, all, wh, LG } = CTX[y] || CTX[2026]); }; use(2026);

  const STATS = { 2026: [...P, ...H, ...T, ...SYN], 2027: LIVE ? [...P, ...H, ...T, ...FALL] : FALL };
  const SIDE = { p: 'Pitching', h: 'Hitting', t: 'Team' };
  const MIN = { p: [['0', 'Everyone'], ['10', '10 IP'], ['20', '20 IP'], ['52', '52 IP (official)']], h: [['0', 'Everyone'], ['30', '30 PA'], ['60', '60 PA'], ['140', '140 PA (regulars)']] }, DEF = { p: '20', h: '60' };
  // early in 2027 nobody has 20 innings, so the minimums start low and grow with the games played
  const played = LIVE ? Math.max(...CTX[2027].teams.filter((x) => x.w || x.u).map((x) => x.h.gp || 0), 0) : 0, MIN27 = { p: [['0', 'Everyone'], ['3', '3 IP'], ['10', '10 IP'], ['20', '20 IP']], h: [['0', 'Everyone'], ['10', '10 PA'], ['30', '30 PA'], ['60', '60 PA']] }, DEF27 = played < 12 ? { p: '3', h: '10' } : played < 30 ? { p: '10', h: '30' } : DEF;
  const mins = () => (st.season === 2027 ? MIN27 : MIN), defs = () => (st.season === 2027 ? DEF27 : DEF);
  const cur = () => STATS[st.season].find((x) => x.id === st.stat) || STATS[st.season][0];
  const minOf = (S) => (mins()[S.side] || []).some((m) => m[0] === st.min) ? st.min : defs()[S.side];

  // ---- ranking: ties share a rank (same precision as tools/build_bench.py)
  function rank(rows, S) {
    const k = S.hi ? -1 : 1, L = rows.filter((r) => r.v != null && isFinite(r.v)), dp = S.syn || S.fall || S.count ? 3 : S.side === 'p' ? 3 : 4, q = (v) => Math.round(v * Math.pow(10, dp));
    L.sort((a, b) => k * (a.v - b.v) || a.n.localeCompare(b.n));
    let last = null, rk = 0; L.forEach((r, i) => { if (last === null || q(r.v) !== last) { rk = i + 1; last = q(r.v); } r.rk = rk; });
    return L;
  }
  const seg = (name, opts, val, on) => '<div class="rk-seg" role="group" aria-label="' + name + '">' + opts.map(([k, l]) => '<button type="button" data-' + on + '="' + k + '" aria-pressed="' + (String(k) === String(val)) + '">' + l + '</button>').join('') + '</div>';
  const row = (r, S, o) => '<li class="' + (r.cu ? 'cu' : '') + (r.wh && o.wh ? ' wh' : '') + (o.off ? ' off' : '') + '"' + (r.jump ? ' data-go="' + esc(r.jump) + '" tabindex="0" role="button"' : '') + '><i>' + (o.off ? '–' : r.rk) + '</i><span><b>' + esc(r.n) + '</b><small>' + esc(o.sub ? o.sub(r) : r.sub || '') + '</small>' + (r.sub2 ? '<small>' + esc(r.sub2) + '</small>' : '') + '</span><em>' + (r.v == null || !isFinite(r.v) ? '—' : FM[S.fmt](r.v)) + '</em></li>';
  const col = (id, title, note, list, S, o) => {
    o = o || {}; const cu = list.filter((r) => r.cu).length;
    return '<section class="rk-col' + (o.wide ? ' wide' : '') + '" data-col="' + id + '"><header><div><h3>' + title + '</h3><p>' + note + '</p></div>' + (o.jump && cu ? '<button type="button" class="rk-jump">Next Cleary</button>' : '') + '</header><ol>' + (list.length ? list.map((r) => row(r, S, o)).join('') : '<li class="none">Nobody has enough to rank here.</li>') +
      (o.rest && o.rest.length ? '<li class="cut">' + o.restTxt + '</li>' + o.rest.map((r) => row(r, S, { ...o, off: 1 })).join('') : '') + '</ol></section>';
  };
  const tile = (l, v, s2, c) => '<div class="' + (c || '') + '"><small>' + l + '</small><b>' + v + '</b><span>' + (s2 || '') + '</span></div>';
  const reportLink = (S, id) => (S.side === 'h' ? 'hitting.html?hitter=' : 'index.html?pitcher=') + encodeURIComponent(id) + '&roster=all#v-staff';
  const synId = (side, n) => { const last = n.split(' ').slice(-1)[0], r = R.syn[side].find((x) => x.n === n) || R.syn[side].find((x) => x.n.split(' ').slice(-1)[0] === last && x.n[0] === n[0]); return r && r.id; };

  let covOpen = false;
  function draw() {
    use(st.season); const S = cur(), yr = st.season; st.stat = S.id;
    document.querySelectorAll('[data-season]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.season === yr)));
    $('#rkPickName').textContent = S.label;
    const PB = S.syn && R.pbp && R.pbp.s[S.id] ? R.pbp : null, more = PB && !PB.s[S.id].part && PB.on.length > 1;      // more: lists past the WHAC are in
    const teamMode = !S.syn && !S.fall && (S.teamOnly || (st.mode === 'teams' && !S.noTeam));
    let tiles = '', cols = '', ctl = '', note = '', cov = '', tabs = [];
    const LV = [{ k: 'po', name: 'Playoff teams', tab: 'Playoffs', txt: 'made the NAIA tournament' }, { k: 'ws', name: 'World Series teams', tab: 'World Series', txt: 'made it to Lewiston' }].filter((l) => teams.some((x) => x[l.k]));
    const lvNote = LV.length ? ' Playoff teams are the ' + teams.filter((x) => x.po).length + ' that made the ' + yr + ' NAIA tournament, and World Series teams are the last ' + teams.filter((x) => x.ws).length + '. We are mixed into both lists to show where we would land.' : '';
    if (S.fall || S.syn) {
      const src = S.fall ? F.fall : R.syn[S.side], least = PB ? PB.s[S.id].need : 0, rows = rank(src.filter((x) => x.v[S.k] && x.v[S.k][1] >= least).map((x) => ({ n: x.n, v: x.v[S.k][0], cu: 1, sub: (S.u && x.v[S.k][1] ? Math.round(x.v[S.k][1]).toLocaleString() + ' ' + S.u : '') + (S.fall ? '' : (x.g === 'Returning' ? ' · back in 2027' : '')), jump: S.fall ? null : reportLink(S, x.id) })), S);
      const vals = rows.map((r) => r.v).sort((a, b) => a - b), med = vals.length ? vals[vals.length >> 1] : null;
      tiles = tile('Best', rows[0] ? FM[S.fmt](rows[0].v) : '—', rows[0] ? esc(rows[0].n) : '') + tile('Middle of the ' + (S.side === 'h' ? 'lineup' : 'staff'), med == null ? '—' : FM[S.fmt](med), rows.length + ' ranked');
      cols = col('cu', S.fall ? 'Fall staff' : S.side === 'h' ? 'Cleary hitters' : 'Cleary pitchers', 'Ranked against each other', rows, S, { wide: !S.opp });
      if (S.opp) { const o = rank(R.syn[S.opp].filter((x) => x.v[S.k]).map((x) => ({ n: x.n, v: x.v[S.k][0], sub: 'against us' })), S); cols += col('opp', '2026 opponents', S.opp === 'oh' ? 'Their hitters, in games against us' : 'Their pitchers, in games against us', o, S); tabs = ['Cleary', 'Opponents']; }
      if (PB) {      // Synergy only covers our games; the NAIA play-by-play has the same stat for other teams
        const X = PB.s[S.id], ki = 2 + 2 * PB.k[S.side].indexOf(S.id), on = X.part ? ['wh'] : PB.on, TM = R.teams, fm = FM[S.fmt];
        const NM = { wh: ['WHAC', 'WHAC'], na: ['NAIA', 'NAIA'], po: ['Playoff teams', 'Playoffs'], ws: ['World Series teams', 'World Series'] }, IN = { wh: (t) => t.w, na: () => 1, po: (t) => t.po, ws: (t) => t.ws }, KS = ['wh', 'na', 'po', 'ws'].filter((k) => on.includes(k)), atBat = /woba|tto|pull|cent|oppo/.test(S.id);
        const ours = src.filter((x) => x.v[S.k] && x.v[S.k][1] >= X.need).map((x) => ({ n: x.n, v: x.v[S.k][0], cu: 1, wh: 1, sub: 'Cleary · ' + x.v[S.k][1].toLocaleString() + ' ' + X.unit, jump: reportLink(S, x.id) }));
        const them = PB[S.side].filter((a) => a[ki] != null).map((a) => ({ n: a[0], v: a[ki], tm: TM[a[1]], wh: TM[a[1]].w, sub: TM[a[1]].n + ' · ' + a[ki + 1].toLocaleString() + ' ' + X.unit }));
        const PL = KS.map((k) => rank(them.filter((r) => IN[k](r.tm)).concat(ours).map((r) => ({ ...r })), S)), RK = PL.map((L) => new Map(L.filter((r) => r.cu).map((r) => [r.n, r.rk])));
        const TL = KS.map((k) => rank(X.t.filter((t) => IN[k](TM[t[0]]) && t[2] >= 8 && !TM[t[0]].u).map((t) => ({ n: TM[t[0]].n, v: t[1], wh: TM[t[0]].w, sub: t[2] + ' of ' + PB.tg[t[0]][0] + (atBat ? ' games' : ' games with pitches') })).concat([{ n: 'Cleary', v: X.cu, cu: 1, wh: 1, sub: 'every game, Synergy' }]), S));
        const under = src.filter((x) => x.v[S.k] && x.v[S.k][1] < X.need).map((x) => ({ n: x.n, v: x.v[S.k][0], cu: 1, sub: x.v[S.k][1].toLocaleString() + ' ' + X.unit, jump: reportLink(S, x.id) })).sort((a, b) => (S.hi ? b.v - a.v : a.v - b.v));
        const wT = TL[0].find((r) => r.cu);
        rows.forEach((r) => { const p = KS.map((k, i) => (RK[i].has(r.n) ? NM[k][1] + ' ' + ord(RK[i].get(r.n)) : '')).filter(Boolean); if (p.length) r.sub2 = p.join(' · '); });
        tiles = tile('Cleary as a team', fm(X.cu), ord(wT.rk) + ' of ' + TL[0].length + ' in the WHAC', 'cu') + KS.map((k) => tile(NM[k][0].replace(' teams', '') + ' average', fm(X.avg[k][0]), X.avg[k][1].toLocaleString() + ' ' + X.unit)).join('') + tile('Our best', rows[0] ? fm(rows[0].v) : '—', rows[0] ? esc(rows[0].n) : '');
        const cuCol = col('cu', S.side === 'h' ? 'Cleary hitters' : 'Cleary pitchers', rows.length + ' ranked, ' + X.need + '+ ' + X.unit, rows, S, { rest: under, restTxt: 'Under the minimum, not ranked' }), word = S.side === 'h' ? ' hitters' : ' pitchers';
        const opp = S.opp ? col('opp', '2026 opponents', S.opp === 'oh' ? 'Their hitters, in games against us' : 'Their pitchers, in games against us', rank(R.syn[S.opp].filter((x) => x.v[S.k]).map((x) => ({ n: x.n, v: x.v[S.k][0], sub: 'against us' })), S), S) : '';
        const pc = (k, i) => col(k, NM[k][0], PL[i].length.toLocaleString() + word + ', ' + X.need + '+ ' + X.unit, PL[i], S, { jump: 1, wh: k !== 'wh' }), tc = (k, i) => col(more ? k : 'na', more ? NM[k][0] : 'WHAC teams', more ? TL[i].length + ' teams' : S.side === 'h' ? 'Whole lineups' : 'Whole staffs', TL[i], S, { jump: more, wh: more && k !== 'wh' });
        if (more && st.mode === 'teams') { cols = opp + KS.map(tc).join(''); tabs = (opp ? ['Opponents'] : []).concat(KS.map((k) => NM[k][1])); }
        else { cols = cuCol + KS.map(pc).join('') + (more ? '' : tc('wh', 0) + opp); tabs = ['Cleary', ...KS.map((k) => NM[k][1])].concat(more ? [] : ['WHAC teams', ...(opp ? ['Opponents'] : [])]); }
        // how much of the play-by-play this stat could use, always in view
        const wy = PB.why, tot = PB.total, sh = (n) => (100 * n / tot < 1 ? '<1' : Math.round(100 * n / tot)) + '%', gi = atBat ? 2 : 1;
        const parts = atBat ? [['a', 'Plays match the box score (used here)', wy.pa_full], ['b', 'Plays do not add up to the box score', wy.pa_off || 0], ['d', 'Few or no plays posted', wy.pa_none || 0]] : [['a', 'Every pitch marked (used here)', wy.full], ['b', 'Plays, but no pitches', wy.plays], ['c', 'Pitches marked partway, or not reliably', wy.part || 0], ['d', 'Few or no plays posted', wy.none || 0]];
        const grp = KS.map((k) => { let a = 0, b = 0; TM.forEach((t, i) => { if (IN[k](t)) { a += PB.tg[i][gi]; b += PB.tg[i][0]; } }); return '<span>' + NM[k][1] + ' <b>' + Math.round(100 * a / b) + '%</b></span>'; }).join('');
        const out = X.t.filter((t) => KS.some((k) => IN[k](TM[t[0]])) && t[2] < 8 && !TM[t[0]].u).map((t) => TM[t[0]].n + ' (' + t[2] + ' of ' + PB.tg[t[0]][0] + ')');
        cov = '<section class="rk-cov" aria-label="How much data is behind this"><h2>' + parts[0][2].toLocaleString() + ' of ' + tot.toLocaleString() + ' games ' + (atBat ? 'have usable plays' : 'have every pitch marked') + '</h2><div class="rk-covbar" aria-hidden="true">' + parts.map((q) => '<i class="' + q[0] + '" style="flex-grow:' + q[2] + '"></i>').join('') + '</div><ul>' + parts.map((q) => '<li><i class="' + q[0] + '"></i><span>' + q[1] + '</span><b>' + q[2].toLocaleString() + '</b><em>' + sh(q[2]) + '</em></li>').join('') + '</ul><p class="rk-covg">Share of games used: ' + grp + '<span>Cleary: Synergy</span></p><details' + (covOpen ? ' open' : '') + '><summary>Why not every game?</summary><p>' + (atBat ? 'This stat only needs the result of each at-bat. A game is left out when its plays are missing or do not match its own box score.' : 'Nearly every game has play-by-play, but marking each pitch is up to the scorer, usually the home team\'s. Some write "singled (1-2 KFB)", where the letters are the pitches. Others only write "singled".') + ' Most teams have a mix, so most players are missing some games.</p>' + (out.length ? '<p>Not in the team ranks, fewer than 8 usable games: ' + esc(out.join(', ')) + '.</p>' : '') + '</details></section>';
        if (more) ctl = seg('Players or teams', [['players', 'Players'], ['teams', 'Teams']], st.mode, 'mode');
      }
      note = S.fall ? 'Game charts, bullpen charts and every Rapsodo pitch from the fall (3,120). The small number is how many pitches the stat rests on. ' + (LIVE ? 'For official 2027 stats, pick one from the Pitching, Hitting or Team lists.' : 'The WHAC and NAIA lists show up here once 2027 games are on the NAIA stats site.') : 'This comes from Synergy video, which we only have for Cleary games, so there is no WHAC or NAIA ranking for it. Small samples swing a lot, so check the count under each name.';
      if (PB) {
        const X = PB.s[S.id], c = X.chk, fm = FM[S.fmt], at = /woba|tto|pull|cent|oppo/.test(S.id);
        note = 'Our numbers come from Synergy. Other teams come from the NAIA play-by-play, ' + 'using the games counted above. Checked on our own ' + (S.side === 'h' ? 'lineup' : 'staff') + ' over ' + c.n.toLocaleString() + ' ' + X.unit + ': scorers ' + fm(c.a) + ', Synergy ' + fm(c.b) + '.' + (c.off != null ? ' One player is usually within ' + (S.fmt === 'pct' ? c.off + ' point' + (c.off === 1 ? '' : 's') : FM[S.fmt === 'sg3' ? 'avg' : S.fmt](c.off)) + '.' : '') + (X.part ? ' Only WHAC hitters whose batting side is on their roster page.' : '') + (/tto|woba_high/.test(S.id) ? ' These are small samples, so treat the order loosely.' : '');
      }
    } else if (teamMode) {
      const val = (x) => (S.side === 't' ? S.f(x) : S.f(x[S.side])), vol = (x) => (S.vol && S.side === 't' ? S.vol(x) : (S.side === 'p' ? x.p.gp : x.h.gp) + ' games');
      const mkT = (L) => L.map((x) => ({ n: x.n, v: val(x), cu: x.u, wh: x.w, o: x.o, sub: vol(x) }));
      const GM = yr === 2027 ? 3 : 20, ok = teams.filter((x) => x.h.gp >= GM), N = rank(mkT(ok), S), W = rank(mkT(ok.filter((x) => x.w)), S);
      const ex = R.extra.map((e) => { const l = e.h; let v = e.fix[S.id]; if (v == null && l && S.side === 'h') { try { v = S.f(Object.assign({ gp: 0 }, l)); } catch (er) { v = null; } } return { n: e.n, v: v == null || !isFinite(v) ? null : v, sub: e.est ? 'estimated' : 'from their own site' }; }).filter((r) => S.id === 't.bat' || ['avg', 'obp', 'slg', 'ops', 'opsplus', 'woba', 'babip', 'k_pct', 'bb_pct', 'bbk', 'hbp_pct', 'iso', 'hr_pct', 'xbh_pct'].some((k) => S.id === 'h.' + k) || (r.v = null));
      const avgT = (G) => { if (S.side === 't' || S.count) { const v = G.map(val).filter((q) => q != null && isFinite(q)); return v.reduce((a, q) => a + q, 0) / v.length; } return S.f(add(G.map((x) => x[S.side]))); };
      const O = rank(mkT(ok.filter((x) => x.o || x.u)).concat(ex.filter((r) => r.v != null)), S), miss = ex.filter((r) => r.v == null);
      const cn = N.find((r) => r.cu), cw = W.find((r) => r.cu), co = O.find((r) => r.cu), la = S.side === 't' ? (S.id === 't.bat' || S.id === 't.arm' ? 100 : N.reduce((a, r) => a + r.v, 0) / N.length) : S.count ? N.reduce((a, r) => a + r.v, 0) / N.length : S.f(all[S.side]);
      const wa = S.side === 't' || S.count ? W.reduce((a, r) => a + r.v, 0) / W.length : S.f(wh[S.side]);
      tiles = tile('Cleary', cn ? FM[S.fmt](cn.v) : '—', yr + ' team', 'cu') + tile('In the WHAC', cw ? ord(cw.rk) : '—', 'of ' + W.length) + tile('In the NAIA', cn ? ord(cn.rk) : '—', 'of ' + N.length) + tile('Among our opponents', co ? ord(co.rk) : '—', 'of ' + O.length + ' with us in it') + tile('NAIA average', FM[S.fmt](la), 'WHAC ' + FM[S.fmt](wa)) + LV.map((l) => tile(l.name.replace(' teams', '') + ' average', FM[S.fmt](avgT(ok.filter((x) => x[l.k]))), l.txt)).join('');
      cols = col('opp', yr + ' opponents', yr === 2027 ? 'Everyone on our schedule, plus us' : 'Everyone we played, plus us', O, S, { rest: miss, restTxt: 'Not on the NAIA stats site' }) + col('wh', 'WHAC', W.length + ' teams', W, S) + col('na', 'NAIA', N.length + ' teams with ' + GM + '+ games', N, S, { jump: 1, wh: 1 }) + LV.map((l) => col(l.k, l.name, ok.filter((x) => x[l.k]).length + ' teams, plus us', rank(mkT(ok.filter((x) => x[l.k] || x.u)), S), S, { jump: 1, wh: 1 })).join('');
      tabs = ['Opponents', 'WHAC', 'NAIA', ...LV.map((l) => l.tab)];
      note = 'Official ' + yr + ' team totals from the NAIA stats site, pulled ' + new Date(R.pulled + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + '.' + (S.id === 't.arm' ? ' No pitching line for opponents outside the NAIA stats site.' : '') + ' Teams with a blue edge are in the WHAC.' + lvNote;
    } else {
      const m = +minOf(S), base = (x) => (S.side === 'p' ? x.ip : x.pa), okq = (x) => S.count || (S.need ? S.need(x) : base(x) >= m), vol = (x) => (S.vol ? S.vol(x) : S.side === 'p' ? FM.ip(x.ip) + ' IP' : x.pa + ' PA');
      const mkP = (L) => L.map((r) => ({ n: r.n, v: S.f(r.x), cu: r.t.u, wh: r.t.w, sub: r.t.n + ' · ' + vol(r.x), y: r.y, vol: vol(r.x), src: r }));
      const L = ppl[S.side], pool = L.filter((r) => okq(r.x) && !(S.count && S.f(r.x) === 0)), N = rank(mkP(pool), S), W = rank(mkP(pool.filter((r) => r.t.w)), S), C = rank(mkP(pool.filter((r) => r.t.u)), S);
      const nr = new Map(N.map((r) => [r.src, r.rk])), wr = new Map(W.map((r) => [r.src, r.rk]));
      const LL = LV.map((l) => rank(mkP(pool.filter((r) => r.t[l.k] || r.t.u)), S)), lr = LL.map((G) => new Map(G.map((r) => [r.src, r.rk])));
      C.forEach((r) => { r.sub = r.vol + ' · WHAC ' + ord(wr.get(r.src)) + ' · NAIA ' + ord(nr.get(r.src)); r.sub2 = LV.map((l, i) => l.tab + ' ' + ord(lr[i].get(r.src))).join(' · '); const id = synId(S.side, r.n); if (id) r.jump = reportLink(S, id); });
      const rest = L.filter((r) => r.t.u && !pool.includes(r)).map((r) => mkP([r])[0]).filter((r) => r.v != null && isFinite(r.v)); rest.forEach((r) => { r.sub = r.vol; const id = synId(S.side, r.n); if (id) r.jump = reportLink(S, id); }); rest.sort((a, b) => (S.hi ? b.v - a.v : a.v - b.v));
      const cuT = teams.find((x) => x.u), lead = C.length ? C.reduce((a, b) => (nr.get(a.src) <= nr.get(b.src) ? a : b)) : null;
      // the averages use the same minimum as the lists, so they match the levels on a pitcher's report. ERA+ and OPS+ are built on everyone, where 100 is average.
      const plus = /plus$/.test(S.id), AP = plus ? L : pool, who = plus ? 'everyone' : S.need ? S.needTxt : m ? m + '+ ' + (S.side === 'p' ? 'IP' : 'PA') : 'everyone';
      const avgP = (k) => { const G = AP.filter(k); if (!G.length) return '—'; if (S.id === 'p.pip') { const v = G.map((r) => S.f(r.x)).filter((q) => q != null && isFinite(q)); return FM[S.fmt](v.reduce((a, q) => a + q, 0) / v.length); } const v = S.f(add(G.map((r) => r.x))); return v == null ? '—' : FM[S.fmt](v); };
      tiles = (S.noTeam ? '' : tile('Cleary as a team', FM[S.fmt](S.f(cuT[S.side])), '', 'cu')) + (S.count ? tile('NAIA leader', N[0] ? FM[S.fmt](N[0].v) : '—', N[0] ? esc(N[0].n) : '') : tile('NAIA average', avgP(() => 1), who) + tile('WHAC average', avgP((r) => r.t.w), who) + LV.map((l) => tile(l.name.replace(' teams', '') + ' average', avgP((r) => r.t[l.k]), who)).join('')) + (lead ? tile('Our best', ord(nr.get(lead.src)) + ' in the NAIA', esc(lead.n) + ', ' + FM[S.fmt](lead.v)) : tile('Our best', '—', 'nobody qualifies'));
      if (!S.count && !S.need) ctl = '<span>Minimum</span>' + seg('Minimum', mins()[S.side], minOf(S), 'min');
      const q = S.count ? 'anyone with at least one' : S.need ? S.needTxt : m ? m + '+ ' + (S.side === 'p' ? 'innings' : 'plate appearances') : 'no minimum';
      cols = col('cu', 'Cleary', C.length + ' ranked, ' + q, C, S, { rest, restTxt: S.count ? 'None this season' : 'Under the minimum, not ranked' }) + col('wh', 'WHAC', W.length.toLocaleString() + ' players', W, S, { jump: 1 }) + col('na', 'NAIA', N.length.toLocaleString() + ' players', N, S, { jump: 1, wh: 1 }) + LV.map((l, i) => col(l.k, l.name, pool.filter((r) => r.t[l.k]).length.toLocaleString() + ' players, plus ours', LL[i], S, { jump: 1, wh: 1 })).join('');
      tabs = ['Cleary', 'WHAC', 'NAIA', ...LV.map((l) => l.tab)];
      note = 'Official ' + yr + ' stats from the NAIA stats site' + (yr === 2027 ? ', pulled ' + new Date(R.pulled + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '') + '. Tap a Cleary player to open his report. Players with a blue edge are in the WHAC.' + lvNote;
    }
    if (!S.syn && !S.fall && !S.teamOnly && !S.noTeam) ctl = seg('Players or teams', [['players', 'Players'], ['teams', 'Teams']], teamMode ? 'teams' : 'players', 'mode') + ctl;
    $('#rkHead').innerHTML = '<p class="rk-kick">' + yr + ' · ' + (S.fall ? 'Fall staff' : SIDE[S.side]) + ' · ' + esc(S.g) + '</p><h1>' + esc(S.label) + '</h1><p class="rk-what">' + esc(S.what) + ' <b>' + (/usage|break|release|Swing %|Zone % seen|Pull|middle|Opposite|swing %/.test(S.label) && (S.syn || S.fall) && !/Swinging/.test(S.label) ? 'Highest number first. Not good or bad by itself.' : S.hi ? 'Higher is better.' : 'Lower is better.') + '</b></p><div class="rk-tiles">' + tiles + '</div>';
    $('#rkCov').innerHTML = cov; { const q = $('#rkCov details'); if (q) q.ontoggle = () => { covOpen = q.open; }; }
    $('#rkCtl').innerHTML = ctl; $('#rkCtl').hidden = !ctl;
    $('#rkCols').innerHTML = cols; $('#rkCols').classList.toggle('five', tabs.length === 5); $('#rkNote').textContent = note;
    if (st.col >= tabs.length) st.col = 0;
    $('#rkTabs').innerHTML = tabs.map((x, i) => '<button type="button" data-c="' + i + '" aria-pressed="' + (i === st.col) + '">' + x + '</button>').join(''); $('#rkTabs').hidden = tabs.length < 2;
    showCol(); list();
    const u = new URLSearchParams(); u.set('stat', S.id); if (yr === 2027) u.set('season', '2027'); if ((teamMode && !S.teamOnly) || (more && st.mode === 'teams')) u.set('mode', 'teams'); if (st.min && st.min !== defs()[S.side]) u.set('min', st.min);
    history.replaceState(null, '', location.pathname + '?' + u); document.title = S.label + ' ranks · Cleary Lab';
  }
  function showCol() { [...document.querySelectorAll('.rk-col')].forEach((c, i) => c.classList.toggle('on', i === st.col)); }
  function list() {
    const q = $('#rkQ').value.trim().toLowerCase().split(/\s+/).filter(Boolean), S = cur(); let html = '', side = '', g = '';
    STATS[st.season].forEach((x) => {
      const hay = (x.label + ' ' + x.g + ' ' + SIDE[x.side] + ' ' + x.id + ' ' + x.what).toLowerCase(); if (!q.every((w) => hay.includes(w))) return;
      if (x.side + (x.fall || '') !== side) { side = x.side + (x.fall || ''); g = ''; html += '<h2>' + (st.season === 2027 && (x.fall || !LIVE) ? 'Fall 2026 staff' : SIDE[x.side]) + '</h2>'; }
      if (x.g !== g) { g = x.g; html += '<h3>' + esc(g) + '</h3>'; }
      html += '<button type="button" data-stat="' + esc(x.id) + '"' + (x.id === S.id ? ' aria-current="true"' : '') + '>' + esc(x.label) + '</button>';
    });
    $('#rkList').innerHTML = html || '<p class="hm-sub">No stat matches that.</p>';
  }
  const sheet = (on) => { document.body.classList.toggle('rk-open', on); if (on) { $('#rkQ').focus({ preventScroll: true }); const c = $('#rkList [aria-current]'); if (c) c.scrollIntoView({ block: 'center' }); } };

  // Synergy stats sit after the official ones, so group the menu by side: pitching, hitting, team
  STATS[2026] = [...P, ...SYN.filter((x) => x.side === 'p'), ...H, ...SYN.filter((x) => x.side === 'h'), ...T];
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, [data-go]'); if (!b) return; const D = b.dataset;
    if (D.go) { location.href = D.go; return; }
    if (D.stat) { st.stat = D.stat; sheet(false); draw(); scrollTo({ top: 0, behavior: 'instant' }); return; }
    if (D.season) { st.season = +D.season; $('#rkQ').value = ''; draw(); return; }
    if (D.mode) { st.mode = D.mode; draw(); return; }
    if (D.min) { st.min = D.min; draw(); return; }
    if (D.c) { st.col = +D.c; document.querySelectorAll('#rkTabs button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); showCol(); return; }
    if (b.id === 'rkPick') sheet(true); if (b.id === 'rkClose') sheet(false);
    if (b.classList.contains('rk-jump')) {
      const ol = b.closest('.rk-col').querySelector('ol'), cu = [...ol.querySelectorAll('li.cu')], n = (+(b.dataset.at || -1) + 1) % cu.length; b.dataset.at = n;
      const li = cu[n]; ol.scrollTop = li.offsetTop - ol.offsetTop - ol.clientHeight / 2 + li.offsetHeight / 2; li.classList.remove('hit'); void li.offsetWidth; li.classList.add('hit'); b.textContent = 'Next Cleary (' + (n + 1) + ' of ' + cu.length + ')';
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') sheet(false); if (e.key === 'Enter' && e.target.dataset && e.target.dataset.go) location.href = e.target.dataset.go; if (e.key === 'Enter' && e.target.id === 'rkQ') { const x = $('#rkList button'); if (x) x.click(); } });
  $('#rkQ').addEventListener('input', list);
  window.rankTest = { STATS, st, draw, get R() { return R; }, get LG() { return LG; }, get ppl() { return ppl; }, get teams() { return teams; }, rank };
  draw(); document.documentElement.classList.add('lab-ready');
})();
