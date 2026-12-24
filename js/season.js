// ---------- 2026 / 2027 switch, and links from the reports to the Stat ranks page
(function () {
  const bar = document.querySelector('.lab-season'); if (!bar) return;
  const HIT = !!window.LAB_SOURCES, body = document.body;
  const S27 = ['v-s27', 'v-fall', 'v-2027', 'v-outlook', 'v-war', 'v-opp27'], S26 = ['v-staff', 'v-deep', 'v-hector', 'v-team', 'v-compare', 'v-opp', 'v-cards', 'v-lost'];
  let season = '2026'; try { season = sessionStorage.getItem('clearyLab.season') || '2026'; } catch (e) { /* storage blocked */ }
  function mark() {
    const v = document.querySelector('.hm-view:not([hidden])'), id = v && v.id;
    if (S27.includes(id)) season = '2027'; else if (S26.includes(id)) season = '2026';
    try { sessionStorage.setItem('clearyLab.season', season); } catch (e) { /* storage blocked */ }
    if (body.dataset.season !== season) body.dataset.season = season;
    bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.season === season)));
    document.querySelectorAll('.lab-switch a').forEach((a) => { const u = a.getAttribute('href').split(/[?#]/)[0]; a.setAttribute('href', u + (season === '2027' ? (u === 'ranks.html' ? '?season=2027' : '#v-s27') : '')); });
  }
  bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) window.labGo(b.dataset.season === '2027' ? '#v-s27' : '#v-staff', { push: true }); });
  const vo = new MutationObserver(mark); document.querySelectorAll('.hm-view').forEach((v) => vo.observe(v, { attributes: true, attributeFilter: ['hidden'] }));
  mark();

  // stat guide entries and "How he stacks up" rows open the full rankings
  const SIDE = HIT ? 'h' : 'p', ALIAS = HIT ? { bbk: 'bbk', ops_plus: 'opsplus', chase_pct: 'sh.chase_pct', whiff_pct: 'sh.whiff_pct' } : { free_pass_pct: 'fp_pct', k_minus_bb: 'kbb_pct', k_bb: 'kbb', era_plus: 'eraplus', fps_pct: 'sp.fps_pct', whiff_pct: 'sp.whiff_pct', csw_pct: 'sp.csw_pct', strike_pct: 'sp.strike_pct', o_swing_pct: 'sp.o_swing_pct', zone_pct: 'sp.zone_pct', z_contact_pct: 'sp.z_contact_pct', gb_pct: 'sp.gb_pct', putaway_pct: 'sp.putaway_pct', swstr_pct: 'sp.swstr_pct', opp_index: 't.bat', index: 't.bat' };
  const IDX = window.LAB_RANKS || [], idOf = (k) => { const a = ALIAS[k] || k, full = a.includes('.') ? a : SIDE + '.' + a; return IDX.some((x) => x[0] === full) ? full : null; };
  function link(host, k) {
    if (host.querySelector('.rk-link')) return; const id = idOf(k); if (!id) return;
    const a = document.createElement('a'); a.className = 'rk-link'; a.href = 'ranks.html?stat=' + id; a.textContent = 'Ranks ›'; a.setAttribute('aria-label', 'See every rank for this stat'); host.appendChild(a);
  }
  document.querySelectorAll('.hm-key > div[id^="key-"]').forEach((d) => link(d.querySelector('dt'), d.id.slice(4)));
  document.addEventListener('lab:rendered', () => document.querySelectorAll('.bn-lab').forEach((l) => { const t = l.querySelector('[data-term]'); if (t) link(l, t.dataset.term); }));
})();
