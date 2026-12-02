# Cleary Pitching Lab — 2026 Staff Reports

Cleary University Cougars baseball pitching dashboard: staff reports for every returning arm, a sortable compare board with head-to-head, lost production, 2027 projections, opponent scouting and printable dugout cards.

Static site for GitHub Pages: `index.html` + `css/` + `js/` + `data/*.json` (one file per table). No build step needed to serve it.

- `build.py` re-assembles `index.html` from `parts/*.html` (expands the `[[...]]` / `{{...}}` shorthand).
- Data comes from Synergy Baseball / Synergy Editor exports, clearycougars.com official lines and NAIA-wide totals (2026 season).
- Notes on the Notes tab are saved in each viewer's browser.

## Hitting Lab (`hitting.html`)

2026 Cleary hitter reports, switchable from the header ("Pitching / Hitting"). Tabs: Hitters (per-hitter report: approach, contact, zone grids, spray, counts, L/R + velocity + pitch type, situations, small ball, game log), Compare, Lost production, 2027 outlook, Opponents, Dugout cards, Guide, Notes.

- Assembled by `build.py` from `hparts/*.html`; drawing code in `js/hit.js` (reuses `dash.js`, `hm.js`, `hm2–4.js`, `hm6.js`).
- Data: `data/h_*.json`. Pitch-level from a Synergy Editor CSV export of all 2026 Cleary hitter pitches, crossed with exports filtered by pitch zone (5 columns, 5 rows, 4 off-plate groups), BIP hardness and BIP field zone, plus LHH / LHP sets. Official lines, base running and roster from clearycougars.com.
- "Leaving" = 2026 seniors / grad students until a 2026-27 roster is posted.
