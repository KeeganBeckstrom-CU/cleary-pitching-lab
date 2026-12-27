// Tiny stand-in for the dashboard runtime the Claude artifact used:
// loads every dataset from /data, draws [data-draw] elements, keeps filters in the URL.
(function () {
  const SOURCES = window.LAB_SOURCES || ['basis', 'bench', 'adv_cards', 'adv_dev', 'adv_discipline', 'adv_fade', 'adv_months', 'adv_oneone', 'adv_opponents',
    'adv_predict', 'adv_ahead', 'adv_pressure', 'adv_projection', 'proj_basis', 'adv_putaway', 'adv_rest', 'adv_runvalue', 'adv_scouting',
    'adv_sequences', 'adv_tto', 'arsenal', 'attack_zones', 'count_mix', 'count_values', 'counts', 'delivery',
    'estimators', 'gamelog', 'leverage', 'locations', 'money_pitch', 'official', 'pitch_results', 'platoon', 'season',
    'signal_noise', 'situations', 'staff_arsenal', 'staff_attack', 'staff_compare', 'staff_counts', 'staff_games',
    'staff_loc_gaps', 'staff_locations', 'staff_map', 'staff_lost', 'staff_pitchers', 'staff_platoon', 'staff_situations',
    'staff_zones', 'velo_bands', 'vs_naia', 'woba_hand', 'zones'];
  const DATA = {}, DRAWS = {}, LISTENERS = [];
  const NOTES_KEY = window.LAB_NOTES_KEY || 'clearyPitchingLab.notes';
  let ready = false, pending = false;

  const params = () => { const o = {}; new URLSearchParams(location.search).forEach((v, k) => { o[k] = v; }); return o; };

  function render() {
    if (!ready) return;
    document.querySelectorAll('[data-draw]').forEach((el) => {
      const def = DRAWS[el.dataset.draw];
      if (!def) return;
      try {
        if (typeof def === 'function') def(el);
        else {
          if (!el.__mounted) { el.__m = def.mount ? def.mount(el) : null; el.__mounted = true; }
          if (def.update) def.update(el, el.__m);
        }
      } catch (e) { console.error('draw ' + el.dataset.draw, e); }
    });
    LISTENERS.forEach((cb) => { try { cb(); } catch (e) { console.error(e); } });
    document.dispatchEvent(new CustomEvent('lab:rendered'));
  }
  function schedule() { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; render(); }); }

  // ---- notes live in this browser (localStorage)
  function loadNotes() {
    let rows = null;
    try { rows = JSON.parse(localStorage.getItem(NOTES_KEY) || 'null'); } catch (e) { rows = null; }
    if (!Array.isArray(rows)) rows = window.LAB_NOTES_SEED || [{ id: 'n1', order: 1, at: '2026-11-27T18:40:00Z', text: 'Where the ball goes, with what happens in each spot' }];
    DATA.notes = { status: 'ok', data: rows };
  }
  function saveNotes(rows) {
    try { localStorage.setItem(NOTES_KEY, JSON.stringify(rows)); } catch (e) { throw new Error('storage blocked'); }
    DATA.notes = { status: 'ok', data: rows };
    schedule();
  }
  const db = {
    doc(path) {
      const id = path.split('/').pop();
      return {
        async update(patch) { saveNotes(DATA.notes.data.map((r) => (r.id === id ? Object.assign({}, r, patch) : r))); },
        async delete() { saveNotes(DATA.notes.data.filter((r) => r.id !== id)); }
      };
    },
    collection() {
      return { async add(obj) { saveNotes(DATA.notes.data.concat([Object.assign({ id: 'n' + Date.now().toString(36) }, obj)])); } };
    }
  };
  window.claude = { use: async () => db };

  window.dash = {
    draw(name, def) { DRAWS[name] = def; },
    data(name) { return DATA[name] || { status: ready ? 'error' : 'loading', data: [] }; },
    params,
    setParams(p, opts) { dash.nav({ params: p, push: opts && opts.push }); },
    // change filters and/or the open page in one step; push: true adds a Back-button stop
    nav({ params: p, hash, push }) {
      const u = new URLSearchParams(location.search);
      Object.entries(p || {}).forEach(([k, v]) => { if (v === null || v === undefined) u.delete(k); else u.set(k, v); });
      const q = u.toString();
      const url = location.pathname + (q ? '?' + q : '') + (hash ? '#' + hash : location.hash);
      if (url !== location.pathname + location.search + location.hash) history[push ? 'pushState' : 'replaceState'](null, '', url);
      schedule();
    },
    onData(cb) { LISTENERS.push(cb); },
    setLink(id) { dash.nav({ hash: id }); },
    refresh: schedule,
    async start() {
      loadNotes();
      await Promise.all(SOURCES.map((s) => fetch('data/' + s + '.json')
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then((rows) => { DATA[s] = { status: 'ok', data: rows }; })
        .catch(() => { DATA[s] = { status: 'error', data: [] }; })));
      ready = true;
      render();
      document.documentElement.classList.add('lab-ready');
      const h = decodeURIComponent(location.hash.slice(1));
      if (!h || (document.getElementById(h) || {}).classList?.contains('hm-view')) requestAnimationFrame(() => window.scrollTo(0, 0));
      let t = null;
      window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(render, 180); });
    }
  };
})();
