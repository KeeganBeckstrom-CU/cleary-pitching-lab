// ---------- Hector's deep dive: small bar comparisons, "next section" buttons, tap-to-open tables
// data-rows="*Label|source|row|field;..." (* = the one the card is about)
// volume behind each number: which count it is out of, by field (and source when it differs)
const DD_VOL = {
  whiff_pct: ['swing', 'swings'], oz_whiff_pct: ['oz_swing', 'swings'], iz_whiff_pct: ['iz_swing', 'swings'],
  strike_pct: ['pitches', 'pitches'], 'arsenal.strike_pct': ['n', 'pitches'], iz_avg: ['iz', 'pitches in the zone'],
  putaway_pct: ['two_strike', '2-strike pitches'], chase_waste_pct: ['located', 'located pitches'],
  free_pass_pct: ['pa', 'batters'], avg: ['ab', 'at-bats'], obp: ['pa', 'batters'], k_pct: ['pa', 'batters'], bb_pct: ['pa', 'batters'],
  hbp: ['pa', 'batters'], bb: ['pa', 'batters'], ch_pct: ['pitches', 'pitches'], air_pct: ['bip', 'balls in play'],
  fb_velo: ['fb', 'fastballs'], value: ['den', 'chances'], usage_pct: ['*n', 'pitches']
};
dash.draw('ddbars', (el) => {
  const rows = el.dataset.rows.split(';').map((t) => {
    const [lab, src, i, f] = t.split('|'), d = dash.data(src), all = d.status === 'ok' ? d.data : [], r = all[+i] || null;
    const vm = DD_VOL[src + '.' + f] || DD_VOL[f];
    let n = null;
    if (r && vm && f !== 'benchmark') n = vm[0][0] === '*' ? all.reduce((s, x) => s + (+x[vm[0].slice(1)] || 0), 0) : r[vm[0]];
    return { lab: lab.replace(/^\*/, ''), on: lab[0] === '*', v: r ? r[f] : null, n, unit: vm ? vm[1] : '' };
  });
  const max = Math.max(...rows.map((r) => +r.v || 0)) || 1, bar = !el.hasAttribute('data-nobar');
  el.replaceChildren(...rows.map((r) => {
    const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
    const row = mk('div', 'dd-row' + (r.on ? ' on' : ''));
    const lab = mk('span', '', r.lab);
    if (r.n !== null && r.n !== undefined) {
      const v = mk('small', 'dd-n' + (r.n < 30 ? ' thin' : ''), (+r.n).toLocaleString() + ' ' + (r.n === 1 ? r.unit.replace(/s$/, '').replace(/es$/, '') : r.unit));
      if (r.n < 30) v.title = 'Small sample: fewer than 30';
      lab.append(' ', v);
    }
    row.append(lab, mk('b', '', window.hmFmt(r.v, el.dataset.fmt)));
    if (bar) { const t = mk('i'), f = mk('i'); f.style.width = 100 * (+r.v || 0) / max + '%'; t.append(f); row.append(t); }
    return row;
  }));
});
(function () {
  const view = document.getElementById('v-hector'), btns = [...view.querySelectorAll('.lab-secs button')];
  btns.forEach((b, i) => {
    const sec = view.querySelector('.hm-sec[data-panel="' + b.dataset.p + '"]'), n = btns[i + 1];
    const go = document.createElement('button'); go.type = 'button'; go.className = 'dd-next';
    go.textContent = n ? 'Next: ' + n.textContent + ' ›' : '‹ Back to Summary';
    go.onclick = () => (n || btns[0]).click();
    sec.appendChild(go);
  });
  view.addEventListener('toggle', (ev) => { if (ev.target.open) dash.refresh(); }, true);
})();
