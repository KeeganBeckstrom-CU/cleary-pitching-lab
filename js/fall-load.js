// Fall 2026 page: load the fall CSVs (the same tables the Netlify app ships) and hand them to the page.
(function () {
  const parse = (t) => {
    const rows = [], re = /("([^"]|"")*"|[^,\r\n]*)(,|\r?\n|$)/g;
    let row = [], m;
    while ((m = re.exec(t)) && m[0] !== '') {
      let v = m[1]; if (v[0] === '"') v = v.slice(1, -1).replace(/""/g, '"');
      row.push(v);
      if (m[3] !== ',') { rows.push(row); row = []; }
    }
    const head = rows.shift();
    return rows.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] !== '' && !isNaN(r[i]) && !/^0\d/.test(r[i]) ? Number(r[i]) : r[i]])));
  };
  const want = new URLSearchParams(location.search).get('pitcher');
  Promise.all(['staff', 'arsenal', 'weekly'].map((n) => fetch('data/fall26/' + n + '.csv').then((r) => r.text()).then(parse)))
    .then(([staff, arsenal, weekly]) => {
      window.__loadAppData({ staff, arsenal, weekly });
      if (want && staff.some((r) => r.pitcher === want)) dash.setParams({ pitcher: want });
    });
  // headshot in place of the CU logo when we have one
  dash.onData(() => {
    const p = dash.params().pitcher, h = window.labHead && p ? window.labHead(p) : null;
    document.querySelectorAll('#profile .cu-logo').forEach((el) => {
      el.classList.toggle('fall-head', !!h);
      el.style.backgroundImage = h ? 'url("' + h + '")' : '';
    });
    // tell the Lab around us how tall we are and who is picked
    if (parent !== window) parent.postMessage({ fallH: document.documentElement.scrollHeight, fallP: p }, '*');
  });
  new ResizeObserver(() => { if (parent !== window) parent.postMessage({ fallH: document.documentElement.scrollHeight }, '*'); }).observe(document.body);
  window.addEventListener('message', (e) => { if (e.data && e.data.fallPick) dash.setParams({ pitcher: e.data.fallPick }); });
})();
