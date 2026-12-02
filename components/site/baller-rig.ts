import { RIG_CUTOUT_ID } from "@/components/art/baller-rig";
import { FINGERS, HEAD_EYES, HEAD_SPIKES, LEGS, PALM, THUMB, type RigPiece } from "@/components/art/baller-rig/layers";
import { DUNK_ANCHORS } from "@/components/art/dunk-scene";
import { clamp, damp, easeInOutCubic, progress, scroll } from "@/lib/motion";

type Point = { x: number; y: number };
/** SVG affine matrix: a b c d e f. */
type Matrix = [number, number, number, number, number, number];

/** Speed of the hang-time bob, in rad/s. The grip and the legs keep time with it. */
export const HANG_RATE = 1.4;

/** Blink start times in one cycle, in seconds; the close pairs are double blinks. */
const BLINKS = [1.8, 5.2, 5.52, 9.4, 12.6, 15.1, 15.4];
const BLINK_CYCLE = 18;
const CLOSE = 0.07;
const HOLD = 0.05;
const OPEN = 0.14;
/** Past this the folded open eye swaps for the drawn closed lid. */
const LID_SWAP = 0.85;

/** Idle sway: how far each spike tip travels, as a share of its length. */
const REACH = 0.1;
/** Scroll speed, in px/s, that counts as a full gust. */
const GUST_SPEED = 2200;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** How closed the eyes are at `t` seconds: 0 open, 1 shut. */
function blink(t: number) {
  const local = ((t % BLINK_CYCLE) + BLINK_CYCLE) % BLINK_CYCLE;
  let shut = 0;
  for (const start of BLINKS) {
    const dt = local - start;
    if (dt < 0 || dt > CLOSE + HOLD + OPEN) continue;
    if (dt < CLOSE) shut = Math.max(shut, smooth(dt / CLOSE));
    else if (dt < CLOSE + HOLD) shut = 1;
    else shut = Math.max(shut, 1 - smooth((dt - CLOSE - HOLD) / OPEN));
  }
  return shut;
}

/**
 * Affine map that fixes the line through `origin` and moves each point by
 * `shear` along `along` and `stretch` along `normal`, in proportion to its
 * distance from that line. Points on the line never move.
 */
function anchored(origin: Point, along: Point, normal: Point, shear: number, stretch: number): Matrix {
  const a = 1 + shear * along.x * normal.x + stretch * normal.x * normal.x;
  const b = shear * along.y * normal.x + stretch * normal.y * normal.x;
  const c = shear * along.x * normal.y + stretch * normal.x * normal.y;
  const d = 1 + shear * along.y * normal.y + stretch * normal.y * normal.y;
  return [a, b, c, d, origin.x - (a * origin.x + c * origin.y), origin.y - (b * origin.x + d * origin.y)];
}

function multiply([a1, b1, c1, d1, e1, f1]: Matrix, [a2, b2, c2, d2, e2, f2]: Matrix): Matrix {
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ];
}

function rotation(degrees: number, { x, y }: Point): Matrix {
  const r = (degrees * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  return [cos, sin, -sin, cos, x - cos * x + sin * y, y - sin * x - cos * y];
}

const svg = (m: Matrix) => `matrix(${m.join(" ")})`;

/**
 * A piece that bends about its root line. Its shear is tip travel over
 * length and leans the tip towards `lean`; its stretch lengthens it.
 */
function piece(root: SVGSVGElement, name: string, data: RigPiece, lean: Point) {
  const el = root.querySelector<SVGImageElement>(`[data-piece="${name}"]`);
  const [from, to] = data.root;
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  let along = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  if (along.x * lean.x + along.y * lean.y < 0) along = { x: -along.x, y: -along.y };
  return {
    pose: (shear: number, stretch = 0) => el?.setAttribute("transform", svg(anchored(from, along, data.normal, shear, stretch))),
    rest: () => el?.removeAttribute("transform"),
  };
}

const LEFT = { x: -1, y: 0 };
const DOWN = { x: 0, y: 1 };
const { ball } = DUNK_ANCHORS;

/**
 * Drives the pieces drawn by `BallerRig`. The hair sways in a breeze that
 * picks up with the scroll, the eyes blink now and then, the hand squeezes
 * the ball at the top of each hang and the legs dangle. The ears hold still.
 *
 * Call the returned function every frame with the seconds since the hero
 * mounted; it waits for the entrance to finish before taking over, and
 * returns the grip's extra transform for the ball layer.
 */
export function rigBaller(root: SVGSVGElement, entrance: number) {
  const baller = root.querySelector<SVGGElement>('[data-layer="baller"]');
  const spikes = HEAD_SPIKES.map((spike, i) => ({
    ...piece(root, `spike-${i}`, spike, LEFT),
    // The breeze arrives from the right, one spike after another.
    lag: (HEAD_SPIKES.length - 1 - i) * 0.75,
  }));
  const thumb = piece(root, "thumb", THUMB, { x: ball.x - THUMB.root[0].x, y: ball.y - THUMB.root[0].y });
  const fingers = piece(root, "fingers", FINGERS, LEFT);
  // Close in phase: the shoes touch, and a big lag would part them.
  const legs = LEGS.map((leg, i) => ({ ...piece(root, `leg-${i}`, leg, DOWN), lag: 0.7 + 0.25 * i, reach: 0.05 + 0.01 * i }));
  const all = [...spikes, thumb, fingers, ...legs];
  const eyes = HEAD_EYES.map((eye, i) => {
    const group = root.querySelector<SVGGElement>(`[data-eye="${i}"]`);
    const open = group?.querySelector<SVGImageElement>('[data-lid="open"]') ?? null;
    const closed = group?.querySelector<SVGImageElement>('[data-lid="closed"]') ?? null;
    return {
      group,
      open,
      closed,
      lid: eye.lid,
      /** Back to the vector eye: the blink hidden, the open eye unfolded. */
      rest: () => {
        group?.setAttribute("visibility", "hidden");
        closed?.setAttribute("visibility", "hidden");
        // A lid's own "visible" would show it through the hidden group.
        open?.removeAttribute("visibility");
        open?.removeAttribute("transform");
      },
    };
  });

  // The grip squeezes the ball towards the palm, which holds it from below.
  const toPalm = Math.hypot(PALM.x - ball.x, PALM.y - ball.y);
  const palmward = { x: (PALM.x - ball.x) / toPalm, y: (PALM.y - ball.y) / toPalm };
  const across = { x: -palmward.y, y: palmward.x };
  const contact = { x: ball.x + palmward.x * ball.r, y: ball.y + palmward.y * ball.r };

  let rigged = false;
  let moving = false;
  let phase = 0;
  let gust = 0;
  let shown = false;

  return (t: number, dt: number, lively: boolean): string => {
    if (!lively || t < entrance) {
      // Settle into the resting pose, which matches the vector art.
      if (moving) {
        for (const p of all) p.rest();
        for (const e of eyes) e.rest();
        moving = shown = false;
      }
      return "";
    }
    if (!rigged) {
      // From here on the rigged pieces are only the raster copies.
      baller?.setAttribute("clip-path", `url(#${RIG_CUTOUT_ID})`);
      rigged = true;
    }
    moving = true;
    const fadeIn = easeInOutCubic(progress(t, entrance, entrance + 1.2));
    const hang = t * HANG_RATE;

    gust = damp(gust, clamp(Math.abs(scroll.velocity) / GUST_SPEED), 2.5, dt);
    phase += dt * Math.PI * 2 * (0.55 + 0.5 * gust);
    for (const s of spikes) {
      const p = phase - s.lag;
      const wave = 0.65 * Math.sin(p) + 0.35 * Math.sin(2.3 * p + 1.1);
      // A gust leans the spikes with the wind on top of the flutter.
      s.pose(REACH * fadeIn * (wave * (1 + 0.8 * gust) + gust), 0.02 * fadeIn * Math.sin(1.4 * p + 0.6));
    }

    // Squeeze at the top of each hang, when he is about to throw it down.
    const grip = fadeIn * ((1 - Math.sin(hang - 0.3)) / 2) ** 4;
    thumb.pose(0.07 * grip, -0.02 * grip);
    fingers.pose(0.02 * grip, -0.045 * grip);

    // The legs trail the hang, each a beat behind.
    for (const l of legs) {
      const p = hang - l.lag;
      l.pose(l.reach * fadeIn * (Math.sin(p) + 0.25 * Math.sin(2.3 * p + l.lag)));
    }

    const shut = blink(t - entrance);
    if (shut > 0 || shown) {
      shown = shut > 0;
      const swapped = shut >= LID_SWAP;
      for (const e of eyes) {
        if (!shown) {
          e.rest();
          continue;
        }
        e.group?.setAttribute("visibility", "visible");
        e.closed?.setAttribute("visibility", swapped ? "visible" : "hidden");
        e.open?.setAttribute("visibility", swapped ? "hidden" : "visible");
        // Fold the open eye onto the closed lid line.
        if (!swapped) e.open?.setAttribute("transform", svg(anchored(e.lid.centre, e.lid.normal, e.lid.normal, 0, -shut)));
      }
    }

    // The ball rolls in the hand as it is squeezed, and gives a little
    // against the palm; the seams and logo show the roll.
    const roll = rotation(fadeIn * (-5 * grip + 1.5 * Math.sin(t * 0.9)), ball);
    const press = anchored(contact, across, palmward, 0, -0.02 * grip);
    const bulge = anchored(ball, palmward, across, 0, 0.01 * grip);
    return ` ${svg(multiply(roll, multiply(press, bulge)))}`;
  };
}
