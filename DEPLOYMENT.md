# Portfolio and FreeBoard deployment

The GitHub Pages workflow publishes this portfolio at `https://ataullha.github.io/`
and FreeBoard at `https://ataullha.github.io/FreeBoard/`. The FreeBoard whiteboard
link beside Classroom resources, in the Contact section, opens the hosted
application. Classroom retains its existing Google Drive destination.

The workflow builds FreeBoard from the `Ataullha/FreeBoard` repository, runs its
formatting, TypeScript, test, production-build and production-dependency checks,
and copies the static output into `FreeBoard/`. Its relative asset URLs, manifest
and service-worker scope support that subdirectory. FreeBoard itself needs no
backend or runtime CDN.

## Publish changes

- A push to this repository's `main` branch rebuilds and publishes the portfolio
  and the latest FreeBoard `main` branch.
- After a change made only in `Ataullha/FreeBoard`, open this repository's
  **Actions → Publish portfolio and FreeBoard → Run workflow**. Use `main`, or a
  reviewed FreeBoard tag or commit, in `freeboard_ref`.
- GitHub Pages settings must use **GitHub Actions** as the publishing source.
- Build jobs have read permissions. Only the deployment job can publish Pages;
  GitHub supplies its short-lived deployment token.

**FreeBoard must be readable by the workflow.** The "Check out FreeBoard" step
sends no credentials, so it works only while `Ataullha/FreeBoard` is public. If
that repository is private, the step fails and nothing is published, not even the
portfolio. The fixes are to make the repository public, or to give the checkout a
read-only token: create a fine-grained personal access token with **Contents:
read** on `Ataullha/FreeBoard` only, store it as the Actions secret
`FREEBOARD_TOKEN`, and add `token: ${{ secrets.FREEBOARD_TOKEN }}` to that
checkout step's `with:` block.

Existing visitors receive a FreeBoard update through **Save & restart**. Saved
boards use browser storage on this website origin and survive application-cache
updates. Visitors should download editable backups for important boards.

FreeBoard's source, license, setup and verification report live in the
[`Ataullha/FreeBoard`](https://github.com/Ataullha/FreeBoard) repository. The
portfolio itself retains its existing content and rights notices.

## Application address

FreeBoard is published only at `/FreeBoard/`. The earlier `/FreePod/` deployment
and its compatibility redirect have been removed from the site. The workflow
checks that the published artifact contains no `FreePod` directory. The portfolio
link and source repository link to `/FreeBoard/`.

Saved boards remain in the same origin's IndexedDB; removing the old deployment
does not clear browser storage. Use the FreeBoard address for future visits.

## Editing the portfolio

The portfolio is plain HTML, CSS and a little JavaScript. There is no build step
and nothing to install. The page makes no third-party requests: fonts, scripts and
images are all served from this repository.

- `index.html` holds all of the content. Each part of the page is a
  `<section id="...">`.
- `assets/style.css` holds the styling: light and dark themes, the responsive
  layout, a print stylesheet and support for reduced motion, high contrast and
  forced-colour modes. Colours and spacing are custom properties near the top.
- `assets/main.js` holds the behaviour: theme toggle, menu, current-section
  highlight, publication search and filters, copy buttons and the verse of the day.
- `cv/Md_Ataullha_CV.pdf` is the file behind the Download CV button. Replace it to
  update the CV.
- `images/portrait-240|480|800.webp` and `.jpg` are the photo in the introduction,
  cropped from `images/profile.jpg`. Add a matching set of sizes if you change the
  photo, and keep the `srcset` lists in `index.html` (the preload link and the
  `<picture>`) in step.
- `images/og-image.jpg` (1200 × 630) is the preview shown when the site is shared.
  `favicon.svg`, `favicon.ico` and `apple-touch-icon.png` are the icons.
- `robots.txt` and `sitemap.xml` describe the site to search engines, and `404.html`
  is the page GitHub Pages shows for an unknown address.
- To add a publication, copy an existing `<li class="pub">` in the publications
  list, set `data-type` to `journal`, `conference` or `preprint`, set the year in
  `.pub-year`, and edit the text. Search, the filter counts and Copy citation pick
  it up automatically. Put an accepted but unpublished paper's status at the end of
  its venue line, for example `(to appear)`. A note that should show on the page
  but stay out of the copied citation goes in a `<span class="pub-note">` beside
  the tag.
- To preview locally, run `python3 -m http.server` in this folder and open
  `http://localhost:8000`.

## Verse of the day

The band under the introduction shows one Quran verse a day: the Arabic text, an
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
fallback font and then jump.

## Fonts

Newsreader (headings and text), Source Sans 3 (buttons, labels and other interface
elements) and Amiri Quran (Arabic) are served from `assets/fonts/` as WOFF2 files,
used unmodified. All three are
licensed under the SIL Open Font License 1.1; the licence text is in
`assets/fonts/OFL.txt`. `style.css` declares a size-adjusted local fallback for each
Latin face so the layout does not shift while the web fonts load.
