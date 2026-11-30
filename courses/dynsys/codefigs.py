"""Draw the figures of learn cards that carry their own Python code.

A learn card (or a question) may hold a ```python … ``` block: the program that draws its figure,
shown to students under the figure. This script runs each such block (matplotlib, headless) and
writes what it drew into the item's figure lines, so the figure in the app is the code's output:
@@ lines in a learn card, @ lines in a question. Run it after you change the code in a card:

    python courses/dynsys/codefigs.py            rewrite the figure lines of every item with code
    python courses/dynsys/codefigs.py --check    only report the items whose figures are out of date

Needs numpy, scipy, matplotlib and sympy. One matplotlib figure gives one figure line; the code
should use plain colours ("tab:blue", "tab:pink", "tab:green", "tab:orange", "black", "gray"),
which become the app's def / ex / prf / thm / ink / muted. Converted: ax.plot lines (and their
markers as points), ax.quiver with angles="xy", scale_units="xy" (as segments), ax.fill,
ax.axhline / ax.axvline, ax.text, the limits, set_aspect("equal") and ax.axis("off").
Everything else (labels, legends, titles) is only in the code.
"""
import contextlib
import io
import math
import re
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import to_rgb
from matplotlib.patches import Polygon
from matplotlib.quiver import Quiver

LESSONS = Path(__file__).with_name("lessons.txt")
W, H = 308, 188                       # the plot area of a figure in the app, in px
NAMED = {"def": "#1f77b4", "ex": "#e377c2", "prf": "#2ca02c", "thm": "#ff7f0e", "ink": "#000000", "muted": "#7f7f7f"}


def colour(c):
    """The app colour name closest to a matplotlib colour."""
    r = np.array(to_rgb(c))
    return min(NAMED, key=lambda k: np.sum((np.array(to_rgb(NAMED[k])) - r) ** 2))


def fmt(v, span):
    d = max(0, 3 - math.floor(math.log10(span)))
    s = f"{v:.{d}f}".rstrip("0").rstrip(".") if d else f"{v:.0f}"
    return "0" if s in ("-0", "") else s


def rdp(p, eps):
    """Ramer-Douglas-Peucker: drop points that lie within eps px of the line through their neighbours."""
    keep = np.zeros(len(p), bool); keep[0] = keep[-1] = True
    stack = [(0, len(p) - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1: continue
        d = p[b] - p[a]; n = np.hypot(*d)
        seg = p[a + 1:b] - p[a]
        dist = np.abs(seg[:, 0] * d[1] - seg[:, 1] * d[0]) / n if n else np.hypot(seg[:, 0], seg[:, 1])
        i = int(np.argmax(dist))
        if dist[i] > eps:
            keep[a + 1 + i] = True
            stack += [(a, a + 1 + i), (a + 1 + i, b)]
    return keep


def pieces(x, y, X, Y):
    """Split a curve into finite runs that come near the window; simplify each in pixel space."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    sx, sy = X[1] - X[0], Y[1] - Y[0]
    near = np.isfinite(x) & np.isfinite(y) & (x > X[0] - sx) & (x < X[1] + sx) & (y > Y[0] - sy) & (y < Y[1] + sy)
    ok = np.isfinite(x) & np.isfinite(y)
    keep = near.copy()
    keep[1:] |= near[:-1] & ok[1:]; keep[:-1] |= near[1:] & ok[:-1]     # one point beyond the edge, so lines reach it
    out, run = [], []
    for i in range(len(x)):
        if keep[i]: run.append(i)
        elif run: out.append(run); run = []
    if run: out.append(run)
    res = []
    for r in out:
        if len(r) < 2: continue
        px = np.c_[(x[r] - X[0]) / sx * W, (y[r] - Y[0]) / sy * H]
        k = rdp(px, 0.3)
        res.append((x[r][k], y[r][k]))
    return res


def spec(ax):
    X, Y = ax.get_xlim(), ax.get_ylim()
    sx, sy = X[1] - X[0], Y[1] - Y[0]
    fx = lambda v: fmt(v, sx); fy = lambda v: fmt(v, sy)
    head = [f"x={fx(X[0])}..{fx(X[1])}", f"y={fy(Y[0])}..{fy(Y[1])}"]
    if ax.get_aspect() == 1.0: head.append("aspect=equal")
    if not ax.axison: head.append("axes=off")
    back, items = [], []
    for c in ax.collections:
        if isinstance(c, Quiver):
            if c.scale_units != "xy" or c.angles != "xy":
                raise ValueError('use ax.quiver(..., angles="xy", scale_units="xy", scale=1)')
            u, v = np.ravel(c.U) / c.scale, np.ravel(c.V) / c.scale
            shift = {"tail": 0, "mid": 0.5, "middle": 0.5, "tip": 1, "head": 1}[c.pivot]
            col = colour(c.get_facecolor()[0])
            for (x0, y0), du, dv in zip(c.XY, u, v):
                a, b = x0 - shift * du, y0 - shift * dv
                if X[0] <= x0 <= X[1] and Y[0] <= y0 <= Y[1]:
                    kind = "seg" if c.headlength == 0 or c.headwidth == 0 else "vec"
                    back.append(f"{kind}={fx(a)},{fy(b)},{fx(a + du)},{fy(b + dv)},{col}")
    for p in ax.patches:
        if isinstance(p, Polygon):
            xy = p.get_xy()
            items.append("fill=" + ",".join(f"{fx(a)},{fy(b)}" for a, b in xy) + "," + colour(p.get_facecolor()))
    for ln in ax.get_lines():
        x, y = ln.get_xdata(), ln.get_ydata()
        tr = ln.get_transform()
        if tr == ax.get_yaxis_transform():           # ax.axhline
            items.append(f"hline={fy(y[0])}"); continue
        if tr == ax.get_xaxis_transform():           # ax.axvline
            items.append(f"vline={fx(x[0])}"); continue
        col = colour(ln.get_color())
        if ln.get_linestyle() not in ("None", "", " ", "none"):
            for a, b in pieces(x, y, X, Y):
                items.append("poly=" + ",".join(f"{fx(p)},{fy(q)}" for p, q in zip(a, b)) + ("" if col == "ink" else "," + col))
        if ln.get_marker() not in (None, "None", "", " ", "none"):
            face = ln.get_markerfacecolor()
            open_ = isinstance(face, str) and face.lower() in ("none", "white", "w")
            for p, q in zip(np.atleast_1d(x), np.atleast_1d(y)):
                if X[0] <= p <= X[1] and Y[0] <= q <= Y[1]:
                    items.append(f"{'hole' if open_ else 'pt'}={fx(p)},{fy(q)}")
    for t in ax.texts:
        p, q = t.get_position()
        items.append(f"label={fx(p)},{fy(q)},{t.get_text()}")
    return "; ".join(head + back + items)


def run(code):
    """Run one item's code; return its figure specs and what it printed."""
    plt.close("all")
    shown = plt.show
    plt.show = lambda *a, **k: None
    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(code, "<card>", "exec"), {"__name__": "__main__"})
    finally:
        plt.show = shown
    specs = []
    for n in plt.get_fignums():
        for ax in plt.figure(n).axes:
            specs.append(spec(ax))
    plt.close("all")
    return specs, out.getvalue()


def main():
    check = "--check" in sys.argv
    lines = LESSONS.read_text(encoding="utf-8").split("\n")
    # items: (start line, end line) of each learn card / question
    starts = [i for i, l in enumerate(lines) if re.match(r"^(> |\?!? |## |### )", l)]
    out, i, stale, done = [], 0, [], 0
    bounds = starts + [len(lines)]
    out = lines[:bounds[0]]
    for a, b in zip(bounds, bounds[1:]):
        item = lines[a:b]
        fences = [j for j, l in enumerate(item) if l.startswith("```")]
        if not fences or not re.match(r"^(> |\?)", item[0]):
            out += item; continue
        code, inside = [], False
        for l in item:
            if l.startswith("```"): inside = not inside; continue
            if inside: code.append(l)
        mark = "@@ " if item[0].startswith("> ") else "@ "
        try:
            specs, printed = run("\n".join(code))
        except Exception as e:
            sys.exit(f"lessons.txt:{a + 1} {item[0]}\n  the code failed: {type(e).__name__}: {e}")
        new, inside = [], False
        for j, l in enumerate(item):
            if l.startswith("```"):
                if j == fences[0]: new += [mark + s for s in specs]
                inside = not inside
            if not inside and l.startswith(mark) and not l.startswith("```"): continue
            new.append(l)
        if new != item: stale.append(f"lessons.txt:{a + 1} {item[0]}")
        done += 1
        print(f"{item[0]}: {len(specs)} figure(s)" + (("\n  " + printed.strip().replace("\n", "\n  ")) if printed.strip() else ""))
        out += new
    if check:
        print("\n".join(["Out of date:"] + stale) if stale else f"All {done} items with code are up to date.")
        sys.exit(1 if stale else 0)
    if stale:
        LESSONS.write_text("\n".join(out), encoding="utf-8", newline="\n")
    print(f"{done} items with code, {len(stale)} rewritten.")


if __name__ == "__main__":
    main()
