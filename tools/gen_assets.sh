#!/usr/bin/env bash
# Batch-generate game assets via codex-imagegen skill.
set -u
SKILL="$HOME/.claude/skills/codex-imagegen/codex-imagegen.sh"
OUT="$(cd "$(dirname "$0")/.." && pwd)/assets"
mkdir -p "$OUT"

STYLE="Style: cozy stylized flat 2D mobile game background art, soft painterly shading, gentle gradients, night-time palette of deep indigo blue and violet with warm amber highlights, slightly whimsical storybook mood, crisp shapes, high detail. Tall portrait orientation approximately 2:3. No text, no letters, no numbers, no watermark, no UI elements, no human figures."

declare -A PROMPTS
PROMPTS[bg_title]="Exterior of a small Czech mountain cabin (chata) at midnight seen from the garden path, full moon in a starry sky, dark spruce forest around, one softly glowing amber window, wooden porch, parked old car barely visible at the side. $STYLE"
PROMPTS[bg_bedroom]="Interior of a dark cozy cabin bedroom at midnight: a bed with rumpled blanket in the lower left, moonlight beam entering through a small window, a wooden wardrobe, a desk with small objects, a chair with clothes draped over it, a closed wooden door on the right, deep shadows everywhere. $STYLE"
PROMPTS[bg_stairs]="A dark old wooden staircase inside a cabin viewed from the top landing going down, about ten visible steps, worn wooden planks, a railing, faint moonlight from a small window halfway down, deep shadows at the bottom, creaky old wood atmosphere. $STYLE"
PROMPTS[bg_hall]="Dark cabin entrance hallway at night: a long low shoe rack and a messy pile of many different shoes and boots on the floor, coat hooks with jackets above, a wooden front door with a small frosted glass pane letting in faint moonlight. $STYLE"
PROMPTS[bg_living]="Dark cabin living room at night: a wooden dining table in the center, a jacket hanging on a hook, a canvas bag on a chair, a wooden chest of drawers with a slightly open drawer, embers glowing faintly in a small fireplace, moonlight from a window. $STYLE"
PROMPTS[bg_yard]="Night scene outside a cabin: a dirt path leading from a wooden porch through a dark garden toward an old parked hatchback car, fallen branches on the ground, a metal trash bin, tall dark spruce trees, moonlit fog, fireflies. $STYLE"
PROMPTS[bg_road]="First-person view through a car windshield driving on a dark narrow forest road at night, headlight beams illuminating the asphalt and road markings ahead, tall dark spruce trees on both sides, hills silhouetted, patches of fog, starry sky. $STYLE"
PROMPTS[bg_shop]="Interior of a small supermarket at two in the morning, empty aisles with stocked shelves of groceries, cold fluorescent lighting, a shopping basket on the floor, checkout counter in the distance, slightly eerie but friendly mood. $STYLE"
PROMPTS[bg_dawn]="First-person view through a car windshield driving on a forest road at early dawn, sky turning orange and pink over dark hills, mist in the valleys, silhouetted spruce trees, headlights becoming unnecessary, hopeful mood. $STYLE"
PROMPTS[sprite_boy]="A single full-body cartoon character: a teenage boy with short tousled brown hair in striped pajamas and slippers wearing a small backpack, sneaking pose on tiptoes with knees bent, holding a small flashlight, mischievous determined expression, flat 2D game character style with soft shading matching a storybook night adventure game. Entire background must be one solid uniform pure magenta color hex FF00FF with no gradients, no shadows on the background. No text, no watermark."

order=(bg_title bg_bedroom bg_stairs bg_hall bg_living bg_yard bg_road bg_shop bg_dawn sprite_boy)
for name in "${order[@]}"; do
  if [ -s "$OUT/$name.png" ]; then echo "SKIP $name"; continue; fi
  echo "=== GENERATING $name ==="
  bash "$SKILL" "${PROMPTS[$name]}" "$OUT/$name.png" </dev/null
  echo "=== DONE $name (exit $?) ==="
done
echo "ALL DONE"
