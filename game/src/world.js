// World generation for Emberwild: a seeded scatter of trees, rocks and
// berry bushes over a meadow, plus the campfire and wall pieces the player
// builds. Everything is plain data; main.js owns the rules, render.js draws.

export const WORLD = { width: 2600, height: 1900 };

/** Small deterministic RNG (mulberry32) so a seed always grows the same vale. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SPREAD = 90; // keep-out radius around the spawn clearing

function scattered(rand, count, kind, hp) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    guard += 1;
    const x = 60 + rand() * (WORLD.width - 120);
    const y = 60 + rand() * (WORLD.height - 120);
    if (Math.hypot(x - WORLD.width / 2, y - WORLD.height / 2) < SPREAD) continue;
    if (out.some((e) => Math.hypot(e.x - x, e.y - y) < 56)) continue;
    out.push({ kind, x, y, hp, maxHp: hp, wobble: rand() * Math.PI * 2 });
  }
  return out;
}

export function growWorld(seed) {
  const rand = rng(seed);
  const nodes = [
    ...scattered(rand, 64, "tree", 3),
    ...scattered(rand, 34, "rock", 4),
    ...scattered(rand, 26, "bush", 1),
  ];
  for (const bush of nodes) if (bush.kind === "bush") bush.berries = 3;
  return { nodes, built: [], drops: [] };
}

/** A fresh wolf, entering from just outside the camera's world edge. */
export function spawnWolf(rand, player) {
  const side = Math.floor(rand() * 4);
  const m = 80;
  const pos = [
    { x: m, y: rand() * WORLD.height },
    { x: WORLD.width - m, y: rand() * WORLD.height },
    { x: rand() * WORLD.width, y: m },
    { x: rand() * WORLD.width, y: WORLD.height - m },
  ][side];
  if (Math.hypot(pos.x - player.x, pos.y - player.y) < 260) pos.x = WORLD.width - pos.x;
  return { kind: "wolf", x: pos.x, y: pos.y, hp: 3, bite: 0, flash: 0 };
}
