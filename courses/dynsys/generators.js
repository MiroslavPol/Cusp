/* Random question generators for this course. In lessons.txt, "? gen | name" calls G.name.
   Each generator returns a fresh question object (see app/js/genkit.js for the helpers in K).
   Numbers are small integers, so the answers stay exact. */
CUSP_GEN.define("dynsys", function (K, G) {
  "use strict";
  var P = K.P, ans = K.ans, fr = K.fr, ft = K.ft, inp = K.inp, mc = K.mc, nz = K.nz, pick = K.pick, ri = K.ri;

  function withHint(q, h) { q.hint = h; return q; }
  function mat(a, b, c, d) { return "\\begin{pmatrix}" + a + "&" + b + "\\\\" + c + "&" + d + "\\end{pmatrix}"; }
  // a x + b y as TeX
  function lin2(a, b) {
    var s = "";
    [[a, "x"], [b, "y"]].forEach(function (t) {
      if (!t[0]) return;
      var m = Math.abs(t[0]), body = (m === 1 ? "" : String(m)) + t[1];
      s += s ? (t[0] < 0 ? " - " : " + ") + body : (t[0] < 0 ? "-" : "") + body;
    });
    return s || "0";
  }

  // ---- flows on the line: stability of the equilibria of x' = s (x - a)(x - b)
  G.line_stability = function () {
    var a = ri(-4, 2), b = a + ri(1, 4), s = pick([1, -1]);
    function factor(v) { return v === 0 ? "x" : "(x" + (v < 0 ? " + " + (-v) : " - " + v) + ")"; }
    var f = (s < 0 ? "-" : "") + (b === 0 ? factor(b) + factor(a) : factor(a) + factor(b));
    var stable = s > 0 ? a : b;
    return withHint(inp(P("Which equilibrium of $\\dot x = " + f + "$ is stable?"), String(stable),
      P("The equilibria are $" + a + "$ and $" + b + "$. Between them the right-hand side is " + (s > 0 ? "negative" : "positive") +
        " and outside it is " + (s > 0 ? "positive" : "negative") + ", so the flow points towards $" + stable + "$. The stable equilibrium is $" + stable + "$.")),
      "Find the sign of the right-hand side between the two roots and outside them.");
  };

  // ---- saddle-node of x' = r + a x - x^2: r_c = -a^2/4
  G.saddle_node = function () {
    var a = nz(-5, 5), rc = fr(-a * a, 4);
    var f = "r" + (a > 0 ? " + " : " - ") + (Math.abs(a) === 1 ? "" : Math.abs(a)) + "x - x^2";
    return withHint(inp(P("At which value $r_c$ does $\\dot x = " + f + "$ undergo a saddle-node bifurcation?"), ans(rc),
      P("At the bifurcation $f = 0$ and $f_x = " + a + " - 2x = 0$, so $x^* = " + ft(fr(a, 2)) + "$. Then $r_c = x^{*2} - " + (a < 0 ? "(" + a + ")" : a) + "x^* = " + ft(rc) + "$.")),
      "Solve $f = 0$ and $\\frac{\\partial f}{\\partial x} = 0$ together.");
  };

  // ---- classify the origin of x' = A x
  G.lin_classify = function () {
    var a, b, c, d, tr, det, disc, kind, tries = 0;
    do {
      a = ri(-4, 4); b = ri(-4, 4); c = ri(-4, 4); d = ri(-4, 4);
      tr = a + d; det = a * d - b * c; disc = tr * tr - 4 * det;
      tries++;
    } while ((det === 0 || disc === 0 || (tr === 0 && det < 0) || b * c === 0) && tries < 200);
    if (det < 0) kind = "a saddle";
    else if (tr === 0) kind = "a center";
    else if (disc > 0) kind = tr < 0 ? "a stable node" : "an unstable node";
    else kind = tr < 0 ? "a stable spiral" : "an unstable spiral";
    var all = ["a saddle", "a stable node", "an unstable node", "a stable spiral", "an unstable spiral", "a center"];
    var wrong = all.filter(function (k) { return k !== kind; }).sort(function () { return Math.random() - 0.5; }).slice(0, 3);
    return withHint(mc(P("Classify the origin of $\\dot x = " + lin2(a, b) + "$, $\\dot y = " + lin2(c, d) + "$."), kind, wrong,
      P("$A = " + mat(a, b, c, d) + "$ has $\\tau = " + tr + "$, $\\Delta = " + det + "$ and $\\tau^2 - 4\\Delta = " + disc + "$. " +
        (det < 0 ? "A negative determinant means" : tr === 0 ? "Zero trace with $\\Delta>0$ means" : disc > 0 ? "Real eigenvalues of the same sign mean" : "Complex eigenvalues mean") +
        " the origin is " + kind + ".")),
      "Compute $\\tau = \\operatorname{tr}A$, $\\Delta = \\det A$ and the sign of $\\tau^2 - 4\\Delta$.");
  };

  // ---- period of the nonuniform oscillator theta' = w - a sin(theta)
  G.oscillator_period = function () {
    var w = ri(2, 6), a = ri(1, w - 1), k = w * w - a * a, r = Math.round(Math.sqrt(k));
    var exact = r * r === k ? "2pi/" + r : "2pi/sqrt(" + k + ")", num = (2 * Math.PI / Math.sqrt(k)).toFixed(4);
    return withHint(inp(P("Find the period of $\\dot\\theta = " + w + " - " + (a === 1 ? "" : a) + "\\sin\\theta$."), exact + "; " + num,
      P("$T = \\frac{2\\pi}{\\sqrt{\\omega^2 - a^2}} = \\frac{2\\pi}{\\sqrt{" + w * w + " - " + a * a + "}} = " + (r * r === k ? "\\frac{2\\pi}{" + r + "}" : "\\frac{2\\pi}{\\sqrt{" + k + "}}") + "\\approx" + num + "$.")),
      "Use $T = \\int_0^{2\\pi}\\frac{\\mathrm d\\theta}{\\omega - a\\sin\\theta} = \\frac{2\\pi}{\\sqrt{\\omega^2 - a^2}}$.");
  };

  // ---- Brusselator Hopf point b = 1 + a
  G.brusselator = function () {
    var a = ri(1, 9);
    return withHint(inp(P("For which $b$ does the Brusselator $\\dot x = 1 - (b+1)x + " + a + "x^2y$, $\\dot y = bx - " + a + "x^2y$ undergo a Hopf bifurcation?"), String(1 + a),
      P("At the equilibrium $(1, \\frac b{" + a + "})$ the trace is $b - 1 - " + a + "$ and the determinant is $" + a + ">0$. The trace vanishes at $b = " + (1 + a) + "$.")),
      "Find the equilibrium, then the trace of the Jacobian there.");
  };

  // ---- logistic map: nonzero fixed point and its stability
  G.logistic_fixed = function () {
    var r = pick([fr(3, 2), fr(2, 1), fr(5, 2), fr(4, 3), fr(5, 4), fr(7, 2), fr(10, 3)]);
    var x = fr(r.p - r.q, r.p), lam = fr(2 * r.q - r.p, r.q), st = Math.abs(lam.p) < lam.q;
    return withHint(inp(P("Find the nonzero fixed point of the logistic map $x_{n+1} = " + ft(r) + "\\,x_n(1 - x_n)$."), ans(x),
      P("$x^* = 1 - \\frac1r = " + ft(x) + "$. Its multiplier is $2 - r = " + ft(lam) + "$, so it is " + (st ? "stable" : "unstable") + ".")),
      "Solve $x = rx(1 - x)$ with $x\\ne0$.");
  };

  // ---- similarity dimension of a self-similar set
  G.fractal_dim = function () {
    var c = pick([[2, 3], [3, 5], [4, 3], [3, 2], [5, 3], [2, 5], [8, 3], [4, 5], [5, 4]]), m = c[0], s = c[1];
    var num = (Math.log(m) / Math.log(s)).toFixed(4);
    return withHint(inp(P("A self-similar set consists of $" + m + "$ copies of itself, each scaled down by the factor $" + s + "$. What is its similarity dimension?"),
      "ln " + m + "/ln " + s + "; " + num,
      P("$m = r^d$ with $m = " + m + "$, $r = " + s + "$ gives $d = \\frac{\\ln " + m + "}{\\ln " + s + "}\\approx" + num + "$.")),
      "Solve $m = r^d$ for $d$.");
  };

  // ---- first Lyapunov coefficient from cubic terms only
  G.lyapunov_cubic = function () {
    var p = nz(-3, 3), q = nz(-3, 3), a = fr(6 * (p + q), 16);
    while (p + q === 0) { q = nz(-3, 3); a = fr(6 * (p + q), 16); }
    var kind = a.p < 0 ? "supercritical" : "subcritical";
    function term(c, v) { return (c < 0 ? " - " : " + ") + (Math.abs(c) === 1 ? "" : Math.abs(c)) + v; }
    return withHint(inp(P("Compute the coefficient $a$ (with $\\dot r = \\mu r + ar^3$ in the normal form) for $\\dot x = -y" + term(p, "x^3") + "$, $\\dot y = x" + term(q, "y^3") + "$."), ans(a),
      P("Only $f_{xxx} = " + 6 * p + "$ and $g_{yyy} = " + 6 * q + "$ are nonzero, so $16a = " + 6 * (p + q) + "$ and $a = " + ft(a) + "$: the Hopf bifurcation would be " + kind + ".")),
      "Use $16a = f_{xxx} + f_{xyy} + g_{xxy} + g_{yyy}$ (no quadratic terms here).");
  };
});
