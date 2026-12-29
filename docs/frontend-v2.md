# Frontend v2 — rebuilding the buying experience

Status: **approved** by the client (29 Mehr 1405), decisions in §10; **Phases 0–5 implemented and merged (4 Aban 1405, §8)**. The
original session-start prompt (`docs/frontend-v2-handover.md`, deleted 11 Dec 2026, in git history). This file now records the contract (§7) and the client decisions behind the current UI.

## 0. Why this is not a "redesign"

A redesign changes how pages look. The current site's problem is how it *works* for the person buying: pages are long, information is
repeated two or three times, the first mobile screen shows a dark band with breadcrumbs instead of the part, the price and the main action
sit far below the fold, and the home page sells a 31-category catalogue that is mostly empty. The visual weakness (template-like Tailwind
look, one card style everywhere, orange on everything) is a symptom of having no model of the buyer.

Frontend v2 = **a new presentation and interaction layer built around B2B buying jobs**, on top of the data, SEO and commerce layers that
already work and stay untouched (section 7).

## 1. Who buys, and what each one is trying to do

Industrial spare parts in Iran are bought by a *chain*, not a person. One order usually passes through two or three of these people.

| Person | Situation | What they need from the site | Device |
|---|---|---|---|
| **Maintenance technician / supervisor** (نیروی فنی، سرپرست نگهداری) | A crane is down or will be. Holds a broken part, a nameplate, or a part number | "Is this the right part? Do you have it? How fast? Who do I call?" Identify the part with certainty | Phone, on the factory floor, weak signal, often sends photos on WhatsApp |
| **Purchasing officer** (کارشناس خرید / تدارکات) | Received a request from maintenance; must get a proforma, often three quotes, internal approval | Proforma (پیش‌فاکتور) with validity date, official invoice with VAT, clear price states, printable specs | Desktop, prints, emails PDFs |
| **Plant / production manager** | Downtime costs more than the part | Speed and trust: a real company, real phone, real address, a guarantee in writing | Phone, calls |
| **Repair contractor** (پیمانکار تعمیرات) | Services many plants, orders repeatedly | Lists of parts at once, reorder, order history, saved delivery and invoice details | Both |

Jobs to be done, in order of value:
1. **Identify** the exact part (part number, nameplate photo, equipment brand/model, or "looks like this").
2. **Confirm** fit and authenticity (specs, equivalents, real photos including the label, warranty terms).
3. **Get a price that purchasing can use** (proforma with validity, official invoice, VAT rule) — or pay online when it is simple.
4. **Know the time** (stock state; delivery wording only as approved).
5. **Come back** (reorder, saved lists, tracking).

## 2. B2B UX principles for this site

1. **Search is the front door, and it speaks part numbers.** Tolerant to dashes, spaces, case, Persian vs Latin digits; shows the part code
   in a monospace face; a zero-result search always offers "send a photo / call" instead of a dead end.
2. **Three ways in, always visible:** "I have a code" (search) · "I have a photo/nameplate" (WhatsApp/upload) · "I have a list" (paste many
   codes). The current site already has all three; v2 makes them the primary layout, not sections far down the home page.
3. **Certainty before price.** On the product page the order is: what it is (photo, name, code, brand) → does it fit (key specs,
   equivalents) → can I trust it (authenticity, warranty) → price and action. Every claim is real and specific.
4. **The quote is the main conversion, the cart is the second.** Many industrial buyers cannot pay by card; they need a proforma for
   approval. Both paths are first-class and clearly different (the two-basket model already exists).
5. **Say each thing once.** One spec table, one trust block, one title. Repetition makes pages long and hides the action.
6. **Honest catalogue.** Show only categories and brands that have products; empty ones are reachable only through search or the full list,
   with an honest "being added" state (decision D). **Reverted for navigation and the home page (3 Aban 1405, client): the client is
   filling the remaining categories now, so the mega-menu, mobile menu, footer (7 groups), `/search/` directory and home page show all
   7 groups and 31 categories again.** Empty category pages keep their honest empty state and stay noindex until they have products.
7. **Mobile first, thumb first.** A persistent bottom bar (price state + primary action + WhatsApp/call) on product pages; 44px touch
   targets; no hover-only information.
8. **Procurement artifacts are features.** Printable spec sheet, proforma, official invoice, order tracking by code + phone (exists).
9. **Fast on bad networks.** The page must be readable before any JavaScript runs; JavaScript only for search, filters, baskets and
   account.

## 3. What is wrong today (observed on the live site, 19–27 Mehr 1405)

Product page on a phone (390px):
- The first screen is a graphite band with a three-line breadcrumb and the title; the image starts below ~400px and is an empty placeholder.
- The title appears twice; key specs appear three times (key specs, full table, description); trust items appear three times (badges,
  warranty, assurance list).
- Four actions of equal weight (cart, WhatsApp photo, proforma, wishlist); price is far below the fold.
- Title digits mix systems ("SAGA1-L12 L۱۲").
- Unverified marketing claims ("same-day shipping", "best market price, direct importer") — **removed 27 Mehr** (rule 2); the about
  page's "central warehouses / immediate dispatch" wording — **removed 29 Mehr** (rule 2).

Home page:
- Promises "31 categories from 19 brands" while 27 categories are empty; another section says 18 brands.
- Many sections compete (search, groups, bulk list, emergency, coverage numbers, assurance, featured products, wear parts, all categories,
  why us); none leads.

Visual:
- Dark hero bands on every page, one rounded-card style for everything, orange used for decoration as well as actions, weak typographic
  hierarchy (sizes and weights too close), generic icons.

## 4. Information architecture v2

**Header (graphite chrome):** logo · part-number search (always visible, also on mobile as a full-width field under the logo) ·
categories (only non-empty) · brands (only with products) · quote basket / cart · account. Utility line: phone with working hours,
WhatsApp.

**Home:** one job — get the buyer to the right part or to a person.
1. Search hero with the three ways in (code / photo / list) and the working-hours phone.
2. Categories that actually have products (cards with real product counts).
3. Featured real products (when they exist).
4. One trust strip (verified items only) + Enamad.
5. Short "how ordering works" (quote → proforma → payment/invoice → delivery) — answers the purchasing officer.

**Category page:** title + one-paragraph guide (from WordPress content blocks) · filters (existing facets) · **card view by default** (client,
3 Aban 1405 — was table) with a «کارت | جدول» toggle; the table (code · name · brand · key spec · stock · price state, 112px thumbnail)
is `?view=list` · content blocks below the list.

**Product page (mobile order, top to bottom) — revised 28 Mehr after the review below:**
1. One-line scrollable breadcrumb.
2. **Compact identity header** (~140px): name (max 2 lines), part code in monospace with copy, brand, authenticity + stock pills.
3. Gallery with **capped height** (≈ 4:3, ~290px on a 390px phone; swipe dots, no thumbnail strip on mobile) in a neutral frame
   (`steel-50`/white, fixed aspect ratio, CLS 0). Product images are supplied by the client; unretouched label close-up last.
4. Stock state + price block (payable / inquiry / expired, with validity date) + **one** primary action; secondary actions as text links
   (WhatsApp photo, proforma, wishlist).
5. Four key spec chips → "full specs" anchor.
6. Fitment and equivalents.
7. Warranty (per category, exists) — once.
8. Full spec table — once. 9. Description and content blocks. 10. Questions. 11. Related parts.
Sticky bottom bar: price state + primary action + WhatsApp/call — **visible on load whenever the primary button is off-screen**
(today `#sticky-bar` stays hidden until the user scrolls *past* `#buy-box`, so on a phone neither is seen on the first screen), and
merged with the site-wide contact bar on product pages (two stacked bottom bars = one too many).

*Why identity before the gallery (the trade-off, analysed):* a buyer arriving from Google searched a part number. The first question
is "is this the page for my code?" — only text answers it; many remotes or brake discs look alike, so a picture cannot confirm a
code. With a 460–500px gallery first, the code and the authenticity label fall below the first screen on a 390×812 phone, the
"information scent" breaks and the back button wins. The counter-argument — technicians recognise parts by look — is kept by
capping the gallery height instead of removing it: identity (~140px) + gallery (~290px) + price/primary action still fit in the
first screen. Side benefit: the text header can become the LCP element, which is cheaper than an image. Desktop keeps the
two-column layout (gallery left, identity + buy box right), where both are visible at once anyway.

**Quote / checkout / account:** keep logic, restyle: a clear 3-step indicator, saved company/invoice profile (exists), printable proforma
view.

### 4b. Review findings to fix (verified in code, 28 Mehr 1405)

| Finding | Evidence | Fix (phase) |
|---|---|---|
| Trust claims repeated: home has 4 blocks (`MetricsStrip`, `CoverageStrip`, `AssuranceStrip`, «چرا کرین یدک»); the buy box shows the same 3 claims three times (pills above price, `TrustBadges compact`, 3-item list) | `src/pages/index.astro`, `src/pages/products/[slug].astro` buy box | One compact trust strip per page (1, 3) |
| Buy box has no hierarchy: orange cart, green WhatsApp, bordered proforma, plus wishlist / share / print | buy box | One primary, one secondary, the rest as text links (1) |
| Radius chaos: `rounded-3xl` ×13, `rounded-2xl` ×36, `rounded-xl` ×41, plus `rounded-md` | `grep` over `src/` | Only 4px (chips, tables) and 6–8px (cards, buttons, inputs); hairline `steel-300` borders instead of `shadow-xl` (0) |
| Token split: legacy `gray-*` ×278 and `crane-*` ×259 classes beside `steel-*` ×469 | `grep` over `src/` | Migrate everything to `steel-*` / `accent*`; a guard fails the build on legacy classes and on `rounded-2xl/3xl` (0) |
| No search in the header — a visitor landing on an inner page cannot search again | `src/components/Header.astro` | Header search on every page, mobile included (3, moved earlier: 1) |
| Category cards have no add action — adding 4 parts means opening 4 pages | `src/components/ProductCard.astro` | `+ استعلام` / `+ سبد` on each row of the list/table view (2) |
| Honeypot `left:-9999px` widened the RTL page to 10,264px (mobile «white screen» on register) | measured `scrollWidth` | **Fixed 28 Mehr** (`.cyh-honeypot`) |

## 5. Visual language

> **Update, 13 Dec 2026 (branch `home-o42`, backlog O42 — built, not merged):** the `steel-*` scale is now navy
> (`steel-900 #0E1729`, `steel-950 #080E1B`), taken from the footer bar of the product photos; read "graphite" below as navy.
> The radius scale gained two steps: 16px (`rounded-2xl`, cards and large surfaces) and 24px (`rounded-3xl`); `rounded-xl` and
> arbitrary radii stay banned by `check-design-tokens.mjs`. The homepage hero is a dark band again (centred headline and search),
> by the owner's choice of mockup v4; the header search is hidden on the homepage only.
>
> **Update, 15 Dec 2026 (same branch):** the language now covers every page. Inner pages open with one navy band
> (`.cy-pagehead` in `global.css`) instead of the light title strip; the product page top is the same band with gallery, buy box
> and key specs as white cards (`cy-on-light` keeps their text dark). `rounded-md` (6px) is retired: cards and panels 16px,
> buttons, inputs and chips 8px. Orange side/top rails and arrows in link text are gone. The hero photo fan is not rendered
> below 640px: its three images sat in the first phone screen and pulled mobile LCP to 2.3 s in two runs of four.

- **Surfaces:** light reading surface (`steel-50`/white) for content; graphite (`steel-900/950`) only for header and footer.
  (Decision A.)
- **Colour (palette A, 2026-12-12):** orange is reserved for primary actions, focus and active states. `bg-action` (#F97316) always carries
  `text-on-action` (graphite, 6.6:1), never `text-white` (2.8:1; guarded by `check-design-tokens.mjs`); its hover is the lighter
  `action-hover`. Focus rings on light surfaces use `accent-ink`, because `accent` on white is only 2.8:1. `accent-ink` for links and orange text on
  light. No orange decoration. (Decision B.)
- **Type:** Vazirmatn stays (self-hosted). A strict scale (12/14/16/20/24/32/40) and three weights (400/700/900). Part codes and model
  numbers in a self-hosted **monospace subset** (Latin letters, digits, `-/._`; e.g. JetBrains Mono or IBM Plex Mono; ≤ 20 KB woff2,
  `font-display: optional`). (Decision C.) Tabular figures for prices.
- **Structure over boxes:** 8px grid, 1px hairline dividers (`steel-300`), cards only for things you can click. Generous white space
  around the action, dense tables for specs.
- **Components to build:** part-code chip (mono + copy), stock pill, price block with validity, spec table (zebra rows, sticky header on
  desktop), fitment table, list/grid product row, three-ways-in search block, bottom action bar, step indicator, honest empty state,
  printable spec sheet.
- **Icons:** one outline set at 1.5px stroke (current Heroicons-style), no emoji, no decorative icons.
- **Images:** supplied by the client, **already carrying the Crane Yadak logo and info** (client, 9 Azar 1405 — a photo without it is
  rejected). The site never draws on the image; it shows the whole image (`fit="contain"`, never cropped) in a fixed square frame (CLS 0).
- **Motion:** state transitions ≤ 200ms, CSS only (client, 24 Azar 1405: smooth but never slower). The full list is the «حرکت» block at the end of `global.css`: page cross-fade (View Transitions), menu fade-in, `<details>` height, button press, gallery zoom. Nothing runs on first load or on the LCP image; `prefers-reduced-motion` turns all of it off.

## 6. Performance budget

Since 7 Dey 1405 these numbers are targets, not a release gate: Deploy no longer runs Lighthouse, and the client measures after each release
(CLAUDE.md rule 17). `npm run lighthouse` and the **Lighthouse live** workflow run only on request.

| Item | Budget |
|---|---|
| Lighthouse (mobile and desktop) | performance ≥ 0.99 (`lighthouserc.json`) |
| Live score, every page | ≥ 99 in all four categories (client, 23 Azar 1405). Measure with the GitHub workflow **Lighthouse live** (`target=live`, or `target=build` before a release), never from a machine on a VPN: the tunnel adds ~330 ms per request and Lighthouse reports it as a slow server. No page may load anything from another origin, and no width may use `ch` (`scripts/check-speed-traps.mjs`) |
| JavaScript per page | ≤ 30 KB gzip, islands only (search, filters, baskets, account). Today all JS in `dist/_astro` is ~42 KB raw |
| Fonts | Vazirmatn variable (111 KB today — subset to Persian + Latin, target ≤ 70 KB) + mono subset ≤ 20 KB |
| HTML | **No raw-byte cap** (client decision, 3 Aban 1405 — the 180/205 KB caps forced stripping useful UI and lazy-loading instant search). The gates are Lighthouse performance 0.99–1.00, accessibility 1.00, CLS 0.000, SEO 1.00 on indexable pages, plus non-repetitive HTML/CSS: a class string repeated per item (rows, tiles, FAQ) moves to one CSS rule. `inlineStylesheets: 'always'` stays permanently (~77 KB CSS per page; measured live 15 Mehr: desktop 92 → 97). Instant search suggestions stay inline (zero latency). Raw size is still reported per phase |
| LCP image | ≤ 120 KB AVIF, explicit width/height |

## 7. What must not change (the contract)

- Static Astro + headless WordPress; all data at build time; no runtime dependency on WordPress for reading pages.
- `src/lib/**` (JSON-LD, SEO meta, indexability, URLs, pricing, checkout logic), the WordPress plugin, `taxonomy.generated.ts`.
- SEO output: canonical with trailing slash, 301 list (`src/data/legacy-redirects.mjs`), one H1 per page, breadcrumbs + BreadcrumbList,
  silo URLs, the automatic `noindex` rules, sitemap pruning.
- The `data-*` attributes and IDs read by scripts and guards (`data-authenticity`, `data-warranty`, `data-guard-until`, basket/checkout
  hooks, storage keys).
- Tokens live in `src/styles/global.css` (single source); accent / accent-ink contrast rule.
- Rules from `CLAUDE.md`: no invented data or claims, no official-dealer claim, AI product images only if faithful to the real part, every supplied photo already carries the logo and info (rule 9), no WooCommerce.
- Guards: `npm run check` and `npm run build` must stay green; `check-build-audit` must pass.

## 8. Phases and acceptance

Work in a **git worktree on a separate branch**; nothing reaches `main` without the client's approval of screenshots.

| Phase | Scope | Done when |
|---|---|---|
| 0 | Tokens, type scale, mono font, radius/border rules, legacy-class migration + guard, components on a `noindex` style-guide page | Client approves the style guide; guard green with zero `gray-*`/`crane-*`/`rounded-2xl/3xl` |
| 1 | Product page (identity header, capped gallery, buy-box hierarchy, single trust strip, bottom action bar) + header search | Before/after screenshots at 390 / 768 / 1280px; no repeated blocks; code, image, price and primary action in the first 390×812 screen |
| 2 | Category page (list/table view with stock chips «همه / موجود / استعلامی» + brand filter, quick add per row) and search (part-number tolerant, zero-result fallback) | Search finds `saga1l12`, `SAGA1 L12`, `ساگا`; filters combine; quick add works without opening the product |
| 3 | Header, navigation (non-empty only), home | No empty category in nav/home; home has one leading block |
| 4 | Quote, checkout, account restyle | Purchase and quote flows tested end-to-end on sandbox |
| 5 | Content blocks, blog, legal pages | Reading width ≤ 70ch, tables readable on mobile |

Every phase: `npm run check` + `npm run build` + `npm run lighthouse` green, screenshots attached, backlog updated, commit messages in Persian.

**Status (4 Aban 1405): Phases 0–5 complete, client-approved, branch `claude/magical-heisenberg-rbi9p9` ready to merge.** Later client
decisions superseded parts of the table above: phase 3 «non-empty only» navigation was reverted (all 7 groups / 31 categories, §2
principle 6); phase 2 «list/table view» default became card view (§4); phase 4's sandbox end-to-end purchase/quote test could not run
from the assistant environment (WordPress and Zarinpal unreachable) and is the client's first post-merge check (backlog). Lighthouse
gate locked: performance ≥ 0.99, accessibility 1, SEO 1 on indexable pages (`lighthouserc.json`); final live-data run all green with
CLS 0.000 on every run. The temporary live-data CI (`branch-build.yml`) was deleted before merge.

## 9. Open questions for the client

1. Analytics: there is no visitor analytics today, so "is v2 better?" cannot be measured. Accept a privacy-friendly, self-hostable or
   Iranian-accessible tool? (Without it, success = Search Console + quote/WhatsApp counts from WordPress.) — **still open**; not a blocker
   for Phases 0–2.

## 10. Client decisions (29 Mehr 1405) — binding for implementation

1. **Images:** the in-repo compositor was removed; the client and Gemini supply product images. The gallery is a clean neutral frame
   (`steel-50`/white), fixed aspect ratio, zero CLS. The site never overlays text on product images.
2. **Category page filters (Phase 2):** above the table/list view, three stock chips «همه / موجود / استعلامی» **and a brand filter**
   (only brands that have products in that category). Filters combine and are reflected in the URL (existing behaviour on `/products/`).
3. **Product page tabs (Phase 1):** exactly **two** tabs — «مشخصات فنی» and «محصولات مرتبط/سازگار». No empty third tab; «راهنمای نصب و
   سیم‌کشی» is added only when its WordPress field exists and has content (backlog item).
4. **Inquiry-priced items («استعلامی») on product cards, table rows and the product buy box:** the primary action opens WhatsApp with a
   **pre-filled message containing the exact product name and SKU** (e.g. «استعلام قیمت: <نام> — کد فنی <SKU>»; if the product has no SKU,
   the name and the page URL). The «+ استعلام» quote-basket action stays available as the secondary action. The WhatsApp number comes
   from WordPress site options (`src/lib/site-options.ts`, `whatsappHref`) — never hard-coded.
   **Superseded on the product buy box (2 Aban 1405, client — Phase 3): the «1 + 2» layout.** Row 1 = one full-width primary
   («افزودن به سبد خرید», or «درخواست پیش‌فاکتور / افزودن به لیست استعلام» → quote basket for inquiry items); row 2 = two framed
   50/50 buttons «تماس فوری» (mobile line, `src/components/contact-mobile.ts`) | «استعلام فوری در واتساپ» (the pre-filled message
   above); row 3 = text links. The bottom action bar mirrors row 1. Product cards and table rows keep decision 4 unchanged.
5. **Phase order:** 0 → 1 → 2 → 3 → 4 → 5 as in §8 (Phase 1 includes the header search).
6. **About page:** unverified "central warehouses / immediate dispatch" wording removed (done 29 Mehr).
7. **Manufacturer logos on brand pages:** allowed strictly as factual brand identification; never wording or layout that implies official
   dealership (rule 3).

## 11. Homepage redesign O42 (22 Azar 1405, approved and live)

- **Radius tokens:** `--radius-2xl` (1rem) and `--radius-3xl` (1.5rem) exist in `global.css`. They were `initial` at first, so every
  `rounded-2xl/3xl` class silently produced no CSS. `check-design-tokens.mjs` now rejects a radius class whose token is `initial`.
- **CSS is inlined in every page.** Homepage-only rules live in `src/styles/home.css` and the brand wall in `src/styles/brand-wall.css`;
  never put them in `global.css`.
- **Category list:** one markup. On phones each group is a `<details>` row that shows its part names while closed; from 768px the
  same details are always open and drawn as pills.
- **Hero links** are «پربازدیدترین کالاها» from WordPress view counts. "Best-selling" or "most searched" is not claimed: no such data exists.
- **All homepage text comes from WordPress** (`src/lib/home-content.ts`) with no fallback copy. A missing plugin stops the build.
- **Motion:** CSS only, transform/opacity only, never on the LCP element, off under `prefers-reduced-motion`. Keep `animation-timeline` in
  a separate rule with a different selector: the minifier merges it into the `animation` shorthand, which browsers reject.

## 12. Product page redesign O63 (23 Azar 1405, approved and live)

Supersedes the dark page header, the white identity plate and the "blueprint" gallery frame of the earlier product page.

- **Surface rule:** the page is white. Only the photo and the buy box are raised (`.cy-lift`: 1px pale line + soft shadow). Key specs and
  trust sit on `bg-steel-100` without a border. Sections below alternate white and `bg-steel-100`; no divider lines.
- **Header:** brand, authenticity and stock on one line above the `h1`; part code with its copy button right below it.
- **Buy box:** price or status, one primary action, then phone and WhatsApp. The quote button is «درخواست پیش‌فاکتور», the same words as
  the phone action bar. WhatsApp is a green icon plus dark text on a pale green: white text on `#25D366` is about 2:1 and fails WCAG AA.
- **Side tools** (wishlist, compare, share, print) sit under the gallery, always icon *and* label. Icon-only was rejected: the client
  could not find Compare when it was a small text link (2 Azar 1405). On phones they come after the key specs, so the buy box stays high.
- **One section bar for the whole page** (`SectionNav`), listing only the sections this product has. The list order must equal the page
  order. `ContentBlocks` takes `sectionNav={false}` here. It uses the existing script that marks the active section.
- **`--bar-off`** (header + bar, no gap) is the anchor offset for full-width tinted sections and the sticky table head. A gap there
  shows a strip of the section before.
- **`TrustStrip`** is the one look for trust items on the homepage and product page; texts come from WordPress.
- **Gallery is half the page width** from 768px (592px at most; it was 5 of 12 columns, 485px). Client, 23 Azar 1405: the photos were too
  small. Phones already show the photo at full width minus the margins; going edge to edge would make phones fetch the 900px file and
  cost mobile LCP.

## 13. Calmer phone layout (23 Azar 1405, after the client said "mobile version looks crowded")

- **Inner pages keep one 64px bar, not a 129px header.** The logo row scrolls away (`.cy-hdr { top: -4rem }` in `global.css`); the search field, baskets and menu button stay. `--hdr-h` is the stuck part of the header, so every sticky offset follows it. The homepage has one header row and is unchanged.
- **The call button left the phone header.** The bottom bar already has it on every page.
- **Narrow product cards show the full part number** (it was cut to "SA…"). The brand name, the key spec line and the second discount badge appear only where they fit or add something.
- **The homepage remote picker** puts a small photo beside the name, then specs and the button at full width. The price is on the selected label above.
- **Tables:** no row numbers on phones, and an empty cell in a comparison card is hidden instead of showing a heading with no value.
