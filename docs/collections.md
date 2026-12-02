# Collections

The talent banner below the marquee (`/#collection`) shows the newest
collection in `lib/collections.ts`. A collection is a folder of photos in
`content/collections/` plus one entry in that list, so publishing the next one
needs no code. A button in the hero's opening beat jumps to it.

## Publishing the next collection

1. **Pick the photos.** Only use photos the people in them have agreed to put
   on the site. Portrait shots work best: the opening cutout sits beside
   the headline, while other photos fill the banner. Check each
   focal point at both sizes.

2. **Export them** into a new folder named after the collection. Name each
   file after its place in the slider, the colourway id from
   `lib/colorways.ts` and the shot (`NN-<colourway>-<shot>`):

   ```bash
   python3 -m venv .venv && .venv/bin/pip install -r scripts/collections/requirements.txt
   .venv/bin/python scripts/collections/export_photos.py content/collections/drop-02 \
     01-lime-front=~/Downloads/IMG_1234.HEIC \
     02-tide-back=~/Downloads/IMG_1240.JPG
   ```

   The export reads HEIC, JPEG and PNG. It turns each photo upright (phones
   store some shots sideways with a rotate tag, which WebP drops), converts it
   to sRGB, scales it down to at most 2000 px on the long edge (never up) and
   writes WebP with no metadata, so no location or camera details get
   published. It needs `cwebp` (`brew install webp`). To double-check, this
   should print nothing:

   ```bash
   exiftool -a -G1 -s content/collections/drop-02 | grep -E 'GPS|EXIF|XMP|ICC|IFD'
   ```

3. **Add the entry** at the top of `COLLECTIONS`. Import each photo, then list
   them in slider order:

   ```ts
   import drop02LimeFront from "@/content/collections/drop-02/01-lime-front.webp";

   export const COLLECTIONS: Collection[] = [
     {
       id: "drop-02",
       label: "Drop 02",
       name: "The collection's name",
       photos: [
         {
           src: drop02LimeFront,
           colorway: "lime",
           focal: "50% 40%",
           title: ["In the", "limelight."],
           banner: {
             wide: { side: "left", top: 34, focal: "50% 27%" },
             tall: { side: "left", top: 21, focal: "0% 50%" },
           },
           alt: `${shorts("lime")} and a white tee, leaning on a brick pillar.`,
         },
         // …
       ],
     },
     // Drop 01 …
   ];
   ```

   - `alt` describes the photo for screen readers. Take product names from
     `shorts(id)`, which reads them from the colourway data, so a rename
     reaches the alt text by itself.
   - `colorway` identifies the shorts worn in the photo.
   - `focal` is a CSS `object-position` for when the subject isn't in the
     middle of the thumbnail. It defaults to the centre.
   - `title` is the slide's two-line banner headline, written in sentence
     case (the banner sets it in capitals). The first photo's title is the
     opening line, "Wear the / addiction.". Keep each line short: on phones
     the title shares the width with the subject.
   - `banner` optionally lays the slide out, with `wide` for landscape
     screens and `tall` for portrait ones (below 640 px wide, or taller than
     wide). The photo always fills the banner; see
     [Laying out a slide](#laying-out-a-slide).
   - `cutout` optionally supplies a transparent opening poster image. Keep `src`
     as the original photo; it is still used in the thumbnail selector. The
     opening studio image uses an ImageGen background extraction, documented
     in `content/collections/drop-01/04-tide-cutout.json`.

   `CURRENT_COLLECTION` is the first entry, so the slider and the hero's button
   switch over. Older entries can stay; only the first is shown. Deleting an
   old folder doesn't take its photos out of git history.

4. **Check it**: `npm run lint` and `npm run build`, then look at
   `/#collection` at phone and desktop widths.

## Laying out a slide

Each photo slide puts its title, the "Find your pair" button under it and the
"For the love of the game." sticker on its corner on one side of the banner,
and crops the photo so that side is clear of the subject. Every field of
`banner.wide` and `banner.tall` is optional:

| Field   | What it does                                                                   | Default                 |
| ------- | ------------------------------------------------------------------------------ | ----------------------- |
| `side`  | `"left"` or `"right"`: where the title, button and sticker go                  | `"left"`                |
| `top`   | The title's top edge, as a percentage of the banner's height                   | `32`                    |
| `tilt`  | Degrees the title leans, clockwise                                             | `0`                     |
| `focal` | CSS `object-position` of the photo                                             | the photo's `focal`     |
| `zoom`  | Zoom in from the focal point (1 or more)                                       | `1`                     |
| `ball`  | The top corner the lime ball takes; the pink flare takes the bottom corner across from it | across from the title |

What each shape can show:

- **Landscape** screens fill the width, so a portrait photo shows only about
  40% of its height (about 37% at 1280 × 720). The horizontal part of `focal`
  does nothing; use the vertical part to choose the band, usually from just
  above the head down. A standing shot can't fit both head and shorts, so
  pick the more important one. Put the title on the side of the frame with
  the most empty wall.
- **Portrait** screens fill the height, so phones show the whole height and
  about 70% of the width. Shift the subject sideways with the horizontal
  part of `focal` (`"0% 50%"` pushes it right) and put the title in the gap
  beside it. Keep the title and button out of the row of the ‹ › buttons,
  about halfway down: above it with `top` near 20, or below it near 57–62.
  A 768 × 1024 tablet shows the full width and about 90% of the height.

`top` is where the title sits when there's room. On a short banner (a laptop
browser with toolbars, a small phone), the title, sticker and button slide up
just far enough to stay above the counter and thumbnails. The space above the
title also never shrinks so far that the sticker leaves the frame. A high
`top` such as 57 can't push the button out of the banner.

Move the ball to the title's side when the corner across from it would cover
a head, or when the title sits low enough to leave room above it.
Check every slide at 1440 × 900, 1280 × 720, 768 × 1024 and 390 × 844: the
face (or head) and the shorts should stay clear of the title, sticker, ball,
flare and button wherever the frame shows them.

   Confirm the running preview has the latest CSS: the banner frame's
   computed overflow should be `clip` and its talent image should have a
   nonzero rendered height. If a reload still shows old styles, restart
   `npm run dev`. A successful production build does not refresh CSS held
   by an already-running development server.

## How the slider works

`TalentBanner` (`components/site/talent-banner.tsx`) renders the scenes on the
server. The first uses the optional transparent cutout with vector scenery;
all remaining slides use the original opaque photo across the full banner,
with a dark gradient behind the headline and controls, plus three animated
accents: a lime basketball, pink burst and yellow "For the love of the
game" sticker. Each slide prints its own two-line headline as outlined sticker
blocks in cream and yellow, with black uppercase text. The sticker sits on the
headline's corner and the "Find your pair" button under it, on the side the
slide's layout clears of the subject. Only the current slide's headline (an
`h3` under the carousel's hidden `h2`) is exposed to assistive technology.
Images use `next/image`, responsive `sizes` and lazy loading; full photos
also have blurred placeholders. Update `sizes` if changing the photo widths.

`CollectionCarousel` (`components/site/collection-carousel.tsx`) is the client
shell around them, following the WAI-ARIA carousel pattern:

- Slides overlap in a clipped frame, one viewport tall minus 96 px for the
  header. There is no horizontal or vertical scroll area inside the banner.
  Wheel and vertical touch gestures continue scrolling the page.
- Buttons, circular thumbnails, ← → Home End on the focused frame, horizontal
  touch swipes and mouse drags change the active slide. Functional state
  updates preserve rapid button presses. Photos never advance automatically.
- A 700 ms opacity transition crossfades the outgoing and incoming scenes;
  photos ease through a small zoom and the headline moves independently.
  Scenes stay mounted, so reversing a transition interpolates from its
  current position rather than restarting an entrance animation.
- Inactive slides are inert and hidden from assistive technology from the
  server render onward, so their links do not receive focus. The counter
  (`02 / 08`) announces changes politely after the first interaction.
  End buttons remain focusable and use `aria-disabled`.
- Without script, the opening poster and its catalog link remain visible;
  the nonfunctional carousel controls are hidden.
- With `prefers-reduced-motion: reduce`, slide changes are instant and all
  ambient loops, photo zoom and pointer depth stop.

The scenery shares the hero's `Basketball`, `Burst` and `Logo` artwork. The
hero's baller mascot and the black four-point sparkles are left out of the
campaign at the client's request.
The solid black monogram sits behind a large, cropped talent cutout; the
headline uses the self-hosted Anton font inside black-bordered sticker blocks.
Yellow and pink bursts rock and breathe, the foreground ball dribbles and
rolls, and the lime ball wobbles. Three motion lines loop at different
intervals, and the active photo and title move
gently. A single intersection observer pauses these loops off screen;
switching to a full-photo slide stops the opening poster's frame-loop subscription
while its photo accents continue as CSS loops.
Pointer depth uses the existing shared frame loop and waits for the loading
screen to lift. Slide changes use interruptible opacity and transform
transitions; the carousel does not advance automatically.

The banner and vector catalog are separate sections above the illustrated
lineup stage.

The hero's button and its "Shop the drop" link are plain links to
`#collection`. The page's smooth scroll carries the visitor down through the
dunk (with reduced motion it jumps), and `scroll-mt-24` on the slider's wrapper
in `components/site/talent-banner.tsx` stops it 96 px below the top, clear of
the fixed header.
`app/page.tsx` hands `DunkHero` both the target, `#collection`,
and the button's text, built from the collection's `label` ("See the Drop 01
lookbook"), so `DunkHero` doesn't know where the collection is or what it's
called.
