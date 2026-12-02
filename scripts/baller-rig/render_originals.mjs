// Renders the baller layer of DunkScene over each rig crop to source/<crop>.png:
// the images Codex separates and build_layers.py cuts.
//
// usage: node scripts/baller-rig/render_originals.mjs
// needs: rsvg-convert (librsvg); fetches esbuild with npx to compile the TSX.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
// Must match CROPS in build_layers.py: artboard x, y, side and pixel size.
const CROPS = {
  head: { x: 876, y: 736, side: 260, size: 1254 },
  hand: { x: 1100, y: 380, side: 440, size: 2048 },
  legs: { x: 880, y: 1080, side: 360, size: 2508 },
};

const tmp = mkdtempSync(join(tmpdir(), "baller-rig-"));
try {
  const entry = join(root, "__render_originals.tsx");
  writeFileSync(
    entry,
    `import { renderToStaticMarkup } from "react-dom/server";
import { DunkScene } from "@/components/art/dunk-scene";
// The <svg> root keeps React in the SVG namespace.
process.stdout.write(renderToStaticMarkup(<svg><DunkScene /></svg>));
`,
  );
  const bundle = join(tmp, "render.cjs");
  try {
    execFileSync(
      "npx",
      ["--yes", "esbuild@0.28.1", entry, "--bundle", "--platform=node", "--format=cjs", "--jsx=automatic", "--alias:@=.", `--outfile=${bundle}`, "--log-level=error"],
      { cwd: root, stdio: "inherit" },
    );
  } finally {
    rmSync(entry);
  }
  const scene = execFileSync("node", [bundle], { encoding: "utf8", maxBuffer: 1 << 26 }).replace(/^<svg>|<\/svg>$/g, "");

  // Keep the shared <defs> and the baller layer; drop the other layers.
  let markup = scene;
  for (const match of [...scene.matchAll(/<g data-layer="(\w+)">/g)].reverse()) {
    if (match[1] === "baller") continue;
    const tags = /<g\b[^>]*>|<\/g>/g;
    tags.lastIndex = match.index;
    let depth = 0;
    for (let tag; (tag = tags.exec(scene)); ) {
      depth += tag[0] === "</g>" ? -1 : 1;
      if (depth === 0) break;
    }
    markup = markup.slice(0, match.index) + markup.slice(tags.lastIndex);
  }

  for (const [name, crop] of Object.entries(CROPS)) {
    const svg = join(tmp, `${name}.svg`);
    writeFileSync(
      svg,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${crop.x} ${crop.y} ${crop.side} ${crop.side}" width="${crop.size}" height="${crop.size}">${markup}</svg>`,
    );
    const out = join(here, "source", `${name}.png`);
    execFileSync("rsvg-convert", ["-w", String(crop.size), svg, "-o", out]);
    console.log(`wrote ${out} (${readFileSync(out).length} bytes)`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
