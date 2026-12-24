// ---------- Fall 2026: the page itself is fall.html (same as the Netlify fall app), shown in a frame.
// This file loads the fall numbers the 2027 staff board and search need, and keeps the frame sized.
(function () {
  const csv = (t) => {
    const L = t.trim().split(/\r?\n/), H = L.shift().split(',');
    return L.map((l) => { const v = l.split(','); return Object.fromEntries(H.map((h, i) => [h, v[i] == null ? '' : v[i]])); });
  };
  const frame = document.getElementById('fallFrame');
  let want = null;
  window.addEventListener('message', (e) => {
    if (!frame || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.fallH) frame.style.height = Math.max(600, e.data.fallH) + 'px';
  });
  frame && frame.addEventListener('load', () => { if (want) frame.contentWindow.postMessage({ fallPick: want }, '*'); });
  const show = (n) => { want = n; if (frame && frame.contentWindow) frame.contentWindow.postMessage({ fallPick: n }, '*'); };

  Promise.all(['staff', 'arsenal', 'weekly'].map((n) => fetch('data/fall26/' + n + '.csv').then((r) => r.text()).then(csv)).concat(fetch('data/fall26/extra.json').then((r) => r.json()))).then(([S, A, W, X]) => {
    S.forEach((r) => {
      const oo = (X.one_one || {})[r.pitcher], pn = (X.pen || {})[r.pitcher];
      r.oo_pct = oo ? String(oo[0] / oo[1]) : ''; r.pen_pct = pn ? String(pn.all[0] / pn.all[1]) : '';
    });
    window.labFallData = { S, X, A, W };
    const names = S.filter((r) => r.pitches !== '').map((r) => r.pitcher).sort();
    window.labFall = { names, show };
    dash.refresh();
  });
})();
