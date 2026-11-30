"""Assemble index.html from parts/*.html, expanding the shorthand used to keep the parts short.

[[src.field.row.fmt]]            -> <span data-draw="v" ...>—</span>   ([[!...]] makes it <b>)
[[pv:src.field.fmt|subField=sub]] -> per-pitcher value                   ([[pv!:...]] makes it <b>)
[[sv:src.field.fmt|k=v&k2=v2]]   -> value from the row matching k=v       ([[sv!:...]] makes it <b>)
{{field|fmt|Label|extra attrs}}  -> <th>
@TB                              -> <tbody data-draw="tbl"></tbody>
"""
import glob, html, os, re

HERE = os.path.dirname(os.path.abspath(__file__))


def fmt_attr(f):
    return f' data-fmt="{f}"' if f else ''


def v(m):
    tag = 'b' if m.group(1) else 'span'
    return f'<{tag} data-draw="v" data-source="{m.group(2)}" data-field="{m.group(3)}" data-row="{m.group(4)}"{fmt_attr(m.group(5))}>—</{tag}>'


def pv(m):
    tag = 'b' if m.group(1) else 'span'
    sub = f' data-sub-field="{m.group(5)}" data-sub="{html.escape(m.group(6))}"' if m.group(5) else ''
    return f'<{tag} data-draw="pv" data-source="{m.group(2)}"{sub} data-field="{m.group(3)}"{fmt_attr(m.group(4))}>—</{tag}>'


def sv(m):
    tag = 'b' if m.group(1) else 'span'
    return f'<{tag} data-draw="sv" data-source="{m.group(2)}" data-match="{html.escape(m.group(5))}" data-field="{m.group(3)}"{fmt_attr(m.group(4))}>—</{tag}>'


def th(m):
    extra = (' ' + m.group(4).strip()) if m.group(4) else ''
    return f'<th data-field="{m.group(1)}"{fmt_attr(m.group(2))}{extra}>{m.group(3)}</th>'


def expand(s):
    s = re.sub(r'\[\[pv(!?):([a-z_]+)\.([a-z0-9_]+)(?:\.([a-z0-9]+))?(?:\|([a-z_]+)=([^\]]+))?\]\]', pv, s)
    s = re.sub(r'\[\[sv(!?):([a-z_]+)\.([a-z0-9_]+)(?:\.([a-z0-9]+))?\|([^\]]+)\]\]', sv, s)
    s = re.sub(r'\[\[(!?)([a-z_]+)\.([a-z0-9_]+)\.(\d+)(?:\.([a-z0-9]+))?\]\]', v, s)
    s = re.sub(r'\{\{([a-z0-9_]+)\|([a-z0-9]*)\|([^|}]+)(?:\|([^}]*))?\}\}', th, s)
    s = s.replace('@TB', '<tbody data-draw="tbl"></tbody>')
    return s


out = ''.join(expand(open(f, encoding='utf-8').read()) for f in sorted(glob.glob(os.path.join(HERE, 'parts', '*.html'))))
left = re.findall(r'\[\[[^\]]*\]\]|\{\{[^}]*\}\}', out)
assert not left, left[:5]
open(os.path.join(HERE, 'index.html'), 'w', encoding='utf-8').write(out)
print('index.html', len(out), 'bytes')
