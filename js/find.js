// ---------- Search: every result says what it is, which season and what you will find there
(function () {
  const HIT = !!window.LAB_SOURCES, WHO = HIT ? 'hitter' : 'pitcher', LAB = HIT ? 'Hitting' : 'Pitching';
  const dlg = document.createElement('dialog');
  dlg.className = 'lab-dlg'; dlg.setAttribute('aria-label', 'Search the lab');
  dlg.innerHTML = '<div class="row"><input type="search" id="lab-q" autocomplete="off" spellcheck="false" aria-label="Search" aria-controls="lab-hits"><button type="button" class="x">Close</button></div><div class="fl-tabs" role="group" aria-label="Show only"></div><div id="lab-hits" role="listbox" aria-label="Results"></div>';
  document.querySelector('.hm').appendChild(dlg);
  const q = dlg.querySelector('input'), box = dlg.querySelector('#lab-hits'), tabs = dlg.querySelector('.fl-tabs');
  q.placeholder = 'Player, team, stat or page';
  // what each page is, in plain words. The two Opponents pages are the reason this list exists.
  const PAGES = {
    'v-staff': [HIT ? 'Hitter reports' : 'Pitcher reports', '2026', 'One full report for each ' + WHO, 'report main ' + LAB],
    'v-deep': null,
    'v-team': ['Team offense', '2026', 'The whole lineup added together', 'lineup'],
    'v-compare': ['Compare ' + (HIT ? 'hitters' : 'pitchers'), '2026', 'Every stat side by side, and head to head', 'versus vs h2h'],
    'v-opp': ['Opponents we played', '2026', HIT ? 'How each 2026 team pitched to us' : 'How each 2026 team hit against us', 'opponent scouting last year'],
    'v-opp27': ['Opponents on our schedule', '2027', 'Who is back, who is gone, hands, spray charts', 'opponent scouting next roster schedule'],
    'v-s27': ['2027 overview', '2027', 'Start here for next season', 'next season'],
    'v-fall': ['Fall 2026', 'Fall', 'Every fall outing, pitch shapes and bullpens', 'rapsodo bullpen'],
    'v-2027': ['2027 staff board', '2027', 'Every fall arm with his fall numbers', 'roster'],
    'v-outlook': ['2027 outlook', '2027', 'Projections and what to work on first', 'projection targets'],
    'v-cards': ['Dugout cards', '2026', 'Printable one-page summaries', 'print'],
    'v-lost': ['Lost production', '2026', 'What left with the seniors, and who is back', 'leaving gone'],
    'v-guide': ['Stat guide', '', 'What each stat means and when to trust it', 'glossary key definitions help'],
    'v-sources': ['Where this comes from', '', 'Sources, sample sizes and who qualifies', 'source data'],
    'v-notes': ['Notes', '', 'Your own list, saved on this device', ''], 'v-war': ['War Room', '2027', 'Game-night board, still being built', '']
  };
  const SEC = HIT ? { overview: 'Season line and how he compares', approach: 'Swing decisions, chase and every count', zones: 'Hot and cold zones', contact: 'Hard-hit, ground balls and spray chart', splits: 'Lefty / righty, speed and situations', speed: 'Steals and bunts', games: 'Game log' } : { overview: 'Season line and his level against the NAIA', pitches: 'Every pitch he throws, and sequences', location: 'Pitch map with filters', counts: 'What he throws in each count', splits: 'Lefty / righty, situations, pressure', games: 'Game log, stamina, month by month' };
  const G = ['Players', 'Opponents', 'Pages', 'Report sections', 'Stats']; let items = [], hits = [], at = 0, only = '', extra = null;
  const norm = (s) => String(s).normalize('NFKD').toLowerCase().replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9%#+/]+/g, ' ').trim();
  const recent = () => { try { return JSON.parse(localStorage.getItem('clearyLab.recent.' + WHO) || '[]'); } catch (e) { return []; } };
  const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();

  function build() {
    items = [];
    const add = (g, t, d, y, kw, run, w) => items.push({ g, t, d, y, run, w: w || 0, T: norm(t), H: norm([t, d, y, kw].join(' ')) });
    const D = dash.data(HIT ? 'h_hitters' : 'staff_pitchers').data.filter((r) => r.name), names = D.map((r) => r.name), secs = [...document.querySelectorAll('#v-staff .lab-secs button')].map((b) => [b.dataset.p, text(b)]);
    D.forEach((r) => {
      const back = r.group === 'Returning', ro = back ? undefined : 'all', open = (sec) => () => window.labGo('#v-staff', { push: true, params: { [WHO]: r[WHO], sec, roster: ro } });
      add('Players', r.name, '#' + r.num + ' · Cleary ' + (HIT ? (r.pos || 'hitter') + ', bats ' + (r.bats || '?') + ' · ' + r.ab_off + ' at-bats' : r.throws + ' · ' + r.ip + ' innings') + (back ? '' : ' · left after 2026'), '2026', 'report ' + r[WHO], open(null), back ? 0 : 2);
      secs.slice(1).forEach(([k, t]) => add('Report sections', r.name + ': ' + t, SEC[k] || '', '2026', '', open(k), back ? 4 : 6));
      if (document.getElementById('v-deep') && (!HIT || r.pa_off >= 10)) add('Report sections', r.name + ': deep dive', 'Only what his main report does not show', '2026', 'extended', () => window.labGo('#v-deep', { push: true, params: { [WHO]: r[WHO], roster: ro } }), back ? 4 : 6);
    });
    if (window.labFall) window.labFall.names.forEach((n) => add('Players', n, 'His fall outings, pitch shapes and bullpens', 'Fall', 'fall 2026 rapsodo', () => { window.labFall.show(n); window.labGo('#v-fall', { push: true }); }, names.includes(n) ? 1 : 0));
    const seen = new Set(); document.querySelectorAll('.hm-tab[data-view]').forEach((t) => { const v = t.dataset.view, p = PAGES[v]; if (seen.has(v) || p === null) return; seen.add(v); const x = p || [text(t.querySelector('span, b')), '', '', '']; add('Pages', x[0], x[2], x[1], x[3] + ' ' + text(t), () => window.labGo('#' + v, { push: true }), -1); });
    if (window.LAB_NAME !== undefined) document.querySelectorAll('#v-myfall').forEach(() => add('Pages', 'My fall 2026', 'Your fall pitches and outings', 'Fall', '', () => window.labGo('#v-myfall', { push: true }), 1));
    if (window.LAB_RANKS) add('Pages', 'Stat ranks', 'Every stat ranked: Cleary, WHAC and the whole NAIA', '2026', 'leaderboard rankings leaders', () => { location.href = 'ranks.html'; }, 1);
    document.querySelectorAll('#v-staff .lab-panel h3[id]').forEach((h) => { const p = h.closest('.lab-panel'), s = secs.find((x) => x[0] === p.dataset.panel); add('Report sections', text(h), 'On the ' + (s ? s[1] : '') + ' tab, for whoever you have open', '2026', '', () => window.labGo('#' + h.id, { push: true }), 3); });
    document.querySelectorAll('.hm-key > div[id]').forEach((k) => { const w = k.querySelector('.what'), d = w ? text(w) : ''; const nm = k.querySelector('dt'), one = nm.firstChild && nm.firstChild.nodeType === 3 ? nm.firstChild.textContent.trim() : text(nm); add('Stats', one, 'What it means: ' + (d.length > 84 ? d.slice(0, 80).replace(/\s\S*$/, '') + '…' : d), '', k.id.slice(4).replace(/_/g, ' '), () => { window.labClearKey(); window.labGo('#' + k.id, { push: true }); }, 3); });
    (window.LAB_RANKS || []).forEach(([id, l, side]) => { const fall = side === 'fall'; add('Stats', l, fall ? 'Rank the fall staff' : 'Rank it: ' + (side ? side + ', ' : '') + 'Cleary, WHAC and NAIA', fall ? 'Fall' : '2026', 'rank ranks ranking leaders', () => { location.href = 'ranks.html?stat=' + id + (fall ? '&season=2027' : ''); }, side === LAB.toLowerCase() ? 4 : 6); });
    if (document.getElementById('v-opp')) [...new Set(dash.data(HIT ? 'h_opponents' : 'adv_scouting').data.map((r) => r.team))].filter(Boolean).forEach((t) => add('Opponents', t, HIT ? 'How they pitched to us in 2026' : 'How they hit against us in 2026', '2026', 'opponent team', () => {
      window.labGo('#v-opp', { push: true });
      setTimeout(() => { const rows = [...document.querySelectorAll('#v-opp tbody tr')].filter((r) => r.cells[0].textContent.endsWith(t)); rows.forEach(window.labFlash); if (rows[0]) rows[0].scrollIntoView({ block: 'center', behavior: 'instant' }); }, 150);
    }, 2));
    if (extra) {
      const go = (T) => () => { window.labGo('#v-opp27', { push: true }); if (window.labOpp27) window.labOpp27(T); }, SIDE = { R: 'right', L: 'left', S: 'switch' };
      extra.teams.forEach((T) => {
        add('Opponents', T.team, 'We play them ' + T.dates + ', ' + (T.where === 'home' ? 'home' : 'away') + '. Roster, hands and scouting', '2027', 'opponent team schedule', go(T.team), 1);
        T.players.filter((x) => (x.h && x.h.pa >= 20) || (x.p && x.p.ipn >= 5)).forEach((x) => { const pit = x.p && (!x.h || x.p.bf > x.h.pa); add('Opponents', x.name, T.team + (pit ? ' pitcher' + (x.t ? ', throws ' + SIDE[x.t] : '') : ' hitter' + (x.b ? ', bats ' + SIDE[x.b] : '')) + ' · ' + T.dates, '2027', '', go(T.team), 4); });
      });
      (extra.other || []).forEach((r) => add('Players', r.name, 'Open him in the ' + (HIT ? 'Pitching' : 'Hitting') + ' lab', '2026', '', () => { location.href = (HIT ? 'index.html?pitcher=' : 'hitting.html?hitter=') + encodeURIComponent(r.pitcher || r.hitter) + (r.group === 'Returning' ? '' : '&roster=all') + '#v-staff'; }, 5));
    }
  }
  function load() { if (extra) return; const J = (f) => fetch('data/' + f + '.json').then((r) => (r.ok ? r.json() : null)).catch(() => null); Promise.all([J('opp_2027'), window.LAB_NAME !== undefined ? null : J(HIT ? 'staff_pitchers' : 'h_hitters')]).then(([o, x]) => { extra = Object.assign({ teams: [] }, o, { other: x || [] }); if (dlg.open) { build(); draw(); } }); }
  // a word counts if it starts a word in the result; one wrong letter is forgiven in longer words
  function near(a, b) { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a[i + 1] === b[j] && a[i] === b[j + 1]) { i += 2; j += 2; } else if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return e + (a.length - i) + (b.length - j) <= 1; }
  function score(it, s, W) {
    const T = it.T.split(' '), H = it.H.split(' '); let sc = it.w;
    for (const w of W) { if (T.includes(w)) sc += 0; else if (T.some((x) => x.startsWith(w))) sc += 1; else if (H.some((x) => x.startsWith(w))) sc += 5; else if (w.length >= 5 && T.some((x) => near(w, x) || near(w, x.slice(0, w.length)))) sc += 7; else return null; }
    return sc + (it.T === s ? -8 : it.T.startsWith(s) ? -4 : 0) + T.length * .05;
  }
  function draw() {
    const s = norm(q.value), W = s.split(' ').filter(Boolean); let list;
    if (W.length) list = items.map((it) => [score(it, s, W), it]).filter((x) => x[0] !== null).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    else { const rc = recent(), last = rc.map((r) => items.find((i) => i.t === r[0] && i.d === r[1])).filter(Boolean).map((i) => Object.assign({}, i, { g: 'Recent' })); list = last.concat(items.filter((i) => i.g === 'Players' && i.y === '2026' && i.w === 0), items.filter((i) => i.g === 'Pages')); }
    const have = G.filter((g) => list.some((i) => i.g === g)); if (only && !have.includes(only)) only = '';
    tabs.innerHTML = W.length && have.length > 1 ? [['', 'All']].concat(have.map((g) => [g, g])).map(([k, l]) => '<button type="button" data-g="' + k + '" aria-pressed="' + (k === only) + '">' + l + (k ? ' <small>' + list.filter((i) => i.g === k).length + '</small>' : '') + '</button>').join('') : '';
    const order = []; list.forEach((i) => { if (!order.includes(i.g)) order.push(i.g); });
    hits = []; at = 0; box.replaceChildren();
    order.filter((g) => !only || g === only).forEach((g) => {
      const L = list.filter((i) => i.g === g).slice(0, only ? 60 : W.length ? 5 : 20), h = document.createElement('p'); h.className = 'fl-g'; h.textContent = g; box.appendChild(h);
      L.forEach((it) => { const n = hits.push(it) - 1, b = document.createElement('button'), a = document.createElement('span'), t = document.createElement('b'), d = document.createElement('small'); b.type = 'button'; b.id = 'lab-hit' + n; b.setAttribute('role', 'option'); b.tabIndex = -1; t.textContent = it.t; d.textContent = it.d; a.append(t, d); b.append(a); if (it.y) { const y = document.createElement('em'); y.className = 'fl-y y' + it.y; y.textContent = it.y; b.append(y); } b.onclick = () => run(n); box.appendChild(b); });
    });
    if (!hits.length) { const p = document.createElement('p'); p.className = 'fl-none'; p.textContent = 'Nothing matches that. Try a last name, a team, or a stat like FIP.'; box.appendChild(p); }
    box.scrollTop = 0; sel();
  }
  function sel() { [...box.querySelectorAll('button')].forEach((b, i) => { b.setAttribute('aria-selected', i === at ? 'true' : 'false'); if (i === at && at) b.scrollIntoView({ block: 'nearest' }); }); if (hits.length) q.setAttribute('aria-activedescendant', 'lab-hit' + at); else q.removeAttribute('aria-activedescendant'); }
  function run(i) { const it = hits[i]; if (!it) return; try { localStorage.setItem('clearyLab.recent.' + WHO, JSON.stringify([[it.t, it.d]].concat(recent().filter((r) => r[0] !== it.t || r[1] !== it.d)).slice(0, 4))); } catch (e) { /* storage blocked */ } dlg.close(); it.run(); }
  function show() { if (dlg.open) return; build(); load(); q.value = ''; only = ''; dlg.showModal(); draw(); q.focus(); }

  q.addEventListener('input', draw);
  tabs.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; only = b.dataset.g; draw(); q.focus(); });
  dlg.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (hits.length) { at = (at + (ev.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; sel(); } }
    if (ev.key === 'Enter' && ev.target === q) { ev.preventDefault(); run(at); }
  });
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg) dlg.close(); });
  dlg.querySelector('.x').addEventListener('click', () => dlg.close());
  document.querySelector('[data-find]').addEventListener('click', show);
  document.addEventListener('keydown', (ev) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName);
    if ((ev.key === '/' && !typing) || ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k')) { ev.preventDefault(); show(); }
  });
})();
