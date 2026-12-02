#!/usr/bin/env bash
# Asks Codex image generation for the layers in prompts.json, in parallel,
# each an edit of its crop (source/<crop>.png), and saves them as
# source/codex-<layer>.png.
#
# usage: scripts/baller-rig/generate_layers.sh [layer ...]
#   layer: a key of prompts.json (default: all of them)
# env:   OUT    where to write the PNGs (default: scripts/baller-rig/source)
#        PYTHON a Python with Pillow (default: .venv/bin/python)
# needs: the Codex CLI, signed in, with the image_generation feature on.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
out="${OUT:-$here/source}"
python="${PYTHON:-$root/.venv/bin/python}"
layers=("$@")
[ ${#layers[@]} -eq 0 ] && read -ra layers <<<"$("$python" -c 'import json, sys; print(*json.load(open(sys.argv[1])))' "$here/prompts.json")"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$out"

# Codex sees each crop flat on white, at the 1024 px the prompts' coordinates use.
for crop in head legs; do
  "$python" - "$here/source/$crop.png" "$work/$crop.png" <<'EOF'
import sys
from PIL import Image
crop = Image.open(sys.argv[1]).convert("RGBA").resize((1024, 1024), Image.LANCZOS)
flat = Image.new("RGBA", crop.size, (255, 255, 255, 255))
flat.alpha_composite(crop)
flat.convert("RGB").save(sys.argv[2])
EOF
done

generate() {
  local layer="$1" dir="$work/$1"
  mkdir -p "$dir"
  local crop prompt
  crop="$("$python" -c 'import json, sys; print(json.load(open(sys.argv[1]))[sys.argv[2]]["crop"])' "$here/prompts.json" "$layer")"
  prompt="$("$python" -c 'import json, sys; print(json.load(open(sys.argv[1]))[sys.argv[2]]["prompt"])' "$here/prompts.json" "$layer")"
  cp "$work/$crop.png" "$dir/input.png"
  codex exec --skip-git-repo-check -s workspace-write -C "$dir" -i "$dir/input.png" -o "$dir/reply.txt" \
    "Use your built-in image generation tool (image_gen) to EDIT the attached image input.png with the prompt below, requesting a transparent background. Do not write code and do not use Python, ImageMagick or any script to create or change pixels: the image must come only from the image generation tool. When the image is generated, copy the generated PNG file into the current directory as output.png with cp, then reply with its original absolute path and its pixel size.

PROMPT:
$prompt" </dev/null >"$dir/log.txt" 2>&1
  cp "$dir/output.png" "$out/codex-$layer.png"
  echo "$layer: $(tr '\n' ' ' <"$dir/reply.txt")"
}

pids=()
for layer in "${layers[@]}"; do generate "$layer" & pids+=($!); done
failed=0
for pid in "${pids[@]}"; do wait "$pid" || failed=1; done
[ $failed -eq 0 ] || { echo "a layer failed; its Codex log is in $work" >&2; trap - EXIT; exit 1; }
echo "Check the layers, then run: $python scripts/baller-rig/build_layers.py"
