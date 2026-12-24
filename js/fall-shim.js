/* Standalone stand-in for the dashboard runtime: serves the baked-in fall data,
   runs calculations, keeps filter state, and redraws on change or resize. */
(function () {
  let RAW = {};
  const calcs = {};
  const cache = {};
  const subs = [];
  const DEFAULTS = { pitcher: '', hide: [] };
  let params = { ...DEFAULTS };
  try { const saved = JSON.parse(localStorage.getItem('cleary-params') || 'null'); if (saved) params = { ...params, ...saved }; } catch (e) {}

  const ok = (rows) => ({ status: 'ok', data: rows, rows, columns: rows.length ? Object.keys(rows[0]) : [], meta: [], refreshing: false });
  const loading = { status: 'loading', data: [], rows: [], columns: [], meta: [] };

  function data(id) {
    if (RAW[id]) return ok(RAW[id]);
    if (cache[id]) return cache[id];
    const c = calcs[id];
    if (!c) return loading;
    const inputs = c.inputs.map((i) => data(i));
    if (inputs.some((x) => x.status !== 'ok')) return loading;
    try {
      const out = c.fn(...inputs.map((x) => x.data));
      cache[id] = ok(Array.isArray(out) ? out : [out]);
    } catch (e) {
      console.error('calc failed', id, e);
      cache[id] = { status: 'error', data: [], rows: [], columns: [], meta: [], message: String(e) };
    }
    return cache[id];
  }

  let pending = false;
  function fire() {
    if (pending) return; pending = true;
    requestAnimationFrame(() => { pending = false; subs.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } }); });
  }

  /* Called by the passcode gate once the stats are decrypted. */
  window.__loadAppData = function (d) {
    RAW = d || {};
    Object.keys(cache).forEach((k) => delete cache[k]);
    const names = (RAW.staff || []).map((r) => r.pitcher);
    if (names.length && !names.includes(params.pitcher)) params = { ...params, pitcher: names[0] };
    fire();
  };
  window.dash = {
    data,
    calc(id, def) { calcs[id] = def; delete cache[id]; fire(); },
    loader() {},
    onData(fn) { subs.push(fn); try { fn(); } catch (e) { console.error(e); } },
    params() { return { ...params }; },
    setParams(p) { params = { ...params, ...p }; try { localStorage.setItem('cleary-params', JSON.stringify(params)); } catch (e) {} fire(); },
    resetParams() { params = { ...DEFAULTS, pitcher: ((RAW.staff || [])[0] || {}).pitcher || '' }; try { localStorage.removeItem('cleary-params'); } catch (e) {} fire(); },
    refresh() {},
    redraw: () => fire(),
    setLink() {},
    colors: ['#B30838', '#0092B7', '#002B5C', '#E58A2E', '#2FA36B', '#8A63B8', '#4A78C2', '#EE2D28'],
  };
  let w = window.innerWidth;
  window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - w) > 4) { w = window.innerWidth; fire(); } });
  window.addEventListener('load', fire);
})();
