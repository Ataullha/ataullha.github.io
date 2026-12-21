# Portfolio and FreeBoard: hosting and maintenance

This repository is the whole website. GitHub Pages serves it as it is: the portfolio
at `https://ataullha.github.io/` and the FreeBoard whiteboard at
`https://ataullha.github.io/FreeBoard/`. There is no build step for the portfolio and
no workflow to run.

## How it is published

- **Settings → Pages → Build and deployment → Source: "Deploy from a branch",
  Branch: `main`, folder `/ (root)`.** Merging or pushing to `main` publishes the
  site within a minute or two. The run called "pages build and deployment" under
  **Actions** is GitHub's own and is the one to check if a change does not appear.
- `.nojekyll` (an empty file in the root) stops Pages from running Jekyll. Without it
  GitHub would silently drop every file whose name starts with an underscore, and
  FreeBoard has some (for example `FreeBoard/assets/_commonjsHelpers-….js`), so the
  whiteboard would load blank. Do not delete it.
- Do not switch the Pages source to "GitHub Actions" unless you also add a workflow
  that deploys the site; with no workflow, nothing is published.

**Why the old workflow is gone.** Until December 2026 a workflow (`pages.yml`) checked
out the `Ataullha/FreeBoard` repository during every deployment, built it, and
published it next to the portfolio. That repository is private, and the checkout step
sent no credentials, so from 16 November 2026 every run failed at that step. The
portfolio kept being published only because Pages had an earlier successful build,
and `/FreeBoard/` was missing. FreeBoard is now committed here as a finished build
(next section), so nothing depends on a private repository at publishing time.

## FreeBoard

FreeBoard is an offline-first whiteboard (React and Excalidraw) that runs entirely in
the browser: no backend and no runtime CDN. Its relative asset URLs, manifest and
service worker are scoped to `/FreeBoard/`. It is linked from the introduction (the
row of profile links) and from the Teaching section, under "Teaching resources".

The copy in `FreeBoard/` is a production build of
[`Ataullha/FreeBoard`](https://github.com/Ataullha/FreeBoard), commit `bdf2d2f`
(21 October 2026, the latest `main` on 9 December 2026). `scripts/freeboard-source.txt`
records the exact commit and the build date.

**To update FreeBoard.** Needs Node 22.12 or newer and npm.

```bash
git clone https://github.com/Ataullha/FreeBoard ../FreeBoard-src   # or `git pull` in an existing checkout
scripts/update-freeboard.sh ../FreeBoard-src
git add FreeBoard scripts/freeboard-source.txt .nojekyll
git commit -m "Update FreeBoard"
```

The script runs FreeBoard's own checks (formatting, TypeScript, tests, production
build and `npm audit --omit=dev --audit-level=high`), replaces `FreeBoard/` with the
new build, removes the `_headers` file that only Cloudflare and Netlify understand,
keeps `.nojekyll` in place and rewrites `scripts/freeboard-source.txt`. If the audit
reports high or critical advisories it stops without changing anything; after you have
judged that they do not affect the built app, run it again with
`ALLOW_AUDIT_FAILURE=1`.

**Advisories on the current build.** When this build was made the audit reported two
advisories in FreeBoard's dependencies: `cross-spawn` (critical, a Windows-only
problem in command-line tooling that is not part of the shipped browser bundle) and
`dompurify` up to 3.4.18 (high, in an option, `SAFE_FOR_TEMPLATES`, that the bundle
never turns on). The build was therefore published with `ALLOW_AUDIT_FAILURE=1`. The
proper fix is `npm audit fix` in the FreeBoard repository, a commit there, and then
running the script again.

Each build adds about 24 MB to this repository, and Git keeps every earlier build, so
update it when FreeBoard actually changes rather than routinely.

Visitors who already have FreeBoard installed receive an update through **Save &
restart**. Saved boards live in the browser storage of this website's origin and
survive application-cache updates; visitors should still download editable backups of
boards that matter. FreeBoard's source, licence, setup and verification report are in
its own repository. FreeBoard is published only at `/FreeBoard/`; the earlier
`/FreePod/` address has been removed.

## Editing the portfolio

The portfolio is plain HTML, CSS and a little JavaScript. Nothing needs installing.
The page makes no third-party requests: fonts, scripts and images are all served from
this repository.

**How the page is organised.** It is ordered for someone deciding whether to hire or
shortlist: the introduction (name, role, a short summary, the Download CV and Email
buttons, an "Open to academic opportunities" line and the profile links), then **At a
glance** (the facts a committee looks for, with the **Recent** list beside it), the
verse of the day, **Research**, **Publications**, **Teaching** (courses, the teaching
certificate, student supervision and teaching resources), **Experience**, **Education**,
**Service and honors** and **Contact** (with references). Four things are typed by
hand and go stale, so check them whenever you change something else:

- the "At a glance" list (`<div class="glance">`), which holds counts (publications,
  supervised teams and students) and the current position;
- the **Recent** list (`<ol class="news-list">`): add the newest item at the top and
  drop the oldest once there are more than six;
- the line "Open to academic opportunities and research collaboration." in the
  introduction (`<p class="open-to">`): delete it when it stops being true;
- "Last updated" in the footer.

**The look.** It is deliberately plain: a flat, ruled layout on warm off-white (a
near-black in dark mode), one green accent, serif headings and every corner square.
There are no shadows, gradients, blur, pills, badges, icons, counters or animated
effects, and a pointer or keyboard focus only inverts a colour or draws an outline.
`border-radius: 0` is set once for every element in the first rules of `style.css`;
keep it that way when adding styles.

- `index.html` holds all of the content. Each part of the page is a
  `<section id="...">` with a short title in a left column that stays in view while
  its section scrolls past (on phones the title sits above the content).
- `assets/style.css` holds the styling: the light and dark themes (colours, spacing
  and fonts are custom properties at the top), the responsive layout, the styles for
  visitors with JavaScript off, a print stylesheet, and support for reduced motion,
  high contrast and forced-colour modes.
- `assets/main.js` holds the behaviour: the theme toggle, the phone menu, the
  current-section highlight, the publication search, filters and Copy citation
  buttons, the Copy address button, the Print this page button and the verse of the
  day. Everything except the verse of the day also works without JavaScript (the
  search, filters and the copy and print buttons are simply left out).
- `cv/Md_Ataullha_CV.pdf` is the file behind the Download CV button (in the header, the
  introduction, the phone menu and the Contact section). Replace it to update the CV.
  It is a separate document, typeset outside this repository, so it does not change
  when the page does: update it after changing publications, positions or teaching. It
  does not include the student supervision list. It also carries a home address and a
  referee's phone number that the web page deliberately leaves out; check what you are
  publishing before you replace it.
- **Printing.** The Print this page button (Contact section) and the browser's own Print
  command use the print stylesheet at the end of `style.css`, which turns the page
  into a plain A4 CV of about seven pages: it hides the header, the verse of the day,
  At a glance, Recent, the buttons and the link cards, shows a one-line contact
  header under the name (`<p class="print-contact">` in the introduction, hidden on
  screen) and keeps each entry together on a page. Give anything that should appear
  on screen only the class `no-print`.
- **The portrait** is an illustration, not a photograph, and it keeps its own soft
  background in both themes. Two master files live in `images/source/`, the same
  drawing at the same size (2:3): `ataullha-cutout.webp` (the figure alone, on a
  transparent background) and `ataullha-background.webp` (the figure on its
  background). The page shows the figure over a background that follows the colour
  scheme:
  - `ataullha-480.webp`, `-800.webp` and `-1024.webp` are the whole figure, shown
    from 960px up in a tall 3:4 card; `ataullha-wide-512.webp`, `-768.webp` and
    `-1024.webp` are a head-and-shoulders crop, shown below 960px in a short 5:4
    window (it cuts the download on phones with sharp screens by almost half). All are
    transparent, so one set serves both themes.
  - `ataullha-bg-light.webp` is the drawing's real background, continued smoothly
    behind the figure. `ataullha-bg-dark.webp` is the same background re-toned for
    dark mode (the same soft glow behind the head, laid over a dark sage). They are
    small lossless files that `.art-frame` in the stylesheet paints behind the
    figure through the `--portrait-bg` variable, which the light and dark theme
    blocks set. This follows the system setting and the Dark mode button alike, and
    the other theme's background is fetched in the background after the page loads
    (`main.js`) so a switch is instant. `--panel` is the plain colour shown for a
    moment before a background arrives.

  To change the portrait, replace the two files in `images/source/` with a new pair
  (same size, 2:3, drawn identically) and run

  ```bash
  pip install pillow numpy
  python3 scripts/make-portrait-sizes.py
  ```

  which rewrites all eight WebP files. The dark background's colour and how much of
  the light one's glow it keeps are the `DARK_BASE` and `DARK_GAIN` constants at the
  top of that script; it prints each backdrop's average colour when it runs, and
  `--panel` in `style.css` (light and dark) should be set to those values. If the new picture sits differently in the frame, adjust the
  crop rows in the script, the `object-position` rules on `.art-frame img` and the
  matching `background-position` on `.art-frame` in `style.css` (8% from the top on
  wide screens; below 960px the image is at 0% and the background at 9.1%, which
  lines the glow up with the head in the cropped window). The `<picture>` in the
  introduction, the preload links in the `<head>` and the `image` field in the
  JSON-LD block (which names `images/source/ataullha-background.webp`, so search
  engines get the avatar with its backdrop) name these files, so only touch them if
  you change the file names or sizes. The earlier real photograph and the previous olive-toned version of the
  drawing are no longer shipped; they only survive in the Git history.
- `images/og-image.jpg` (1200 × 630) is the preview shown when the site is shared:
  the name in the serif face beside the portrait on its own light background, with a
  green bar across the top. It is a finished picture; replace the file to change it.
  `favicon.svg`, `favicon.ico` and `apple-touch-icon.png` are the icons: a white "A"
  with a green crossbar on a near-black square (the SVG switches to a light square in
  dark mode). All of them have square corners.
- `robots.txt` and `sitemap.xml` describe the site to search engines, and `404.html`
  is the page GitHub Pages shows for an unknown address. It uses the same stylesheet.
- To add a publication, copy an existing `<li class="pub">` in the publications
  list, set `data-type` to `journal`, `conference` or `preprint`, set the year in
  `.pub-year`, and edit the text. Search, the filter counts and Copy citation pick it
  up automatically. For an accepted but unpublished paper, put `(to appear)` at the end
  of its venue line and add `<span class="tag tag-soft">To appear</span>` after the type
  tag; remove both when it is published. A note that should show on the page but stay
  out of the copied citation goes in a `<span class="pub-note">` beside the tags. Then
  correct the publication counts in "At a glance" and the Recent list.
- To add a supervised team, copy an `<article class="entry">` in "Student
  supervision" (`#supervision`, inside the Teaching section) into its semester. Each
  semester is an `<h4 class="sem-title">` followed by a `<div class="timeline">`,
  newest semester first, so a new semester is a copy of that pair placed above the
  others. Put `Thesis` or `Project` in `.entry-meta`, the students' names in
  `.entry-title` (each name in a `<span class="person">`, with the comma that follows
  it inside the span so a wrapped line never starts with a comma; the last name has
  none) and `Supervisor`, or `Co-supervisor with <span class="person">Name</span>`, in
  `.entry-org`. Leave student ID numbers out. When the team's paper is published,
  add `<span class="tag tag-published">Paper published</span>` straight after the
  type, inside `.entry-meta` (`Thesis<span class="tag tag-published">Paper
  published</span>`): that is the green label, and the key at the top of the section
  ("Green means a paper from the team's work has been published") refers to it. The
  label says so in words, so colour is never the only signal; in print it becomes a
  black outline. Then correct the team, student and published counts in "At a glance".
- The header holds the brand, seven section links, the Download CV button and the
  theme toggle on one line from 1080px up, because the gap between links narrows a
  little near that width (`.nav-list` in `style.css`); below that a Menu button opens
  a panel, which also lists Download CV. Another link would need a wider breakpoint
  for the menu button: `1079px` and `1080px` appear in `style.css` and in `main.js`.
- To preview locally, run `python3 -m http.server` in this folder and open
  `http://localhost:8000`.

## Verse of the day

The band between At a glance and the Research section shows one Quran verse a day: the Arabic text, an
English translation, the reference, and buttons to browse the previous or next
day, copy the verse, or read it in context on quran.com. Without JavaScript the
band is hidden and the rest of the page is unchanged.

**How the day's verse is chosen.** `assets/verses.js` holds a fixed list in a
pre-shuffled order (139 entries from 61 surahs, no two neighbours from the same
surah or theme). `assets/main.js` counts the days since 1 January 1970 using the
visitor's own calendar date and shows entry `day mod 139`. Everyone sees the same
verse on the same date, it changes at the visitor's local midnight, and each verse
comes round about every four and a half months. Nothing is stored and nothing is
sent anywhere.

**Where the text comes from.** None of it is typed by hand.

- Arabic: the Uthmani text of the [Tanzil Project](https://tanzil.net), licensed
  under Creative Commons Attribution 3.0. The licence requires the credit, which
  is shown under every verse and repeated at the top of `assets/verses.js`; keep
  both. Each verse was compared letter by letter with three independent copies of
  the text before it was added. The only changes are removing the basmala that some
  datasets put in front of a surah's first verse, and removing the Rub el Hizb
  sign, which marks a division of the text and is not part of any verse.
- English: Saheeh International, taken from two independent copies and compared.
  Only the typography was adjusted (curly quotation marks, en dashes, and a tidy
  ending where an excerpt stops mid-sentence); no word was changed. Its publisher's
  reuse terms were not checked when it was added. If you need that settled, replace
  the English with a translation whose terms you have confirmed (the Pickthall
  translation is in the public domain, for example), and update the credit line in
  `index.html`, the `translation` field and the header comment in `verses.js`.

**Adding, replacing or removing verses.** Edit `assets/verses.js`. Each entry is

```js
{"s":13,"n":"Ar-Ra'd","p":[[28,"Arabic text","English text"]]}
```

where `s` is the surah number, `n` its transliterated name as shown on the page, and
`p` a list of `[ayah number, Arabic, English]` for one verse or a few consecutive
ones. Copy the Arabic and English from the sources above rather than retyping, leave
out the ayah-end sign (the script draws it), and do not start a surah's first verse
with the basmala. Adding or removing an entry changes the list length, so it changes
which verse falls on every future date; that is harmless, just not predictable.

**Arabic font.** The text is set in Amiri Quran (`assets/fonts/amiri-quran-400.woff2`),
which carries the full set of Quranic marks and the ayah-end medallion. The page
waits briefly for it before showing the verse, so the text does not appear in a
fallback font and then jump. The verse band reserves a little less than the height of a
typical verse (`--verse-body-min` in `style.css`, the lower quartile of all 139 verses
measured at each width), so the sections below move only slightly when the verse is
filled in and there is no empty gap under a short verse. If you add or replace verses,
the figures are still close; measure again only if you add much longer ones.

## Fonts

IBM Plex Serif (headings, names, titles and the English verse), IBM Plex Sans (body
text and interface) and Amiri Quran (Arabic) are served from `assets/fonts/` as WOFF2
files, used unmodified: Plex Serif in regular, italic and semibold, Plex Sans in
regular and semibold. All of them are licensed under the SIL Open Font License 1.1; the
licence text is in `assets/fonts/OFL.txt`. `style.css` declares a size-adjusted local
fallback for each Latin face so the layout does not shift while the web fonts load.
