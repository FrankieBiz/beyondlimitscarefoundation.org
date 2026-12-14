# Agent Handoff

## 2026-10-22 — Claude: mobile-first visual redesign (css/v2-theme.css, js/v2-main.js, all 8 pages)

State: done, `npm run verify` passes. No remote is configured on this repo, so nothing has been pushed.

### Decisions other agents should respect
- **Motion is compositor-only.** Animate `transform`, `opacity`, and the individual `translate` / `scale` / `rotate`
  properties. Do not animate `width`, `left`, `padding`, `max-height` or `box-shadow`. (Accepted exceptions: tiny
  `color` fades, the form focus ring, and the accordion's `grid-template-rows` height track.)
- **Hover is gated** behind `@media (hover: hover) and (pointer: fine)`; press feedback lives on `:active`.
- **No preloader, no page-exit script.** Both delayed every load / navigation and the exit fade left the page
  blank after Back (bfcache). Page transitions are CSS `@view-transition`. Do not reintroduce link-click
  interception in JS.
- **Orange buttons use dark ink** (`--color-text-main` on `--color-accent`): white on `#e07a2f` is 3.0:1 (fails AA).
  Hover goes *lighter* (`--color-accent-bright`). Orange *text/links* on light backgrounds use `--color-accent-text`
  (`#b8560f`, 4.6:1). To go back to white labels, the button background must be darkened to roughly `#b8560f`.
- `--color-text-muted` nudged `#5e7368` -> `#586d62` so it clears 4.5:1 on `--color-bg-alt`.
- **Reveal-on-scroll only hides content under `@media (scripting: enabled)`**, so no-JS visitors see everything.
  Stat counters ship their real values in HTML; JS replays them from 0.
- Decorative `.blob`s bleed past the viewport; `.section` clips them (`overflow: clip`). Removing that clip
  widens the layout viewport on phones and pushes the hamburger off-screen.
- Touch targets are >= 48px (`--touch-min`); inputs are 16px (stops iOS zoom). Inline links inside sentences are exempt.
- Mobile nav is a right-hand drawer (`.mobile-menu` > `.mobile-menu-scrim` + `.mobile-menu-panel`), same markup on
  every page, breakpoint 900px.

- **No custom cursor.** Restored native OS/browser pointer across the site by removing `.cursor-dot`, `.cursor-outline`, `custom-cursor-active`, and associated `mousemove` listeners.
- **Single `<h1>` per page.** Normalized `donate.html` so all 8 pages strictly adhere to semantic single-H1 heading hierarchies.
- **Connected `/about`.** Added "About Us" to all page footers and linked the founder quotation on the homepage to `/about`.
- **Contact Form Polish.** Enhanced Formspree honeypot to standard `_gotcha` and made asynchronous error display idempotent.
- **Primary & Secondary Emails.** Set Francis Bisignano (`francis@beyondlimitscarefoundation.org`) as the primary contact and Dariel Rozinsky (`dariel@beyondlimitscarefoundation.org`) as the secondary contact across all 8 pages' footers, mobile drawers, contact cards, founder profiles, copy, and Schema.org JSON-LD graphs.
- **No phone numbers anywhere** (commit 988fe18 "Remove telephone contacts and direct inquiries to email").
  The drawer and footers list email only; do not re-add `tel:` rows, "Call ..." copy or JSON-LD `telephone`.


## 2026-10-22 — Semantic SEO and Apache hardening

### Settled decisions
- All eight HTML heads contain one linked Schema.org graph, canonical URL, Open Graph identity, and Twitter summary card using the existing local logo. The homepage canonical ends in `/`; all other page canonicals use extensionless paths with no trailing slash.
- Use valid vocabulary: `NGO` with `https://schema.org/Nonprofit501c3` for the nonprofit; two `Service` nodes for equine/sensory therapy; `AboutPage`, `ContactPage`, `DonateAction`, and `WebPage` as appropriate. `NonprofitOrganization`, `TherapeuticService`, and `FinancialTransparency` are not Schema.org terms ([official vocabulary](https://schema.org/version/latest/schemaorg-current-https.jsonld)); financial transparency is described by a `WebPage` with a matching name/genre.
- All contact points remain email-only. Donation action points to the actual linked Zeffy form. No unpublished financial reports or unsupported statistics were added.
- `.htaccess` fixes the canonical host, redirects `/index.html` and `/index` to `/`, strips known page trailing slashes and `.html`, preserves queries, disables MultiViews, and prevents nested hidden-path access while retaining public `.well-known` files. Explicit cache policies revalidate HTML and cache unversioned assets without `immutable`.

### Verification evidence
- `python3 scripts/verify_site.py`: all 8 pages and internal assets passed.
- Checked 458 JSON-LD type/property uses against the official Schema.org vocabulary: zero unknown terms; property-domain check: zero issues.
- Disposable Apache server: 100 assertions passed across all eight clean routes, canonical redirects, host spoofing, forwarded-proto spoofing, response headers, nested private paths, public `.well-known`, four asset cache classes, directory listings, and 404 status.
- Test environment limitation: local Apache has no `mod_ssl`; untouched `.htaccess` passed HTTP enforcement and hidden-path checks, then clean-route checks used a disposable copy with only the HTTPS condition removed. Production TLS negotiation was not tested.
- The initial Apache harness lacked `mod_autoindex` and returned a different denial status for a directory; loading that installed module resolved the test-environment mismatch, with no site change required.
- A clean temporary snapshot passes the verifier; removing a canonical, removing JSON-LD, injecting a telephone field, or removing the Twitter card is correctly rejected.

### Coordination and remaining work
- Concurrent stylesheet, JavaScript, donation-body, and image work belongs to other workers. This task stages HTML head changes only and preserves their edits in the working tree.
- The dispatched task prohibits GitHub/remote actions. Publishing is left to the coordinator; no push or deployment is performed here.

## 2026-10-22 — Claude: UI/UX component polish (css/v2-theme.css, js/v2-main.js, donate.html, images/logo-mark.png)

State: done, `npm run verify` passes. Still no git remote, so nothing is pushed.

### Decisions other agents should respect
- **Donation presets are a native radio group** (`[data-donate-amounts]` in `.donate-box`, chips `.donate-chip`):
  $25 / $50 / $100 / $250 / $500 / Custom. JS (`js/v2-main.js` section 9) rewrites the Zeffy link and the button
  label (`[data-donate-link]` / `[data-donate-label]`). The group is `display: none` unless `scripting: enabled`, so
  no-JS visitors just get the plain Zeffy link. Keep one source of truth: `sync()` reads whatever is checked.
- **Zeffy documents no amount URL parameter** (only UTM tags and a default amount set in the form editor). The link
  gets a best-effort `?amount=N`; if Zeffy ignores it the donor still picks the figure there, and the note under the
  chips says "You'll confirm your gift on Zeffy's secure form." Do not promise a prefilled amount in copy. If Zeffy
  support confirms a parameter name, change it in one place (`applyAmount`).
- **Impact copy only exists for $25 / $100 / $500** (the `.impact-row` tiles). Do not invent impact claims for the
  $50 and $250 chips.
- **Card finish is shared**: `.value-card`, `.impact-item`, `.financials-card` use one block ("Card surfaces", before
  the pull-quote rules): hairline border, lit top edge (`::before`), hover depth on `::after` faded in with opacity,
  and a `translate` lift behind the pointer media query. `--lift` is 4px, 3px for financials. Do not animate
  `box-shadow` here; add depth by fading the pseudo-element.
- **Sub-page hero badge**: `.page-hero-label` is now a mint glow pill with an ember dot (no markup change); the glow
  pooling behind the title lives on `.page-hero-overlay`; `.page-hero::after` is the closing hairline.
- **Drawer**: watermark rings + `images/logo-mark.png` on `.mobile-menu-panel::before`, dot grain on `::after`
  (both `z-index: -1`, static, no overflow because they are sized `inset: 0`). The stagger delay is carried by
  `--stagger` *inside the opacity/transform transitions only*, so `:active` colour feedback is never delayed. The
  foot (`.mobile-menu-foot`) lands last. Reduced motion shows everything immediately.
- `images/logo-mark.png` is a **derived crop** of the swoosh in `logo.png` (black disc/text dropped, alpha rebuilt
  from brightness, smoothed 4x). The source swoosh is only ~63px, so it is soft by nature. If a crisp vector mark
  is wanted, hand the brief to Antigravity (Gemini) and replace that one file; no CSS change needed.

### Verification evidence
- `npm run verify`: all 8 pages and internal assets passed.
- Headless Chromium (touch + `is_mobile`), 8 pages x widths 375 / 390 / 414 / 430, drawer closed and open:
  `scrollWidth - innerWidth` = 0 everywhere; drawer panel has no horizontal scroll; no interactive element below
  48x48 (inline text links exempt); every transition property in use is opacity / transform / translate / scale /
  rotate / color / border-color / background-color / visibility, plus the pre-existing form-focus `box-shadow` and
  accordion `grid-template-rows`.
- Presets: $100 chip -> `?amount=100`; Custom focuses its field; `42.5` -> "Donate $42.50"; `$1,250` -> 1250;
  `abc` -> error shown, link reset; arrow keys move + select; chips hidden with JS disabled.
- Drawer stagger measured frame by frame (links settle ~100ms apart, foot last); reduced motion = instant.
- Limitation: Google Fonts and gtag were blocked in the harness, so widths were measured with fallback serif/sans
  fonts (Playfair Display / Outfit are close in width but not identical). Re-check on a real phone if possible.

## 2026-10-23 — Antigravity (Lead Orchestrator): School District Partnerships, Family Interest Roster & Text Polish

State: done, `npm run verify` passes with exit code 0.

### Settled Decisions & Architectural Integrity
- **School District Partnership & Family Interest Messaging**:
  - Transparently updated copy across `contact.html`, `programs.html`, `about.html`, `donate.html`, and `index.html`.
  - Clarified that current grant funding supports active cohorts operated in direct partnership with local Bucks County school districts and intermediate units (April 2026 inaugural season).
  - Families seeking individual enrollment are warmly invited to join the foundation's **Family Interest List**. This community list directly demonstrates local demand to grantmakers and donors, accelerating expansion into open family cohorts as funding grows.
  - Contact dropdown updated with dedicated options: `School District Partnership` and `Family Interest / Waitlist`.
  - Step 1–4 workflow in `programs.html` clearly balances school district group coordination with family interest gathering.
- **Strict Contact Integrity**:
  - Francis Bisignano (`francis@beyondlimitscarefoundation.org`) maintained as primary contact.
  - Dariel Rozinsky (`dariel@beyondlimitscarefoundation.org`) maintained as secondary contact.
  - Zero telephone numbers or `tel:` links exist anywhere on the site.
  - Custom cursor element and event handlers remain completely removed, preserving fluid OS-native interactions.
- **Local Development Server (`scripts/serve.py`)**:
  - Built custom `CleanURLHandler` mapping clean extensionless paths (`/about`, `/programs`, etc.) to `.html` files for all HTTP methods (GET, HEAD).
  - Wired into `package.json` (`npm start`, `npm run dev`, `npm run serve`).
  - Running as daemon on `http://localhost:8080/`. Tested and verified all 8 routes return HTTP 200.
- **Comprehensive Quality Gate**:
  - `npm run verify` (`python3 scripts/verify_site.py`) passes 100% across all 8 HTML files, Schema.org graphs, social meta tags, and internal assets.


## 2026-12-13 — Claude: professionalism overhaul (branch `overhaul/professional-site-2026-12`, worktree `/home/frankbiz/orca/beyondlimits-overhaul`)

State: done on the feature branch, not pushed or merged (owner decides). Audit and before/after screenshots live in the coordinator's chat-scratch folder `beyond-limits-overhaul/`.

### Decisions other agents should respect
- **Main nav is About, Programs, Financials, Contact, Donate** on every page (desktop and drawer); the current page carries `aria-current="page"` in the HTML. Every page has a `.skip-link` and `<main id="main" tabindex="-1">`.
- **No template patterns**: no eyebrow/kicker labels (`.uppercase-label`, `.page-hero-label` removed), no hero carousel or dots, no stat band or counters, no pulsing donate ring, no glass cards, no coloured bar down one side of a card, no hover lift on non-link cards. The JS counter and slideshow code is now inert (no matching markup) and was left in place to keep JS changes minimal.
- **Donate page leads with the Zeffy box** (`#give`) next to the $25/$100/$500 impact list; explanatory sections follow. Zeffy link, amounts and figures unchanged.
- **Token change**: `--color-accent-text` is now `#a64c0c` (was `#b8560f`, 4.02:1 on `--color-bg-alt`). Button shadows are neutral ink, not orange glow. See `DESIGN.md`.
- **Dates**: the owner confirmed (2026-12-13) that the April 2026 school cohort did not run. The site now says "First school cohort: dates to be announced". Do not add a date until the owner gives one.
- **FAQ is native `<details>`**, Programs steps are an `<ol class="steps">`, the home Village Farm accordion stays open with JS disabled.
- Nav logo is `images/logo-disc.png`, a circular crop of the disc in `logo.png`.

### Verification evidence
- `npm run verify` and `npm test`: exit 0.
- axe-core 4.14 on 8 pages x 1440/768/390: 0 violations (before: 205 nodes across region, landmark-one-main, color-contrast, heading-order). 0 console errors. No horizontal overflow.
- Keyboard: skip link appears on first Tab and moves focus to `<main>` on all pages; focus ring present on the next 12 stops. Reduced motion: reveals visible, transitions 0.01ms. JS disabled: all content visible, Zeffy link works, FAQ opens.
- `scripts/ui-slop-gate.sh --no-baseline`: 3 findings, all judged false positives (the `--color-white` token itself and two `#000` mask stops in the drawer); no baseline file was created.

### Known limits
- `scripts/serve.py` uses a single-threaded `HTTPServer`; a browser holding a keep-alive connection can block other clients. Close the browser session or restart the server if requests hang.
- `DESIGN.md`, `PRODUCT.md`, `graphify-out/` and `scripts/ui-slop-gate.sh` were created by the bootstrap and left uncommitted on purpose.
