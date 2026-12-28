// ---------- Getting around: report sections, the More menu, previous / next player, remembering who you were on
(function () {
  const root = document.querySelector('.hm');
  const HIT = !!window.LAB_SOURCES;                       // hitting.html sets its own source list
  const WHO = HIT ? 'hitter' : 'pitcher', SAVED = 'clearyLab.' + WHO;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];

  window.labAll = () => (dash.params() || {}).roster === 'all';
  window.labFlash = (el) => { el.classList.remove('lab-flash'); void el.offsetWidth; el.classList.add('lab-flash'); };

  // ---- sections of a report: one open at a time, kept in the address (?sec=location)
  const bar = $('#bar'), navs = $$('.lab-secs');
  const scope = (nav) => nav.closest('.hm-view');
  const keyOf = (nav) => {
    const keys = $$('button', nav).map((b) => b.dataset.p), k = dash.params()[nav.dataset.param];
    return keys.includes(k) ? k : keys[0];
  };
  window.labPanels = {
    apply() {
      navs.forEach((nav) => {
        const k = keyOf(nav);
        $$('button', nav).forEach((b) => {
          const on = b.dataset.p === k, was = b.getAttribute('aria-pressed') === 'true';
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          if (on && !was) nav.scrollLeft = b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2;
        });
        $$('.lab-panel', scope(nav)).forEach((p) => p.classList.toggle('off', p.dataset.panel !== k));
      });
      measure(); edges();
    },
    paramsFor(el) {
      const p = el.closest('.lab-panel'), nav = p && $('.lab-secs', p.closest('.hm-view'));
      return nav ? { [nav.dataset.param]: p.dataset.panel } : {};
    }
  };
  navs.forEach((nav) => nav.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    dash.setParams({ [nav.dataset.param]: b.dataset.p }, { push: true });
    window.labPanels.apply();
    // start the new section at its top, with the player bar still in view
    const box = nav.closest('.lab-stick').parentElement, y = box.getBoundingClientRect().top + scrollY - bar.offsetHeight;
    if (scrollY > y) window.scrollTo({ top: y, behavior: 'instant' });
  }));

  // ---- phones: the page bar sits outside the sticky header, so nothing up there can pull it off the bottom of the screen
  const tabs = $('.hm-tabs', bar), small = window.matchMedia('(max-width: 980px)');
  const dock = () => { if (small.matches) root.appendChild(tabs); else bar.appendChild(tabs); };
  if (tabs) { dock(); small.addEventListener('change', dock); }

  // ---- heights the sticky pieces need
  function measure() {
    root.style.setProperty('--barh', bar.offsetHeight + 'px');
    const st = $$('.lab-stick, .hm-nav').find((e) => e.offsetParent);
    root.style.setProperty('--stickh', (st ? st.offsetHeight : 0) + 'px');
  }
  new ResizeObserver(measure).observe(bar);
  window.addEventListener('resize', measure);

  const sel = $('.lab-who select');
  // ---- one tap back to the main screen, from any page or section
  const back = document.createElement('nav'); back.className = 'lab-back'; back.setAttribute('aria-label', 'Back'); back.hidden = true; bar.after(back);
  const LAB = window.LAB_NAME !== undefined ? 'My 2026' : HIT ? 'Hitting' : 'Pitching';
  function drawBack() {
    const v = $$('.hm-view').find((x) => !x.hidden), id = v && v.id, nav = v && $('.lab-secs', v), on = nav && $('button[aria-pressed="true"]', nav), first = nav && $('button', nav);
    const y27 = /^v-(fall|2027|outlook|war|opp27)$/.test(id || ''), who = (sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : '').replace(/^#\d+ /, '').split(' · ')[0].trim();
    const b = id === 'v-deep' ? [] : id === 'v-staff' ? (on && on !== first ? [['top', who ? who + ' overview' : 'Overview']] : []) : [['main', LAB]].concat(y27 && document.getElementById('v-s27') ? [['27', '2027 overview']] : []);
    const h = b.map(([k, t]) => '<button type="button" data-back="' + k + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' + t.replace(/[<&]/g, '') + '</button>').join('');
    if (back._h !== h) { back.innerHTML = h; back._h = h; back.hidden = !b.length; measure(); }
  }
  back.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; const k = b.dataset.back, p = { sec: null }; if (k === '27') window.labGo('#v-s27', { push: true }); else window.labGo('#v-staff', { push: true, params: p }); window.scrollTo({ top: 0, behavior: 'instant' }); });
  new MutationObserver(() => drawBack()).observe(root, { attributes: true, subtree: true, attributeFilter: ['hidden', 'aria-pressed'] });

  // ---- More menu
  const more = $('.lab-morebtn'), menu = $('#lab-menu');
  const setMenu = (on) => { menu.hidden = !on; more.setAttribute('aria-expanded', on ? 'true' : 'false'); };
  more.addEventListener('click', () => setMenu(menu.hidden));
  document.addEventListener('click', (ev) => { if (!more.contains(ev.target)) setMenu(false); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !menu.hidden) { setMenu(false); more.focus(); } });
  const mark = () => more.classList.toggle('on', !!$$('.hm-tab[aria-current]').length && !$$('.hm-tabs > .hm-tab[aria-current]').some((t) => t.offsetParent));

  // ---- previous / next player
  // returners only, or everyone from 2026
  const seg = document.createElement('div'); seg.className = 'lab-roster'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Which players');
  [['', 'Returners'], ['all', 'All players']].forEach(([v, t]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.v = v;
    b.onclick = () => { dash.setParams({ roster: v || null }); };
    seg.appendChild(b);
  });
  $('.lab-who').insertBefore(seg, $('.lab-who .hm-pchips'));
  const markSeg = () => $$('button', seg).forEach((b) => b.setAttribute('aria-pressed', (b.dataset.v === 'all') === window.labAll() ? 'true' : 'false'));
  // the player's headshot on his overview
  const heroImg = $('#v-staff .hm-staff-hero > img'), badge = heroImg && heroImg.src;
  const drawHead = () => {
    if (!heroImg || !window.labHead) return;
    const d = dash.data(HIT ? 'h_hitters' : 'staff_pitchers'), r = d.status === 'ok' ? d.data.find((x) => x[WHO] === window.hmPitcher()) : null;
    const h = r && window.labHead(r.name);
    heroImg.src = h || badge; heroImg.classList.toggle('lab-head', !!h); heroImg.alt = h ? r.name : 'Cleary Cougars badge';
  };
  $$('.lab-step').forEach((b) => b.addEventListener('click', () => {
    const n = sel.options.length; if (!n) return;
    sel.selectedIndex = (sel.selectedIndex + (+b.dataset.step) + n) % n;
    sel.onchange();
  }));

  // ---- come back to the same player next time
  let linked = !!dash.params()[WHO];      // opened from a link to one player
  if (!linked) {
    let last = null; try { last = localStorage.getItem(SAVED); } catch (e) { /* storage blocked */ }
    if (last) dash.setParams({ [WHO]: last });
  }
  let shown = null;
  dash.onData(() => {
    const cur = window.hmPitcher();
    if (sel.options.length && sel.selectedIndex < 0) { const l = linked && !window.labAll(); linked = false; dash.setParams(l ? { roster: 'all' } : { [WHO]: null }); return; }
    if (sel.options.length) linked = false;
    if (dash.params()[WHO]) { try { localStorage.setItem(SAVED, cur); } catch (e) { /* storage blocked */ } }
    if (cur !== shown) {
      shown = cur;
      const chips = $('.lab-who .hm-pchips'), on = $('.hm-pchip.on', chips);
      if (on) chips.scrollLeft = on.offsetLeft - chips.offsetLeft - (chips.clientWidth - on.offsetWidth) / 2;
    }
    mark(); markSeg(); drawHead(); drawBack(); measure(); edges();
    const f = $('[data-go="fall"]'), o = sel.selectedOptions[0];
    if (f && window.labFall && o) f.hidden = !window.labFall.names.some((n) => o.textContent.includes(n));
  });
  window.addEventListener('resize', mark);

  // ---- buttons on a player's overview
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => {
    const me = window.hmPitcher();
    if (b.dataset.go === 'fall') { const sp = dash.data('staff_pitchers'), r = sp.status === 'ok' ? sp.data.find((x) => x.pitcher === me) : null; if (r && window.labFall) window.labFall.show(r.name); window.labGo('#v-fall', { push: true }); }
    else if (b.dataset.go === 'cards') window.labGo('#v-cards', { push: true, params: { cardAll: null } });
    else {
      const [a, z] = HIT ? ['hA', 'hB'] : ['h2hA', 'h2hB'], other = $('[data-slot="' + z + '"]');
      const p = { [a]: me };
      if (other.value === me) p[z] = [...other.options].map((x) => x.value).find((v) => v !== me);
      window.labGo('#h2h', { push: true, params: p });
    }
  }));

  // ---- wide tables: fade the edge while there are more columns to the right
  function edge(t) { t.classList.toggle('more', t.scrollWidth - t.clientWidth - t.scrollLeft > 4); }
  function edges() { $$('.hm-tw, .f-tw, .lab-secs').forEach((t) => { if (t.offsetParent) edge(t); }); }
  document.addEventListener('scroll', (ev) => { if (ev.target.matches && ev.target.matches('.hm-tw, .f-tw, .lab-secs')) edge(ev.target); }, true);

  // ---- filter the stat key
  const kf = $('.lab-keyfind');
  if (kf) kf.addEventListener('input', () => {
    const q = kf.value.trim().toLowerCase(); let any = false;
    $$('#v-guide .hm-key-grp').forEach((g) => {
      let n = 0;
      $$('.hm-key > div', g).forEach((d) => { const hit = !q || d.textContent.toLowerCase().includes(q); d.hidden = !hit; if (hit) n++; });
      g.hidden = !n; any = any || !!n;
    });
    $('.lab-keynone').hidden = any;
  });
  window.labClearKey = () => { if (kf && kf.value) { kf.value = ''; kf.dispatchEvent(new Event('input')); } };
})();
