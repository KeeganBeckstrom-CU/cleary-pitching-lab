// ---------- Where a number comes from: stat receipts, a quiet source line under each section, and the "Show sources" switch
(function () {
  const HITTING = !!document.querySelector('[data-draw="hsample"]');
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const n0 = (v) => (v === null || v === undefined || isNaN(v) ? '—' : Math.round(+v).toLocaleString());
  const row0 = (s) => { const d = dash.data(s); return d.status === 'ok' && d.data[0] ? d.data[0] : null; };
  const find = (s, f) => { const d = dash.data(s); return d.status === 'ok' ? d.data.find(f) : null; };
  const SYN = 'Synergy', OFF = 'Official stats', NAIA_SITE = 'NAIA stats site', CALC = 'Lab estimate';
  const LONG = { [SYN]: 'Synergy, charted from video', [OFF]: 'Official 2026 stats (clearycougars.com)', [NAIA_SITE]: 'Official 2026 stats (NAIA stats site)' };

  // stat -> [source, what is counted, unit, about how many it needs, NAIA average key, format]
  const P = {
    k_pct: [SYN, 'pa', 'batters', 70, 'k_pct', 'pct'], bb_pct: [SYN, 'pa', 'batters', 170, 'bb_pct', 'pct'], hbp_pct: [SYN, 'pa', 'batters', 640, 'hbp_pct', 'pct'],
    free_pass_pct: [SYN, 'pa', 'batters', 0, 'fp_pct', 'pct'], k_minus_bb: [SYN, 'pa', 'batters', 0, 'kbb_pct', 'pct'], kbb: [OFF, 'bf', 'batters', 0, 'kbb', 'n2'],
    hr: [SYN, 'pa', 'batters', 1320, 'hr_pct', 'pct'], avg: [SYN, 'pa', 'batters', 630, 'avg', 'avg'], obp: [SYN, 'pa', 'batters', 540], slg: [SYN, 'ab', 'at-bats', 550],
    woba: [SYN, 'pa', 'batters', 0, 'woba', 'avg'], woba_adj: [SYN, 'pa', 'batters', 0, 'woba', 'avg'], babip: [SYN, 'bip', 'balls in play', 2000, 'babip', 'avg'],
    gb_pct: [SYN, 'bip', 'balls in play', 70], bip: [SYN, 'bip', 'balls in play', 0],
    zone_pct: [SYN, 'located', 'located pitches', 400], z_swing_pct: [SYN, 'located', 'located pitches', 0], z_contact_pct: [SYN, 'located', 'located pitches', 0],
    z_called_pct: [SYN, 'located', 'located pitches', 0], o_swing_pct: [SYN, 'located', 'located pitches', 400], attack: [SYN, 'located', 'located pitches', 0], damage: [SYN, 'located', 'located pitches', 0],
    chase_pct: [SYN, 'pitches', 'pitches', 400], whiff_pct: [SYN, 'pitches', 'pitches', 400], putaway_pct: [SYN, 'two_strike', 'two-strike pitches', 0],
    era: [OFF, 'ip', 'innings', 0, 'era', 'n2'], fip: [OFF, 'ip', 'innings', 0, 'fip', 'n2'], xfip: [OFF, 'ip', 'innings', 0, 'era', 'n2'], kwera: [OFF, 'bf', 'batters', 0, 'era', 'n2'],
    minus: [OFF, 'ip', 'innings', 0, 'era', 'n2'], est: [OFF, 'ip', 'innings', 0, 'era', 'n2'], whip: [OFF, 'ip', 'innings', 0, 'whip', 'n2'], lob: [OFF, 'ip', 'innings', 0, 'lob', 'pct'],
    ip: [OFF, 'ip', 'innings', 0], r: [OFF, 'ip', 'innings', 0], er: [OFF, 'ip', 'innings', 0], share: [OFF, 'ip', 'innings', 0], g: [OFF, 'ip', 'innings', 0],
    opp_index: [NAIA_SITE, 'pa', 'batters', 0], proj: [CALC, 'bf', 'batters', 0], runs50: [CALC, 'pa', 'batters', 0]
  };
  const H = {
    pa: [OFF, 'pa_off', 'plate appearances', 0], avg: [OFF, 'pa_off', 'plate appearances', 0, 'h_avg', 'avg'], ops: [OFF, 'pa_off', 'plate appearances', 0, 'h_ops', 'avg'], ops_plus: [OFF, 'pa_off', 'plate appearances', 0, 'h_ops_plus', 'int'], woba: [OFF, 'pa_off', 'plate appearances', 220, 'h_woba', 'avg'], iso: [OFF, 'pa_off', 'plate appearances', 0, 'h_iso', 'avg'],
    babip: [OFF, 'pa_off', 'plate appearances', 0, 'h_babip', 'avg'], xbh_pct: [OFF, 'pa_off', 'plate appearances', 0, 'h_xbh_pct', 'pct'], bbk: [OFF, 'pa_off', 'plate appearances', 0, 'h_bbk', 'n2'], hbp_pct: [OFF, 'pa_off', 'plate appearances', 0, 'h_hbp_pct', 'pct'], sb_g: [OFF, 'pa_off', 'plate appearances', 0, 'h_sb_g', 'n2'], h: [OFF, 'pa_off', 'plate appearances', 0], xbh: [OFF, 'pa_off', 'plate appearances', 0], rbi: [OFF, 'pa_off', 'plate appearances', 0],
    hr_pct: [OFF, 'pa_off', 'plate appearances', 0, 'h_hr_pct', 'pct'], g: [OFF, 'pa_off', 'plate appearances', 0], sb: [OFF, 'pa_off', 'plate appearances', 0],
    k_pct: [OFF, 'pa_off', 'plate appearances', 60, 'h_k_pct', 'pct'], bb_pct: [OFF, 'pa_off', 'plate appearances', 120, 'h_bb_pct', 'pct'],
    chase_pct: [SYN, 'located', 'located pitches', 0], z_swing_pct: [SYN, 'located', 'located pitches', 0], z_contact_pct: [SYN, 'located', 'located pitches', 0], zone_pct: [SYN, 'located', 'located pitches', 0], cell: [SYN, 'located', 'located pitches', 0],
    hard_pct: [SYN, 'graded', 'graded balls in play', 0], soft_pct: [SYN, 'graded', 'graded balls in play', 0], pull_pct: [SYN, 'sprayed', 'balls with a field zone', 0], pull_air_pct: [SYN, 'sprayed', 'balls with a field zone', 0],
    gb_pct: [SYN, 'bip', 'balls in play', 0], ld_pct: [SYN, 'bip', 'balls in play', 0], fb_pct: [SYN, 'bip', 'balls in play', 0], pu_pct: [SYN, 'bip', 'balls in play', 0],
    p_per_pa: [SYN, 'pa_syn', 'plate appearances', 0], two_k_pct: [SYN, 'pa_syn', 'plate appearances', 0], fp_swing_pct: [SYN, 'pa_syn', 'plate appearances', 0],
    proj: [CALC, 'pa_off', 'plate appearances', 0], woba_pts: [CALC, 'pa_off', 'plate appearances', 0]
  };
  const specOf = (term) => (HITTING ? H : P)[term] || [SYN, 'pitches', 'pitches', 0];

  // the counts behind the player on screen (each page has its own Synergy export)
  function counts(view) {
    if (HITTING) {
      if (view === 'v-team') { const t = row0('h_team'); return t && Object.assign({}, t, { pa_off: 1969, pa_syn: t.pa }); }
      const h = find('h_hitters', (r) => r.hitter === window.hmPitcher()); return h || null;
    }
    const who = window.hmPitcher();
    const s = find('staff_pitchers', (r) => r.pitcher === who); if (!s) return null;
    const base = Object.assign({}, s);
    const z = find('adv_discipline', (r) => r.pitcher === who && /^all/i.test(r.grid)); if (z) base.located = z.located;
    const over = view === 'v-deep' && window.labDeep && window.labDeep[who] ? window.labDeep[who].season : null;
    if (over) ['pitches', 'pa', 'ab', 'bip', 'located', 'two_strike'].forEach((k) => { if (over[k] !== undefined) base[k] = over[k]; });
    return base;
  }
  const PLAYER = HITTING ? ['v-staff', 'v-deep'] : ['v-staff', 'v-deep'];
  function context(node) {
    const v = node.closest('.hm-view'), id = v ? v.id : '', bench = !!node.closest('[data-draw="bench"], [data-draw="hbench"]');
    const t = node.closest('table'), solo = (PLAYER.includes(id) || id === 'v-team') && !(t && /Staff/.test(t.dataset.only || ''));
    return { id, bench, table: !!t, solo };
  }
  const sampleText = (c, sp) => { const v = c && c[sp[1]]; return v === undefined || v === null ? null : (sp[1] === 'ip' ? v : n0(v)) + ' ' + sp[2]; };
  function trust(c, sp) {
    const v = c && +c[sp[1]]; if (!sp[3] || !v) return null;
    const p = 100 * v / sp[3];
    return [p >= 100 ? 'Enough to trust' : p >= 50 ? 'Getting there' : 'Early read', p >= 100 ? 'ok' : p >= 50 ? 'mid' : 'low'];
  }
  function spec(node, term, cx) {
    let sp = specOf(term).slice();
    if (cx.bench) { sp[0] = NAIA_SITE; if (!HITTING && sp[1] !== 'ip') { sp[1] = 'bf'; sp[2] = 'batters'; if (term === 'babip') sp[3] = 0; } }
    const src = HITTING && node.closest('table') && node.closest('table').dataset.source;
    if (src && !/^h_(hitters|projection|dev)$/.test(src) && sp[0] === OFF) { sp[0] = SYN; sp[1] = 'pa_syn'; }   // split tables are charted, not official
    if (!HITTING && /^(k9|bb9)$/.test(node.dataset.field || '')) { sp = [OFF, 'ip', 'innings', 0]; }
    return sp;
  }

  function receipt(node, term) {
    const b = row0('basis'); if (!b || /^(split|label|signal)$/.test(term)) return [];
    const cx = context(node), sp = spec(node, term, cx), c = cx.solo ? counts(cx.id) : null, out = [];
    const s = sampleText(c, sp), t = trust(c, sp);
    if (s) out.push(['Sample', s + (sp[3] ? '. Needs about ' + n0(sp[3]) + ': ' + t[0].toLowerCase() + '.' : '.') + (cx.table ? ' That is the season total; each row has its own count.' : '')]);
    else if (cx.table) out.push(['Sample', 'Each row has its own count.' + (sp[3] ? ' This stat needs about ' + n0(sp[3]) + ' ' + sp[2] + '.' : '')]);
    out.push(['Source', sp[0] === CALC ? 'Worked out by the Lab from the sources on the sources page' : LONG[sp[0]]]);
    const lv = !HITTING && window.labLevels && cx.solo && window.labLevels(window.hmPitcher()), L = lv && lv.by[{ whiff: 0, avg: 'avg', free_pass_pct: 'fp_pct', k_minus_bb: 'kbb_pct', hr: 'hr_pct' }[term] || term];
    if (L) { const f = (v) => window.hmFmt(v, L.fmt); out.push(['NAIA avg', f(L.lv[0]) + ', pitchers with ' + b.min_ip + '+ innings']); out.push(['Playoff teams', f(L.lv[1])]); out.push(['World Series', f(L.lv[2])]); }
    else if (sp[4]) {
      out.push(['NAIA avg', window.hmFmt(b[sp[4]], sp[5]) + (HITTING ? ', all ' + n0(b.h_n) + ' hitters, no minimum' : sp[4] === 'woba' ? ', every NAIA team' : ', all ' + n0(b.n_naia) + ' pitchers, no minimum')]);
      if (!HITTING && sp[4] !== 'woba') out.push(['Qualified', cx.bench ? b.min_ip + ' IP to be ranked (Lab rule). Official-style minimum is ' + b.ip_off + '.' : 'Ranks need ' + b.min_ip + ' IP' + (c ? '; he has ' + c.ip : '') + '. Official-style minimum is ' + b.ip_off + '.']);
    }
    if (HITTING && (sp[0] === OFF || cx.bench) && !/^(sb|sb_g|g|pa)$/.test(term)) out.push(['Qualified', 'Ranks need ' + b.min_pa + ' PA. Official-style minimum is ' + b.pa_off + ' PA, or 2.5 a game in 75% of the games' + (c && cx.id !== 'v-team' ? (c.qual ? '. He qualifies.' : '. He falls short.') : '.')]);
    return out;
  }

  // ---- one quiet line under each section: [heading or panel, short text, more when sources are on]
  const EACH = 'Each row has its own count; under 30 is a guess.';
  const syn = (more) => [(c) => (HITTING ? n0(c.pa_syn) + ' plate appearances' : n0(c.pa) + ' batters') + ' · ' + n0(c.pitches) + ' pitches · Synergy', more || EACH];
  const loc = (more) => [(c) => n0(c.located) + ' of ' + n0(c.pitches) + ' pitches have a location · Synergy', more || EACH];
  const txt = (a, more) => [() => a, more || ''];
  const LINES = HITTING ? {
    'v-deep': ['d-', (c) => n0(c.pa_syn) + ' plate appearances · ' + n0(c.pitches) + ' pitches · Synergy', 'AVG, OBP, SLG, K %, BB % and ISO on the Summary are official. Greyed numbers rest on fewer than 30.'],
    's-overview': [(c) => n0(c.pa_off) + ' plate appearances · Official stats' + (c.qual ? ' · Official qualifier' : ''), 'Pitches per PA comes from Synergy, which charted ' + '1,905 of the team\'s 1,969 plate appearances.'],
    's-bench': txt('Official 2026 lines · NAIA stats site', 'Ranks need 60 PA; averages include everyone.'), 's-sitavg': txt('Official 2026 splits · NAIA stats site', 'Under 30 at-bats is a guess, so no comparison is shown.'),
    's-approach': loc('Team charts show hitters with 60+ PA.'), 's-counts': syn(), 's-zones': loc('Empty boxes had too few pitches to show.'),
    's-contact': [(c) => n0(c.graded) + ' of ' + n0(c.bip) + ' balls in play have a hardness grade · Synergy', 'No exit velocity is available. Team charts show hitters with 60+ PA.'],
    's-spray': [(c) => n0(c.sprayed) + ' of ' + n0(c.bip) + ' balls in play have a field zone · Synergy', 'Charters left the rest blank.'],
    's-splits': syn(), 's-situations': syn(), 's-small': [(c) => n0(c.g) + ' games · Official stats and Synergy', EACH], 's-games': [(c) => n0(c.g) + ' games · Synergy', 'One game is never enough to judge a hitter.'],
    'v-team': txt('1,969 plate appearances · Official stats and Synergy', 'Synergy charted 1,905 of them. NAIA averages include every hitter, no minimum.'),
    'v-compare': txt('Everyone is listed, no minimum · Official stats and Synergy', 'Hitters under 60 PA are marked as small samples.'),
    'v-lost': txt('Official 2026 stats', 'Who is leaving goes by 2026 class year until the new roster is posted.'),
    'v-opp27': txt('NAIA stats site (2026) and team roster pages', 'Rosters read Dec 30, 2026. Bios, past schools and at-bats against us come from WHAC 2027, roster pages and the NAIA and junior college stats. Players who left also come from the WHAC 2027 page and from what coaches change on this page.'),
    'v-outlook': txt('Lab estimates from official 2026 stats', 'Small samples are pulled hard toward the average.'),
    'v-opp': txt('Synergy, Cleary games only', 'Most teams were faced a few times, so read these as first looks.')
  } : {
    's-overview': [(c) => c.ip + ' innings, ' + n0(c.bf) + ' batters official · ' + n0(c.pitches) + ' pitches from Synergy', 'ERA, FIP and K / BB are official. The rest is Synergy, so rates can differ by a few tenths.'],
    's-arsenal': syn(), 'a-rv': syn('Synergy counts times MLB run values.'), 'a-seq': syn(), 's-location': loc('The rest were never tagged with a location.'),
    's-counts': syn(), 'a-put': [(c) => n0(c.two_strike) + ' two-strike pitches · Synergy', EACH], 'a-11': syn(), 'a-pred': syn(), 'a-ahead': syn(), 's-platoon': syn(), 's-situations': syn(),
    'a-comp': txt('Opponents: NAIA stats site, full season · Results: Synergy', EACH), 's-games': [(c) => n0(c.app) + ' official games · Synergy', 'One game is never enough to judge a pitcher.'], 'a-stam': syn(), 'a-trend': syn('Early months are thin for most relievers.'),
    'v-deep': ['d-', (c) => n0(c.pa) + ' batters · ' + n0(c.pitches) + ' pitches · Synergy, Dec 22 export', 'Greyed numbers rest on fewer than 30.'],
    'v-compare': txt('Everyone is listed, no minimum · Official stats and Synergy', 'Pitchers under 60 batters are marked as small samples.'),
    'v-lost': txt('Official 2026 stats', 'Who is leaving goes by 2026 class year.'),
    'v-opp27': txt('NAIA stats site (2026) and team roster pages', 'Rosters read Dec 30, 2026. Bios, past schools and at-bats against us come from WHAC 2027, roster pages and the NAIA and junior college stats. Players who left also come from the WHAC 2027 page and from what coaches change on this page.'),
    'v-outlook': txt('Lab estimates from official 2026 stats', 'Small samples are pulled hard toward the NAIA average.'),
    'v-opp': txt('Opponent strength: NAIA stats site · Results vs Cleary: Synergy', 'UC Clermont has no season stats. Wright State-Lake and Rochester Christian are partly estimated.')
  };
  const lines = [];
  function addLine(parent, before, view, short, more) {
    const p = document.createElement('p'); p.className = 'src-line';
    const a = document.createElement('span'), m = document.createElement('span'), l = document.createElement('a');
    m.className = 'src-more'; m.textContent = more ? '. ' + more : ''; l.href = '#v-sources'; l.textContent = 'Sources'; l.className = 'src-more';
    p.append(a, m, ' ', l); parent.insertBefore(p, before); lines.push([a, view, short]);
  }
  Object.entries(LINES).forEach(([id, L]) => {
    const el = document.getElementById(id); if (!el) return;
    if (L.length === 3) { $$('.lab-panel', el).filter((p) => !/plan/.test(p.dataset.panel)).forEach((p) => addLine(p, null, id, L[1], L[2])); return; }
    if (el.classList.contains('hm-view')) { const s = el.querySelector('.hm-sec'); if (s) addLine(s, null, id, L[0], L[1]); return; }
    let nx = el.nextElementSibling; while (nx && !nx.matches('.hm-h3')) nx = nx.nextElementSibling;
    addLine(el.parentElement, nx, el.closest('.hm-view').id, L[0], L[1]);
  });

  // ---- after each draw: fill the lines, and tag every tile and stack-up row
  function decorate() {
    if (!row0('basis')) return;
    const cache = {}, C = (v) => (v in cache ? cache[v] : (cache[v] = counts(v)));
    lines.forEach(([el, v, f]) => { const c = C(v); el.textContent = c || !f.length ? f(c || {}) : ''; });
    $$('.hm-tile .lab[data-term], .bn-lab [data-term]').forEach((node) => {
      const host = node.closest('.hm-tile, .bn-lab'); let tag = host.querySelector('.src-tag');
      if (!tag) { tag = document.createElement('small'); tag.className = 'src-tag'; host.appendChild(tag); }
      const cx = context(node), sp = spec(node, window.hmTermOf(node), cx), c = cx.solo ? C(cx.id) : null, s = sampleText(c, sp), t = trust(c, sp);
      tag.replaceChildren(document.createTextNode(cx.bench ? s || '' : [s, sp[0]].filter(Boolean).join(' · ')));
      if (t) { const b = document.createElement('b'); b.className = t[1]; b.textContent = t[0]; tag.append(' ', b); }
    });
  }

  // ---- the switch: header button on computers, More menu on phones; remembered on this device
  let on = false; try { on = localStorage.getItem('clearyLab.sources') === '1'; } catch (e) { /* storage blocked */ }
  const btns = [];
  const paint = () => { document.body.classList.toggle('src-on', on); btns.forEach((b) => { b.setAttribute('aria-pressed', on ? 'true' : 'false'); const w = b.querySelector('.w'); if (w) w.textContent = on ? 'On' : 'Off'; }); };
  const flip = () => { on = !on; try { localStorage.setItem('clearyLab.sources', on ? '1' : '0'); } catch (e) { /* storage blocked */ } paint(); dash.refresh(); };
  const mk = (cls, html) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.addEventListener('click', flip); btns.push(b); return b; };
  const srch = document.querySelector('.lab-find');
  srch.after(mk('src-btn', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.500M12 7.500v.2"/></svg><span>Show sources</span>'));
  const menu = document.getElementById('lab-menu');
  menu.insertBefore(mk('lab-mi src-mi', '<b>Show sources <em class="w">Off</em></b><small>Sample size and source on every stat</small>'), menu.firstChild);
  const page = document.querySelector('#v-sources .hm-sub');
  if (page) page.after(mk('hm-btn sm src-pagebtn', 'Show sources: <span class="w">Off</span>'));
  paint();
  window.labSrc = { receipt, decorate };
  document.addEventListener('lab:rendered', decorate);
})();
