# Independent mobile and tablet portfolio

## Architecture

`app/page.tsx` selects exactly one dynamically imported presentation with a
`matchMedia` external store. The same URL and existing section anchors work for
all devices.

- **Below 700px:** dedicated phone composition.
- **700–1199px:** the mobile presentation uses intentional tablet compositions:
  split hero and biography, paired education/experience records, a three-column
  artwork grid, wider project slides, paired credentials and a split contact area.
- **1200px and above:** the established desktop presentation, moved to
  `components/desktop/DesktopPortfolio.tsx`.

The breakpoint is based on viewport width, not user-agent detection. Changing
viewport across 1200px unmounts the old presentation and its effects. Desktop
cursor effects moved out of the global layout into the desktop branch. The
existing intro, wheel, GitHub 3D graph, animation budget and desktop interactions
remain in that branch.

Server output and the first hydration render use the same small loading shell.
The browser selects the presentation before mounting either tree. This avoids
hydration mismatch and speculative desktop animations on phones. Tradeoff:
portfolio body content is rendered after JavaScript starts; metadata and fonts
remain server-rendered. Resizing across the presentation breakpoint resets
presentation-local state (including an unsent form).

All mobile styling lives in `components/mobile/mobile.module.css`. Neither
`app/globals.css` nor existing desktop style attributes were changed.

## Content inventory and ownership

`lib/portfolio.ts` is the canonical source consumed by both presentations.

| Content | Original owner | Shared data / mobile presentation |
|---|---|---|
| Identity, assets, destinations | Page, StatsCard, HireMeModal | `identity` |
| Biography | Page rich text | `biography` text fragments; desktop rich wrappers retained |
| 2 education records | About | `backgroundRecords[0..1]`; education cards |
| 2 experience records | About | `backgroundRecords[2..3]`; separate experience section |
| 4 expertise categories / 24 category entries | Expertise | `EXPERTISE_DATA`; keyboard-accessible category tabs |
| 6 projects | Page | `projects`; native scroll-snap gallery |
| 5 credentials | Credentials | `CREDENTIALS`; preview cards and native dialog |
| 4 career goals | Page | `timeline`; one vertical timeline entry per goal |
| Hero statistics | StatsCard | `heroStats` |
| Additional statistics | StatsMarquee | `portfolioStats`; expandable numbers panel |
| Professional roles | TypewriterTitle | `roles`; readable role list |
| Technology index | BottomTicker | `tickerItems`; expandable footer index |
| Build pillars and capabilities | Unused page arrays | Retained in shared data, not discarded |

The unused `TechnologyArsenal` component was not mounted in the original page.
Its source is preserved. The active `stack` anchor belongs to Expertise.

The original statistics have different wording/counts in the hero and marquee
(for example, “12+ Projects Shipped” and “10+ PROJECTS BUILT”). Both sets are
preserved as supplied rather than silently reconciling factual claims.

The timeline duplication was **rendering**, not duplicate data. In the original
`JourneyTimeline`, right-side nodes also render in the left column below `md`.
Desktop markup remains intact; the independent mobile timeline maps the four
canonical records once.

## Interaction and accessibility

- Compact sticky brand/menu bar; no bottom hamburger or floating social dock.
- Native modal navigation with an explicit Tab wrap, Escape support, background
  scroll lock, focus restoration and original section anchors. Anchor targets
  clear the sticky header.
- Projects support native touch scrolling, previous/next buttons, individual
  indicators, arrow keys on the gallery and an announced slide position.
- All project image, category, description, technology, year, status and original
  live/GitHub destinations are retained.
- Certificate previews open in a native dialog, with a full-resolution image
  link and a zoom-and-pan viewport. Original descriptions, skills and verification links
  are retained.
- Expertise tabs support arrows, Home and End. Original engineering artwork is
  extracted into `components/artwork/EngineeringIllustration.tsx`. Desktop uses
  its original animated elements; mobile uses static SVG elements, preserving
  the full diagrams without animation controllers or tiny replacement icons.
- Hire/contact navigation leads to the dedicated contact section. Inputs have
  labels, autocomplete, 16px text, appropriate keyboards, per-field accessible
  errors and first-invalid-field focus. Submission uses the unchanged
  `sendContactInquiry` delivery path.
- Social and résumé links remain in the document footer and contact area.

## Mobile performance

Only one small 2D canvas is mounted. The mobile Dino uses pre-sized sprites from
`public/sprites/runner` (about 70KB per visit) and a capped 1.5 DPR; see
[DINO_GAME.md](DINO_GAME.md). It pauses outside
the viewport and in background tabs, and draws a single still frame under reduced motion. Its scene has
reserved dimensions and a touch/keyboard jump action.

Expertise illustrations are static on mobile. The project wheel, GitHub WebGL
scene, desktop cursor effects and genie modal do not mount or load in that branch.
Images use Next Image with explicit aspect ratios and sizes; below-fold images
use lazy loading. GitHub data loads only near its section and uses the existing
cached server action. The mobile alternative provides year selection, monthly
activity summaries, daily contribution details and the original profile link.
No contribution counts are fabricated when fetching fails.

## Validation evidence

Local evidence is retained in the ignored `scratch/mobile-qa/` directory:

- `before-{width}-{section}.png`: desktop baselines captured **before edits**.
- `after-{width}-{section}.png`: desktop comparisons at 1280, 1440 and 1920px.
- `baseline.json`, `desktop-after.json`, `desktop-comparison.json`: all nine
  measured desktop sections have zero width and height deltas at all three sizes.
  Static content matches. Hero typewriter and GitHub month-label readiness are
  time-dependent and are reported separately.
- `desktop-style-audit.json`: all **519** inspected desktop class/style attributes
  match the original, including the extracted artwork.
- `pixel-comparison.json`: static screenshot areas agree. Education crops have
  zero changed pixels at all three desktop sizes. Time-varying artwork, headings,
  tickers, clocks and cursor overlays are not deterministic screenshot targets.
- `mobile-{width}-{section}.png`, `verified-{width}-hero.png`: actual Chrome
  captures across the requested device sizes.
- `interactions.json`: menu focus/Escape/anchors, keyboard carousel, injected
  native touch swipe, all expertise categories, certificate dialog, form errors,
  content counts and breakpoint switching.
- `performance.json`: reduced motion, manual/offscreen canvas pause, and no
  desktop/WebGL resource requests on mobile.
- `browser-tests.txt` and `production-browser-tests.txt`: repeatable viewport and
  interaction suite output against development and production servers.

The browser check uses local Chrome because the native computer-use pipe was
unavailable. These are emulated viewports, not physical iOS/Android device tests.

### Commands

```text
npm run dev
npx tsc --noEmit
npx eslint app/page.tsx components/mobile lib/portfolio.ts tests/mobile-portfolio.browser.mjs
node --test tests/contact.test.cjs
npm run build
```

The optional repeatable Chrome suite is
`tests/mobile-portfolio.browser.mjs`. Run with an existing Playwright installation
in the test environment; no application dependency was added. If Playwright is
outside this checkout, set `PLAYWRIGHT_MODULE` to its absolute `index.mjs` path.
`PORTFOLIO_TEST_URL` defaults to `http://localhost:3000`.

```powershell
$env:PLAYWRIGHT_MODULE = 'C:/path/to/playwright/index.mjs'
node --test tests/mobile-portfolio.browser.mjs
```

### Existing limitations

- Repository-wide ESLint was already failing before implementation (legacy
  imperative animation code, explicit `any`, CommonJS utility scripts, etc.).
  The new mobile code passes lint. The full remaining errors are recorded in
  `scratch/mobile-qa/lint-final.json`; lint rules were not weakened and unrelated
  desktop animation code was not rewritten to conceal those failures. Generated
  `scratch/` QA artifacts are excluded from ESLint, matching their Git ignore.
- `NEXT_PUBLIC_WEB3FORMS_KEY` is absent in this local checkout. The browser form
  correctly reports this and exposes direct email. Successful, rejected, malformed
  and network-failed delivery paths pass the existing sender tests. Browser tests
  intercept submission requests; no real inquiry was sent. Configure the existing
  environment variable and rebuild for live submission.
- Original external live-project, GitHub, LinkedIn verification and social URLs
  are retained; third-party availability and account access are not guaranteed.
- Full pixel equality cannot be claimed for random/live desktop animations.
  Static composition and style parity are verified without reducing those effects.

No assets were replaced and no dependencies were added. Production deployment is
a separate, manual step.

## Independent final review

A second reviewer verified the implementation before it was committed.

- **Clean production build:** the exact working-tree files were copied into an
  isolated folder with no `.next` cache and built with `npm run build`. It
  passed. One earlier attempt failed inside `next/font/google` while downloading
  Google Fonts (`loader.js:122`, a font URL without a file extension); the retry
  passed with no code change. This is a build-time network dependency, not a code
  regression.
- **TypeScript:** `npx tsc --noEmit` passes.
- **ESLint:** whole repository 87 errors / 39 warnings, against 88 / 39 at the
  previous commit. No new rule violations; every finding moved with its code
  (`app/page.tsx` → `components/desktop/DesktopPortfolio.tsx`, Expertise →
  extracted artwork). All new mobile files are clean.
- **Browser suite:** 11/11 pass against the production build. Two assertions were
  strengthened: the overflow check now lifts the global `overflow-x: clip` (it
  previously could never fail), and phones/tablets must create no WebGL context
  (chunk-name matching cannot detect desktop code in hashed production chunks).
- **Ten viewports** (360, 375, 390, 402, 440, 768, 1023 touch; 1280, 1440, 1920
  mouse): with the global clip disabled, nothing overflows at any phone or tablet
  size; only a `2d` canvas is created; no three.js, react-three-fiber, genie,
  wheel or html-to-image code is loaded; no console messages; no tap target under
  44px; no text under 11px; no clipped headings; no duplicate ids. Menu
  navigation moves focus to the target section, 84px below the top bar. With
  reduced motion, or with the Dino off-screen, the presentation requests no
  animation frames.
- **Desktop regression against the previous commit's production build:** identical
  page height, section boxes, all 23 heading boxes and page text at 1280, 1440
  and 1920 (apart from the time-dependent typewriter). Static sections are
  pixel-identical once the live clock and moving ticker bands are excluded;
  animated sections differ only by animation phase. At 1920 the previous build's
  About portrait never loaded during testing, while this build loads it.
- **Fix made during review:** at 700px and wider the carousel's live position
  counter was hidden with `visibility: hidden`, which also removed it from the
  accessibility tree. It is now visually hidden but still announced.

Notes for whoever tests next: AdGuard on the review machine injects user scripts
into every page (including localhost), which adds animation-frame activity and
extra scripts to measurements; exclude it when profiling.
