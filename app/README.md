# app/: the interface

Shared by every course. A change here affects all courses, so it needs the maintainer's review
(see `.github/CODEOWNERS`). Course content never goes here; it belongs in `courses/<id>/`.

```
shell.html          page skeleton; build.py fills in the markers @HEAD @CSS @HTML @COURSES @JS
news.json           "Novinky" on Home: changes to the app itself, [{"date": "YYYY-MM-DD", "cs": "…", "en": "…"}],
                    newest first (a course's own news is "news" in its course.json)
css/
  base.css          theme tokens (light + dark), page column, buttons, math
  learn.css         header, course picker, lesson player, keypad, guide reader, figures
  feed.css          feed posts, learn cards and questions in the feed
  path.css          the Learn view as a space map: spiral, twisted grid, black hole, HUD (always dark)
  home.css          the Home view (always dark, like the map)
html/
  home.html         Home view: the cusp, name and tagline; home.js fills in the rest
  learn.html        Learn view, tab bar, course sheet
  feed.html         Feed view
  overlays.html     lesson player, guide reader, toast
js/                 loaded in this order (see build.py):
  fig.js            tiny SVG plotting engine for figures (@, @@)
  answers.js        parsing and checking typed answers: formulas, intervals, sets
  genkit.js         helpers + registry for courses/<id>/generators.js
  (courses/*/generators.js)
  path.js           the Learn map: spiral geometry, twisted coordinate grid, pan & zoom, lesson icons
  feed.js           the cross-course feed
  strings.js        every interface text, per language (cs, en)
  core.js           courses and loading their data, stable ids, progress, spaced repetition, backup and its
                    reminder, "report a problem" links, typesetting (KaTeX → MathML, then fixes for signs,
                    primes and ℝ, line breaks for formulas too wide for a phone, Czech non-breaking spaces),
                    helpers
  guide.js          the guide reader
  player.js         the lesson player (all question kinds), also for single questions from the feed
  map.js            the Learn view: header, the map's stops and card, course picker, admin mode
  home.js           the Home view: next lesson, today's review, stats, "how it works"
  main.js           tabs (Home, Learn, Feed) and start-up
pwa/                service worker template, app icons: the cusp, drawn by make_icons.py (needs Pillow)
vendor/katex/       KaTeX 0.16.9 (MIT) for the offline app
vendor/fonts/       the web fonts, self-hosted (SIL OFL), with fonts.css
```

The modules share one object, `window.CUSP` (defined in `core.js`), and talk through it:
`C.on(event, fn)` / `C.emit(event)`, with the events `progress` (an answer or a finished lesson),
`admin`, `loaded` (a course's data arrived), `course` (the student switched course), `lang` (the
interface language changed) and `migrated` (old progress was moved to the stable ids). The course registry is embedded in
the page (`<script id="courses">`); a course's lessons, feed posts, guide and legacy-id map come
from `<script id="data-<id>">` in `site/` or from `data/<id>.json` in `pwa/` (`C.load(course)`).
Interface texts are in `strings.js`; a course's `lang` picks the language, unless the student has
chosen one in the course menu (*Jazyk rozhraní*, stored as `cusp.lang`). The choice changes only the
interface: lessons and posts stay in the language they are written in. A new language is a new block
in `strings.js` with every key of the others, plus an entry in `LANGS` in `map.js`. That includes the messages
for answers the app can't read (`ans`), which `answers.js` looks up when it needs one. A word that
depends on a number names its forms: `{n|lesson|lessons}` in English (1 | other),
`{n|lekce|lekce|lekcí}` in Czech (1 | 2–4 | 0 and 5+); `C.fmt` picks the right one.

Besides `window.CUSP`, a few modules expose one global each: `CUSP_GEN` (genkit.js, which every
course's `generators.js` calls), `CUSP_ANS` (answers.js), `CUSP_FIG` (fig.js), `CUSP_PATH` (path.js) and
`CUSP_FEED` (feed.js).

**Storage.** Everything a student has is in `localStorage` under `cusp.*` (see the main README).
`cusp.learn` carries a format version `v`: if its shape ever changes, raise `P_VERSION` in `core.js`
and convert old data in `normalize()`. The app used to be called Lemma; `core.js` moves the old
`lemma.*` keys to `cusp.*` once, and the service worker deletes the old `lemma-app-*` caches.
