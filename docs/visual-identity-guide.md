# Craneyadak visual identity — product images and video

Status (29 Mehr 1405): **the image design pipeline is owned by the client and Gemini** and is being redesigned. The programmatic
compositor that lived in this repository was removed at the client's decision (its output looked boxy). This document keeps only the
rules every product image must follow — whatever tool produces it — because they protect SEO, trust and project rules 2 and 9 (rule 9 as changed by the owner on 18 Aban 1405).

## 00. The single product-image standard (owner asked for one, 20 Azar 1405)

The owner: "product images shouldn't look different from one another; choose one style for the whole site." **Decision: the
"studio card" style of `saga1-l8b-transmitter-studio-01.jpg` is the standard for the first image (`images[0]`) of every product.**

| Element | Studio card (the standard for `images[0]`) |
|---|---|
| Canvas | Square, at least 1200 × 1200, plain white or very light grey |
| Top-left | Small Crane Yadak logo (the full logo with the Persian and English name) |
| Top-right | Two short lines only: the product name in Persian and the model on the plate (e.g. "SAGA1-L6B TX") |
| Centre | The part alone, front view, at least 70% of the height; geometry per rule 0.1 |
| Bottom | Thin dark strip: `craneyadak.com` on one side, the two phone numbers on the other |
| Not allowed | Feature lists, badges, tables, slogans, prices, background scenes, a second product |

Why this style, not the advertising style:
1. Cards, listings, the homepage, `og:image` and the product JSON-LD all show `images[0]`. One calm style makes the catalogue
   look like one shop; ten different ad layouts look like ten shops.
2. Google Images and shopping surfaces rank a clear product shot; a busy banner with text reads as an ad.
3. Rule 2: an ad layout puts claims on the image (shipping, warranty, wire meanings) that then must be checked one by one. A
   studio card carries no claim except the name and model.
4. Only 3 products already match (L8B set, L8B TX, L8B RX). Switching everything to the ad style would mean redoing all of them
   *and* checking every claim on every new banner.

The advertising and infographic style stays, **from position 2 onwards**: key maps, wiring maps, comparison charts, the
in-hand photo, and the ad at the end of the page (rule 15). These keep the same frame (logo top-left, dark contact strip at
the bottom), so the gallery still looks like one family.

Products whose `images[0]` does not yet match — backlog O54: L12 set and L12 TX (the first studio cards were withdrawn: the
cropped reference cut off the antenna tip and the long rubber boot, so the part came out incomplete). Done on 25 Azar: L10 set,
TX and RX; L12 RX.

⚠️ A reference photo must show the whole part. A cropped cut-out lets the AI invent the missing ends. Also done: L6B TX (21 Azar), L6B RX (22 Azar), L6B set (25 Azar 1405).

## 0. Hard rules (they protect the SEO and trust value of the site)

1. **The part in the picture must be the real part.** AI or a designer may change background, light, shadow and framing. It must
   never change the part: shape, number and layout of buttons, antenna position, holes, pins, label text, part number, logo,
   connector, proportions, colour. An image that changes the part is rejected, whatever it is labelled.
   **Owner decision (18 Aban 1405, replaces the old "AI never in the gallery" rule):** studio product renders and technical
   infographics that keep the real geometry, button layout and colours are allowed in the product gallery and count towards
   `productReadiness` (project rule 9). Every number or claim printed on an infographic must already appear, word for word, in the
   product's specs or text on the site (project rule 2) — the image may repeat the page, never add to it.
1a. **`images[0]` is a clean studio view of the part: no table, no infographic text, no advertising banner.** The Crane Yadak
   logo and information that every new product photo already carries are required, not forbidden (project rule 9, owner, 9 Azar
   1405). It is the og:image and the only
   `image` in the product's JSON-LD (`productJsonLd` in `src/lib/wp.ts` emits `[images[0]]` only), so it must show the product
   itself. Infographics go from position 2 onwards.
2. **Raw originals stay with the owner, outside the project.** The published copies in `content/products/<slug>/images/` are
   the project's only copy. Photo folders the owner drops in the project root (`l6b pics/`, `L6B TX/` …) are deleted once the
   page is published (owner, 20 Azar 1405: "clean up unnecessary files after each task").
3. **Every product gallery keeps one unretouched close-up** of the label / part number next to the branded hero image.
   The brand look sells; the raw close-up proves.
4. **Phone number, logo and text are added by a template, never by the AI.** Image models garble digits and Persian text.
   A wrong digit in a phone number is worse than no number.
5. No official-dealer claims in any image or video (rule 3). «قطعه اصلی با ضمانت اصالت» is allowed only on products that
   carry the «اصلی» label on the site.

## 1. What the site needs from every image

- Product gallery images: real photo of the real part, long side ≤ 1600 px before upload (the build converts to AVIF/WebP), fixed aspect
  ratio per gallery so layout never shifts (CLS 0). The Frontend v2 gallery frame is a neutral `steel-50`/white container.
- Optional helper in the repo: `npm run cutout -- raw.jpg cut.png` (`scripts/cutout.swift`, Apple Vision) removes the background of a raw
  photo with a mask only — the part's pixels are untouched. Any design tool may take the transparent PNG from there.

## 2. Image pipeline

Owned by the client (with Gemini). Whatever the tool, the output is checked against §0 and §4 before upload.

## 3. Video pipeline (motion graphics + human voice)

Split by what each tool is reliable at:

| Layer | Tool | Why |
|---|---|---|
| Camera move around a real still (slow push-in, orbit, light sweep) | Flow (Veo), «Ingredients to Video»: up to 3 reference images per prompt (approved product still + style reference) | Keeps the look; use short clips |
| Text, numbers, phone, logo, Persian typography, callouts | Video editor (CapCut / DaVinci / Premiere) from a saved template | Video models do not render these reliably |
| Voice | **Human voice, always the same person**, recorded once per video | Brand consistency; check any AI voice for Persian quality before using it |
| Music and sound sting | One fixed track + a 1-second logo sting | Same audio signature every time |

Template for a 20–30 s product video (same skeleton every time):

1. 0–2 s: logo sting on graphite backdrop.
2. 2–10 s: the part, slow camera move (Veo from the approved still).
3. 10–22 s: 3 callouts as animated lines in accent orange: what it is, which cranes/brands it fits, guarantee wording **only if approved for that category**.
4. 22–28 s: `craneyadak.com` + phone, orange strip, voice reads the call to action.
5. Formats: 16:9 for the site/YouTube/Aparat, 9:16 for Instagram/Reels from the same edit.

Cautions: Veo can invent moving parts or change geometry. Review every clip frame by frame against the raw photo. Use Veo only for
camera motion and mood, never to show how a part works. Do not use generated audio for the voice track.

## 4. File naming and SEO details

- File: `{sku}-{brand}-{view}-{nn}.jpg`, lowercase Latin, e.g. `saga1-l12-saga-front-01.jpg`. Max 1600 px long side before upload
  (build converts to AVIF/WebP).
- Alt text (Persian, factual, one sentence, no keyword stuffing): «ریموت کنترل SAGA1-L12 ساگا، نمای روبه‌رو».
- First gallery image = clean studio view (§0 rule 1a). Infographics after it. Last = unretouched label close-up when a real photo
  exists. Only the first image reaches JSON-LD `image`.
- A phone number drawn on an image is not text Google reads; the phone number must also exist as real text on the page (it does: header, footer, contact).

## 5. Per-image checklist (reject on any "no")

- [ ] Part shape, holes, pins and connectors identical to the raw photo?
- [ ] Label text and part number identical (zoom 100 %)?
- [ ] Colours of the part unchanged (not glossier, not darker)?
- [ ] No added or missing screws, wires, stickers?
- [ ] Every number, phone and Persian word on the image correct (typed, never AI-drawn)?
- [ ] Long side ≤ 1600 px, named per §4?
