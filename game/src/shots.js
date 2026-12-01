// Deterministic screenshot scenes for Emberwild, opened as
// game/index.html?shot=<name>&seed=1. Each scene stages a real mid-game
// moment with the game's own state — the same world, rules and HUD the
// player sees — and freezes it there for the maker's screenshots.
import { WORLD } from "./world.js";

export function shotScene(state, name) {
  const p = state.player;
  state.screen = "play";
  state.inventory = { wood: 7, stone: 3, berry: 2, meat: 1 };
  state.score = 145;

  if (name === "day") {
    state.clock = 34; // late morning
    state.darkness = 0;
    state.phaseLabel = "Daylight";
    state.hint = "Chop trees, split rocks, pick berries — before dusk.";
    aimAtNearestTree(state);
    p.swing = 0.12;
  } else if (name === "night") {
    state.clock = 118; // deep night
    state.darkness = 0.92;
    state.phaseLabel = "Night — wolves hunt";
    state.day = 2;
    state.score = 265;
    state.built.push({ kind: "campfire", x: p.x + 58, y: p.y + 26, hp: 999 });
    state.wolves.push(
      { kind: "wolf", x: p.x - 190, y: p.y - 60, hp: 3, bite: 0, flash: 0 },
      { kind: "wolf", x: p.x + 230, y: p.y + 90, hp: 3, bite: 0, flash: 0 },
    );
    p.aim = Math.atan2(-60, -190);
    state.hint = "The pack circles the firelight. Hold till dawn.";
  } else if (name === "build") {
    state.clock = 82; // dusk
    state.darkness = 0.3;
    state.phaseLabel = "Dusk — build the fire";
    state.built.push(
      { kind: "campfire", x: p.x + 66, y: p.y - 8, hp: 999 },
      { kind: "wall", x: p.x - 62, y: p.y - 30, hp: 6 },
      { kind: "wall", x: p.x - 62, y: p.y + 16, hp: 6 },
    );
    state.inventory = { wood: 2, stone: 1, berry: 3, meat: 1 };
    p.aim = 0.4;
    state.hint = "Walls up, fire laid. Night is coming.";
  } else if (name === "title") {
    state.screen = "title";
    state.clock = 30;
    state.darkness = 0;
  }
  state.time = 3.2; // a lived-in frame: trees mid-sway, fire mid-flicker
  p.x = Math.min(Math.max(p.x, 340), WORLD.width - 340);
  p.y = Math.min(Math.max(p.y, 280), WORLD.height - 280);
}

function aimAtNearestTree(state) {
  const p = state.player;
  let best = null, bd = 1e9;
  for (const e of state.nodes) {
    if (e.kind !== "tree") continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bd) { bd = d; best = e; }
  }
  if (best) {
    p.x = best.x - 34; p.y = best.y + 16;
    p.aim = Math.atan2(best.y - p.y, best.x - p.x);
  }
}
