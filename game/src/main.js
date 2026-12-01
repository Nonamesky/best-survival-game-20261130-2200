// Emberwild — survive the vale. Chop, gather, build a fire before dark,
// eat, and hold the wolves off until dawn. Plain canvas, no libraries.
import { WORLD, growWorld, rng, spawnWolf } from "./world.js";
import { draw } from "./render.js";
import { shotScene } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const view = { width: canvas.width, height: canvas.height };

const DAY_SECONDS = 95;   // daylight to gather and build
const NIGHT_SECONDS = 65; // the wolves' shift
const CYCLE = DAY_SECONDS + NIGHT_SECONDS;

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") ?? 7) || 7;
const shot = params.get("shot");

const rand = rng(seed * 31 + 5);
const world = growWorld(seed);

const state = {
  worldW: WORLD.width,
  worldH: WORLD.height,
  nodes: world.nodes,
  built: world.built,
  drops: world.drops,
  wolves: [],
  player: {
    x: WORLD.width / 2, y: WORLD.height / 2, vx: 0, vy: 0,
    hp: 100, hunger: 100, aim: 0, swing: 0, hurt: 0,
  },
  inventory: { wood: 0, stone: 0, berry: 0, meat: 0 },
  clock: 20, // seconds into the cycle; the first morning is gentle
  day: 1,
  darkness: 0,
  phaseLabel: "Morning",
  score: 0,
  hint: "WASD to walk · mouse aims · click or Space swings the axe",
  screen: "title", // title | play | over
  wolfTimer: 0,
  time: 0,
};

const keys = new Set();
let mouse = { x: view.width / 2 + 40, y: view.height / 2, down: false };
let audio = null;

function beep(freq, seconds, type = "square", gain = 0.05) {
  if (shot) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + seconds);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + seconds);
  } catch { /* sound is a garnish, never a blocker */ }
}

addEventListener("keydown", (e) => {
  keys.add(e.code);
  if (state.screen === "title" && (e.code === "Enter" || e.code === "Space")) state.screen = "play";
  else if (state.screen === "over" && e.code === "KeyR") location.reload();
  else if (state.screen === "play") {
    if (e.code === "KeyE") eat();
    if (e.code === "Digit1") build("campfire");
    if (e.code === "Digit2") build("wall");
    if (e.code === "Space") { swing(); e.preventDefault(); }
  }
});
addEventListener("keyup", (e) => keys.delete(e.code));
canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (view.width / r.width);
  mouse.y = (e.clientY - r.top) * (view.height / r.height);
});
canvas.addEventListener("mousedown", () => {
  mouse.down = true;
  if (state.screen === "title") state.screen = "play";
  else if (state.screen === "play") swing();
});
addEventListener("mouseup", () => { mouse.down = false; });

function eat() {
  const inv = state.inventory, p = state.player;
  if (inv.meat > 0 && p.hunger < 60) { inv.meat -= 1; p.hunger = Math.min(100, p.hunger + 55); p.hp = Math.min(100, p.hp + 6); beep(520, 0.12, "sine"); state.hint = "Cooked meat: hunger restored."; }
  else if (inv.berry > 0) { inv.berry -= 1; p.hunger = Math.min(100, p.hunger + 22); beep(660, 0.1, "sine"); state.hint = "Berries: a small top-up. Meat fills you properly."; }
  else state.hint = "Nothing to eat — pick berries (click a bush) or hunt at night.";
}

function build(kind) {
  const inv = state.inventory, p = state.player;
  const cost = kind === "campfire" ? { wood: 5, stone: 0 } : { wood: 2, stone: 1 };
  if (inv.wood < cost.wood || inv.stone < cost.stone) {
    state.hint = kind === "campfire" ? "A campfire needs 5 wood." : "A wall needs 2 wood and 1 stone.";
    return;
  }
  inv.wood -= cost.wood; inv.stone -= cost.stone;
  const x = p.x + Math.cos(p.aim) * 44, y = p.y + Math.sin(p.aim) * 44;
  state.built.push({ kind, x, y, hp: kind === "wall" ? 6 : 999 });
  state.score += kind === "campfire" ? 25 : 10;
  beep(240, 0.15, "triangle", 0.07);
  state.hint = kind === "campfire" ? "Fire lit. Wolves keep their distance from the light." : "Wall up. It slows a wolf down.";
}

function swing() {
  const p = state.player;
  if (p.swing > 0) return;
  p.swing = 0.22;
  beep(180, 0.06, "sawtooth", 0.03);
  const reach = 52;
  const tx = p.x + Math.cos(p.aim) * reach, ty = p.y + Math.sin(p.aim) * reach;
  // resources first: the nearest node in the arc takes the hit
  let target = null, best = 1e9;
  for (const e of state.nodes) {
    if (e.hp <= 0 && e.kind !== "bush") continue;
    const d = Math.hypot(e.x - tx, e.y - ty);
    if (d < 34 && d < best) { best = d; target = e; }
  }
  if (target) { hitNode(target); return; }
  for (const w of state.wolves) {
    if (Math.hypot(w.x - tx, w.y - ty) < 36) {
      w.hp -= 1; w.flash = 0.15;
      w.x += Math.cos(p.aim) * 16; w.y += Math.sin(p.aim) * 16;
      beep(140, 0.08, "sawtooth", 0.06);
      if (w.hp <= 0) killWolf(w);
      return;
    }
  }
}

function hitNode(e) {
  const inv = state.inventory;
  if (e.kind === "bush") {
    if ((e.berries ?? 0) > 0) { e.berries -= 1; inv.berry += 1; state.score += 2; beep(880, 0.07, "sine"); state.hint = "Berries picked. Press E to eat."; }
    else state.hint = "That bush is picked clean. It will fruit again by morning.";
    return;
  }
  e.hp -= 1;
  beep(e.kind === "tree" ? 300 : 480, 0.05, "square", 0.04);
  if (e.hp > 0) return;
  if (e.kind === "tree") { inv.wood += 3; state.score += 10; state.hint = "Timber! +3 wood. Fires and walls want wood."; }
  else { inv.stone += 2; state.score += 10; state.hint = "Stone split: +2 stone."; }
  beep(720, 0.12, "triangle", 0.06);
}

function killWolf(w) {
  state.wolves.splice(state.wolves.indexOf(w), 1);
  state.drops.push({ x: w.x, y: w.y });
  state.score += 30;
  state.hint = "Wolf down — it dropped meat. Walk over it, then E to eat.";
  beep(90, 0.25, "sawtooth", 0.07);
}

function update(dt) {
  const p = state.player;
  state.time += dt;
  if (p.swing > 0) p.swing -= dt;
  if (p.hurt > 0) p.hurt -= dt;

  // the clock: dawn, day, dusk, night
  const before = Math.floor(state.clock / CYCLE);
  state.clock += dt;
  if (Math.floor(state.clock / CYCLE) > before) {
    state.day += 1;
    state.score += 100;
    for (const e of state.nodes) if (e.kind === "bush") e.berries = 3;
    state.hint = `Dawn of day ${state.day}. You made it through the night. +100`;
    beep(523, 0.3, "sine", 0.06); setTimeout(() => beep(784, 0.4, "sine", 0.06), 140);
  }
  const phase = state.clock % CYCLE;
  const isNight = phase >= DAY_SECONDS;
  state.phaseLabel = isNight ? "Night — wolves hunt" : phase < 12 ? "Morning" : phase > DAY_SECONDS - 12 ? "Dusk — build the fire" : "Daylight";
  const nightFrac = isNight ? Math.min(1, (phase - DAY_SECONDS) / 10, (CYCLE - phase) / 10 + 0.2) : Math.max(0, 1 - (DAY_SECONDS - phase) / 8) * 0.25;
  state.darkness = isNight ? Math.max(0.45, nightFrac) : (phase > DAY_SECONDS - 12 ? (phase - (DAY_SECONDS - 12)) / 12 * 0.45 : 0);

  // movement
  let dx = 0, dy = 0;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) dx -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) dx += 1;
  if (keys.has("KeyW") || keys.has("ArrowUp")) dy -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) dy += 1;
  const len = Math.hypot(dx, dy) || 1;
  const speed = p.hunger <= 0 ? 95 : 175;
  p.vx = (dx / len) * speed * (dx || dy ? 1 : 0);
  p.vy = (dy / len) * speed * (dx || dy ? 1 : 0);
  p.x = clamp(p.x + p.vx * dt, 24, WORLD.width - 24);
  p.y = clamp(p.y + p.vy * dt, 24, WORLD.height - 24);
  // walls and rocks are solid enough to walk around
  for (const e of state.built) if (e.kind === "wall") pushOut(p, e, 30);
  const camX = clamp(p.x - view.width / 2, 0, Math.max(0, WORLD.width - view.width));
  const camY = clamp(p.y - view.height / 2, 0, Math.max(0, WORLD.height - view.height));
  p.aim = Math.atan2(mouse.y + camY - p.y, mouse.x + camX - p.x);
  if (mouse.down && state.screen === "play") swing();

  // hunger and health
  p.hunger = Math.max(0, p.hunger - dt * (100 / 240));
  if (p.hunger <= 0) p.hp -= dt * 2.2;
  const nearFire = state.built.some((e) => e.kind === "campfire" && Math.hypot(e.x - p.x, e.y - p.y) < 110);
  if (nearFire && p.hunger > 20) p.hp = Math.min(100, p.hp + dt * 2.5);
  if (p.hp <= 0) { state.screen = "over"; beep(70, 0.8, "sawtooth", 0.08); }

  // wolves
  if (isNight) {
    state.wolfTimer -= dt;
    const wanted = Math.min(2 + state.day, 7);
    if (state.wolfTimer <= 0 && state.wolves.length < wanted) {
      state.wolves.push(spawnWolf(rand, p));
      state.wolfTimer = 6;
    }
  } else if (state.wolves.length && phase > 4) {
    state.wolves.length = 0; // dawn scatters them
  }
  for (const w of [...state.wolves]) {
    if (w.flash > 0) w.flash -= dt;
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    const scared = nearFireLight(w);
    if (!scared && d > 30) { w.x += ((p.x - w.x) / d) * 118 * dt; w.y += ((p.y - w.y) / d) * 118 * dt; }
    for (const e of state.built) if (e.kind === "wall") pushOut(w, e, 30);
    w.bite -= dt;
    if (!scared && d < 34 && w.bite <= 0) {
      w.bite = 0.9;
      p.hp -= 9; p.hurt = 0.3;
      beep(110, 0.15, "sawtooth", 0.07);
      state.hint = "Bitten! Fight back with the axe, or stay by the fire.";
    }
  }
  // meat pickups
  for (const d of [...state.drops]) {
    if (Math.hypot(d.x - p.x, d.y - p.y) < 26) {
      state.drops.splice(state.drops.indexOf(d), 1);
      state.inventory.meat += 1;
      beep(760, 0.09, "sine");
    }
  }
}

function nearFireLight(w) {
  return state.built.some((e) => e.kind === "campfire" && Math.hypot(e.x - w.x, e.y - w.y) < 120);
}

function pushOut(o, e, r) {
  const d = Math.hypot(o.x - e.x, o.y - e.y);
  if (d > 0 && d < r) { o.x = e.x + ((o.x - e.x) / d) * r; o.y = e.y + ((o.y - e.y) / d) * r; }
}

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

function overlay(title, lines) {
  ctx.fillStyle = "rgba(8,12,8,0.72)";
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.fillStyle = "#f3e9d2";
  ctx.textAlign = "center";
  ctx.font = "bold 44px Georgia, serif";
  ctx.fillText(title, view.width / 2, view.height / 2 - 90);
  ctx.font = "17px system-ui, sans-serif";
  lines.forEach((line, i) => ctx.fillText(line, view.width / 2, view.height / 2 - 40 + i * 27));
  ctx.textAlign = "left";
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.screen === "play" && !shot) update(dt);
  draw(ctx, view, state, state.time + (shot ? 0 : dt));
  if (state.screen === "title") {
    overlay("EMBERWILD", [
      "Survive the vale: gather by day, burn bright by night.",
      "WASD / arrows — walk · mouse — aim · click / Space — swing the axe",
      "Click trees, rocks and bushes to gather.  E — eat.",
      "1 — campfire (5 wood) · 2 — wall (2 wood, 1 stone)",
      "Wolves hunt after dark and fear the firelight.",
      "",
      "Click or press Enter to begin",
    ]);
  } else if (state.screen === "over") {
    overlay("THE VALE KEEPS YOU", [
      `You survived ${state.day - 1} full ${state.day - 1 === 1 ? "night" : "nights"} · score ${state.score}`,
      "",
      "Press R to try another life",
    ]);
  }
  requestAnimationFrame(frame);
}

if (shot) shotScene(state, shot);
requestAnimationFrame(frame);
