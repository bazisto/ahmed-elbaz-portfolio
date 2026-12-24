# The BAZ site

The portfolio of Ahmed El Baz: four sections, Arabic and English, a page for every project, and an admin that edits all of it from the browser. Plain HTML, CSS and JavaScript modules. No framework, no packages to install, no server to rent. GitHub Pages serves the files as they are.

## Open it on this computer

```
node web/build.mjs
node web/serve.mjs --trial
```

Then open http://127.0.0.1:8793/ahmed-elbaz-portfolio/. The address, the compressed text and the 404 page are the same as on GitHub Pages. With `--trial` the server also answers the admin in GitHub's place: publishing works, but the result stays in `web/local/` on this computer. Delete that folder to start again.

## Where things are

| Path | What it is |
|---|---|
| `content/site.json` | All words, projects, order, colours, picture sizes and films. The only file that content edits touch. |
| `media/` | Pictures (WebP, up to four widths) and films (MP4). A name ends with a hash of its content, so a changed picture gets a new address and nobody sees an old copy. |
| `web/src/render.js` | Turns the content into every page. It runs in Node for the build and in the browser for the admin, so both write the same pages. |
| `web/src/site.css`, `site.js`, `first.js` | Look, menu, viewer, presentation, films. `first.js` runs before the first paint: language, reduced motion, old addresses. |
| `web/src/home.js`, `paper.js` | The home scene. `paper.js` draws the bending sheets with WebGL 2. |
| `web/src/scenes.js` | The living background and the entrance of each section. |
| `web/src/cover.js` | Draws covers and share pictures from live words in the layout of the owner's own covers. |
| `web/src/admin/` | The admin. |
| `web/tools/` | The first import: `cutouts.py` lifts the banner objects off their ground, `covers.mjs` draws missing covers. |
| `web/tests/` | Tests and speed measurements. |

`content/` and `media/` sit at the root of the published branch. On the owner's computer, before the first release, they are `web/content/` and `web/media/`, which Git ignores. `build.mjs` uses whichever is there.

The published folders are `index.html`, `en/`, `ar/`, `admin/`, `app/`, `content/`, `media/`, `404.html`, `sitemap.xml` and `.nojekyll`. Never edit pages in `en/` and `ar/` by hand: the next publish writes them again.

## The four sections

| Section | Branches | Accent | Background | Entrance |
|---|---|---|---|---|
| Brand Design | Logo Design, Visual Identity, Brand Guidelines, Stationery | `#AF77FF` | Pen curves with live handles | A sunburst iris |
| Social Media | Art Direction, Campaigns, Social Posts, Carousels, Stories | `#CEFF00` | A breathing halftone | Dots that swell and shrink |
| Video & 3D | Video Editing, Motion Graphics, 3D Design, 3D Animation, Booth Design | `#FF5E08` | Embers and grinder sparks | A film gate with a hot seam |
| Print Design | Packaging, Gift Boxes, Die-Cuts, Stickers, Paper Bags | `#FF3388` | Die-cut chips turning in the air | Cut paper strips |

Ground `#000`, cream `#FFF7E8`, quiet `#B9B2A6`. Titles in Anton and Changa, text in IBM Plex Sans and IBM Plex Sans Arabic, the small label beside the sunburst in IBM Plex Mono. Fonts are subsets under the SIL Open Font License, see `web/src/fonts/OFL.txt`.

Rules that keep it calm: one path (home, section, project), one menu, a project appears once on a page, films live in Video & 3D and any other project closes with one film at most, no work is cropped.

## Movement

- **Home.** Scroll moves the four covers from a row to a fan to one large cover beside its title. Every position is a function of the scroll position. When scrolling stops, the scene stops there, and scrolling back reverses it.
- **Sections.** Each has its own background and entrance. A pause button stops everything that moves by itself, and the choice stays for the visit.
- **Projects.** The picture that was pressed travels to the project page and back where the browser supports cross-document view transitions. Elsewhere the page simply opens. Pages load normally, so Back, scroll position and sharing a link work as people expect.
- **No GSAP and no Lenis.** The earlier prototype used them for pinning and wheel smoothing. Here the stage is pinned by CSS `position: sticky`, and the scene follows the page with its own short easing. The wheel, touch and keyboard keep their normal behaviour, and each first visit loads about 60 KB less code (59 KB compressed, measured on the prototype's copies of the four files).
- **Reduced motion** keeps every word, picture and button. Without WebGL the covers move as flat pictures. Without JavaScript they are a plain list of links.

## The admin

The login is in the site menu and in the footer, or at `/admin/`. There is no account server. The owner makes a GitHub key once, limited to this repository, and chooses a password. The key is encrypted with the password on that device (PBKDF2, AES-GCM) and is opened in memory after login. It is never in the code or in the repository. The page locks after 45 minutes without use.

The owner sees the real page beside its fields and can change every word, picture, film, project, branch, section, colour, order and link, hide or delete parts, undo, and preview on phone and desktop. New pictures are made light in the browser, in up to three widths. A film can be up to 30 MB, larger ones go in as a YouTube or Vimeo link.

**Publish** writes one commit with only the changed files. Everything arrives or nothing does. If the site changed on another device meanwhile, the admin says so instead of overwriting. Every earlier version can be opened and brought back. Media files are never deleted, so going back always works.

Hidden projects do not appear on the site, but their words stay readable in `content/site.json`, because the repository is public. Delete a project that must stay secret.

## Change the code

After the first release the published branch is the source of truth, because the admin publishes there.

```
git pull
```

Edit `web/src/`, then write the site in place and test it:

```
node web/build.mjs --live
node --test "web/tests/*.test.mjs"
node web/serve.mjs --dir .
```

`--live` rewrites pages and `app/`. It leaves `content/` words and `media/` as they are. Commit the result together with the change in `web/src/`.

## Tests

| Command | What it checks |
|---|---|
| `node --test "web/tests/*.test.mjs"` | 26 checks in Node: pages, links, languages, old addresses, sizes, and the admin's publish, conflict, undo and key messages against a stand-in GitHub. |
| `node web/tests/browser.mjs` | 19 jobs in Edge that use the site like a visitor: every page in four screens, every media file, home, entrances, Back, viewer, presentation, films, strips, menu, keyboard, reduced motion, no script, admin login. Needs `serve.mjs --trial` running and Playwright in `docs/qa`, a folder that only the `redesign/v2` branch has. |
| `node web/tests/browser.mjs --url <address>` | The same on the published site. Of the admin only the login page is opened. |
| `node web/tests/speed.mjs` | First load and frame rate. |

Measured on 25 December 2026 in Edge on Windows with emulated phones:

| | Phone, slow 4G and a 4× slower processor | Desktop, slow 4G |
|---|---|---|
| First paint | 0.8 to 1.0 s | 0.5 to 0.7 s |
| Main picture | up to 2.5 s | 0.5 to 3.4 s |
| First open | 340 to 740 KB | 370 to 670 KB |
| Layout shift | up to 0.013 | up to 0.013 |
| Frames while scrolling | 60 per second, home 57 | 60 per second |

Slow 4G here means 1.6 Mbit/s and 150 ms. The page checks were also run once on a copy with much longer words in every field, in both languages, and nothing left the screen. Not tested: a physical phone, Safari and Firefox.
