# Cleary Pitching Lab — 2026 Staff Reports

Cleary University Cougars baseball pitching dashboard: staff reports for every returning arm, a sortable compare board with head-to-head, lost production, 2027 projections, opponent scouting and printable dugout cards.

Static site for GitHub Pages: `index.html` + `css/` + `js/` + `data/*.json` (one file per table). No build step needed to serve it.

- `build.py` re-assembles `index.html` from `parts/*.html` (expands the `[[...]]` / `{{...}}` shorthand).
- Data comes from Synergy Baseball / Synergy Editor exports, clearycougars.com official lines and NAIA-wide totals (2026 season).
- Notes on the Notes tab are saved in each viewer's browser.
