// All drawing for Emberwild. Flat canvas shapes, a sky tint that follows
// the day clock, firelight cut out of the night, and a HUD with health,
// hunger, the day count and the inventory. No images: every sprite is drawn.

const TAU = Math.PI * 2;

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function drawTree(ctx, e, t) {
  const sway = Math.sin(t * 0.9 + e.wobble) * 2;
  ctx.fillStyle = "#6b4a2f";
  ctx.fillRect(e.x - 5, e.y - 4, 10, 20);
  circle(ctx, e.x + sway, e.y - 22, 24, "#2e6b34");
  circle(ctx, e.x - 15 + sway, e.y - 12, 17, "#35823d");
  circle(ctx, e.x + 15 + sway, e.y - 12, 17, "#2a6130");
  if (e.hp < e.maxHp) drawCracks(ctx, e.x, e.y - 20, e.hp / e.maxHp);
}

function drawRock(ctx, e) {
  ctx.fillStyle = "#8d9299";
  ctx.beginPath();
  ctx.moveTo(e.x - 20, e.y + 10);
  ctx.lineTo(e.x - 12, e.y - 12);
  ctx.lineTo(e.x + 4, e.y - 18);
  ctx.lineTo(e.x + 19, e.y - 4);
  ctx.lineTo(e.x + 16, e.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#a9aeb5";
  ctx.beginPath();
  ctx.moveTo(e.x - 12, e.y - 12);
  ctx.lineTo(e.x + 4, e.y - 18);
  ctx.lineTo(e.x + 8, e.y - 2);
  ctx.lineTo(e.x - 6, e.y + 2);
  ctx.closePath();
  ctx.fill();
  if (e.hp < e.maxHp) drawCracks(ctx, e.x, e.y - 6, e.hp / e.maxHp);
}

function drawCracks(ctx, x, y, left) {
  ctx.strokeStyle = "rgba(20,16,10,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 6);
  ctx.lineTo(x - 2, y + 1);
  ctx.lineTo(x - 7, y + 8);
  if (left < 0.6) { ctx.moveTo(x + 7, y - 7); ctx.lineTo(x + 2, y + 2); }
  ctx.stroke();
}

function drawBush(ctx, e, t) {
  circle(ctx, e.x, e.y - 6, 17, "#3d7a35");
  circle(ctx, e.x - 11, e.y - 1, 12, "#356b2e");
  circle(ctx, e.x + 11, e.y - 1, 12, "#478a3c");
  for (let i = 0; i < (e.berries ?? 0); i += 1) {
    const a = i * 2.3 + e.wobble;
    circle(ctx, e.x + Math.cos(a) * 10, e.y - 8 + Math.sin(a) * 6, 3.4, "#d6455a");
  }
}

function drawCampfire(ctx, e, t) {
  circle(ctx, e.x, e.y, 17, "#5d5d5d");
  circle(ctx, e.x, e.y, 12, "#3a3a3a");
  ctx.strokeStyle = "#6b4a2f";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(e.x - 9, e.y + 5); ctx.lineTo(e.x + 9, e.y - 5);
  ctx.moveTo(e.x - 9, e.y - 5); ctx.lineTo(e.x + 9, e.y + 5);
  ctx.stroke();
  const f = 1 + Math.sin(t * 11 + e.x) * 0.25;
  circle(ctx, e.x, e.y - 6 * f, 7 * f, "#ff9d2e");
  circle(ctx, e.x, e.y - 3 * f, 4 * f, "#ffd23e");
}

function drawWall(ctx, e) {
  ctx.fillStyle = "#7d5a36";
  ctx.fillRect(e.x - 20, e.y - 14, 40, 26);
  ctx.fillStyle = "#8f683f";
  ctx.fillRect(e.x - 20, e.y - 14, 40, 8);
  ctx.strokeStyle = "#5e4226";
  ctx.lineWidth = 2;
  ctx.strokeRect(e.x - 20, e.y - 14, 40, 26);
  ctx.beginPath(); ctx.moveTo(e.x, e.y - 14); ctx.lineTo(e.x, e.y + 12); ctx.stroke();
}

function drawWolf(ctx, e, t, player) {
  const dir = Math.sign(player.x - e.x) || 1;
  const run = Math.sin(t * 10 + e.x * 0.05) * 3;
  ctx.fillStyle = e.flash > 0 ? "#c9ccd4" : "#565d68";
  ctx.fillRect(e.x - 16, e.y - 8 + Math.abs(run) * 0.3, 32, 13); // body
  circle(ctx, e.x + dir * 19, e.y - 10, 8, e.flash > 0 ? "#c9ccd4" : "#565d68"); // head
  ctx.fillStyle = "#454b55";
  ctx.beginPath(); // ear
  ctx.moveTo(e.x + dir * 14, e.y - 16);
  ctx.lineTo(e.x + dir * 19, e.y - 22);
  ctx.lineTo(e.x + dir * 21, e.y - 15);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(e.x - dir * 24, e.y - 12, 9, 4); // tail
  ctx.fillRect(e.x - 12, e.y + 5, 5, 9 + run * 0.4); // legs
  ctx.fillRect(e.x + 8, e.y + 5, 5, 9 - run * 0.4);
  circle(ctx, e.x + dir * 22, e.y - 11, 1.8, "#ffb02e"); // eye
}

function drawPlayer(ctx, p, t) {
  const moving = Math.hypot(p.vx, p.vy) > 5;
  const bob = moving ? Math.sin(t * 12) * 2 : Math.sin(t * 2) * 0.8;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 14, 13, 5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#31572c"; // legs
  ctx.fillRect(p.x - 9, p.y + 4 + bob * 0.4, 7, 11);
  ctx.fillRect(p.x + 2, p.y + 4 - bob * 0.4, 7, 11);
  ctx.fillStyle = "#bc6c25"; // coat
  ctx.fillRect(p.x - 11, p.y - 10 + bob * 0.3, 22, 16);
  circle(ctx, p.x, p.y - 17 + bob * 0.3, 9, "#e8b08a"); // head
  ctx.fillStyle = "#606c38"; // cap
  ctx.beginPath(); ctx.arc(p.x, p.y - 19 + bob * 0.3, 9, Math.PI, TAU); ctx.fill();
  // the axe, swung toward the aim while attacking
  const swing = p.swing > 0 ? Math.sin((p.swing / 0.22) * Math.PI) * 1.5 - 0.6 : 0.35;
  const a = p.aim + swing;
  const hx = p.x + Math.cos(p.aim) * 13, hy = p.y - 4 + bob * 0.3;
  ctx.strokeStyle = "#8a5a33";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(a) * 17, hy + Math.sin(a) * 17); ctx.stroke();
  ctx.fillStyle = "#9aa0a6";
  ctx.beginPath();
  const tipX = hx + Math.cos(a) * 19, tipY = hy + Math.sin(a) * 19;
  ctx.arc(tipX, tipY, 5, a - 0.7, a + 0.7);
  ctx.lineTo(tipX, tipY);
  ctx.closePath(); ctx.fill();
}

function bar(ctx, x, y, w, frac, fill, label) {
  ctx.fillStyle = "rgba(10,10,10,0.55)";
  ctx.fillRect(x - 2, y - 2, w + 4, 16);
  ctx.fillStyle = "#3c3c3c";
  ctx.fillRect(x, y, w, 12);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 12);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 10px system-ui, sans-serif";
  ctx.fillText(label, x + 4, y + 10);
}

export function draw(ctx, view, state, t) {
  const { width: W, height: H } = view;
  const camX = clamp(state.player.x - W / 2, 0, Math.max(0, state.worldW - W));
  const camY = clamp(state.player.y - H / 2, 0, Math.max(0, state.worldH - H));
  const dark = state.darkness; // 0 at noon, 1 at deep night

  // meadow
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix("#79a95c", "#1d2b26", dark));
  g.addColorStop(1, mix("#679552", "#16211c", dark));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(-camX, -camY);
  // grass freckles, fixed to the world grid so the ground does not swim
  ctx.fillStyle = `rgba(30,60,25,${0.25 - dark * 0.1})`;
  for (let gx = Math.floor(camX / 46) * 46; gx < camX + W + 46; gx += 46) {
    for (let gy = Math.floor(camY / 46) * 46; gy < camY + H + 46; gy += 46) {
      const n = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
      const r = n - Math.floor(n);
      ctx.fillRect(gx + r * 30, gy + r * 22, 7, 3);
    }
  }
  const drawables = [
    ...state.nodes.filter((e) => e.hp > 0 || e.kind === "bush"),
    ...state.built,
    ...state.wolves,
  ].sort((a, b) => a.y - b.y);
  for (const e of drawables) {
    if (e.x < camX - 60 || e.x > camX + W + 60 || e.y < camY - 70 || e.y > camY + H + 60) continue;
    if (e.kind === "tree") drawTree(ctx, e, t);
    else if (e.kind === "rock") drawRock(ctx, e);
    else if (e.kind === "bush") drawBush(ctx, e, t);
    else if (e.kind === "campfire") drawCampfire(ctx, e, t);
    else if (e.kind === "wall") drawWall(ctx, e);
    else if (e.kind === "wolf") drawWolf(ctx, e, t, state.player);
  }
  for (const d of state.drops) {
    circle(ctx, d.x, d.y - 2, 6, "#a63d40");
    ctx.fillStyle = "#e07a5f";
    ctx.fillRect(d.x - 1.5, d.y - 9, 3, 5);
  }
  drawPlayer(ctx, state.player, t);
  ctx.restore();

  drawNight(ctx, view, state, camX, camY, t);
  drawHud(ctx, view, state);
}

function drawNight(ctx, view, state, camX, camY, t) {
  if (state.darkness < 0.03) return;
  const { width: W, height: H } = view;
  ctx.fillStyle = `rgba(8,10,32,${state.darkness * 0.62})`;
  ctx.fillRect(0, 0, W, H);
  // Warm light is laid additively over the dark: firelight pools and a
  // small halo around the player, so the night reads as lit, not erased.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const warm = (x, y, r, alpha) => {
    const gr = ctx.createRadialGradient(x, y, 2, x, y, r);
    gr.addColorStop(0, `rgba(255,166,66,${alpha})`);
    gr.addColorStop(1, "rgba(255,166,66,0)");
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  };
  for (const e of state.built) if (e.kind === "campfire") warm(e.x - camX, e.y - camY, 130 + Math.sin(t * 9 + e.x) * 10, 0.35 * state.darkness + 0.08);
  warm(state.player.x - camX, state.player.y - camY, 90, 0.13 * state.darkness);
  ctx.restore();
}

function drawHud(ctx, view, state) {
  const { width: W } = view;
  const p = state.player;
  bar(ctx, 16, 16, 170, p.hp / 100, "#d6455a", `HEALTH ${Math.ceil(p.hp)}`);
  bar(ctx, 16, 38, 170, p.hunger / 100, "#e9a13b", `HUNGER ${Math.ceil(p.hunger)}`);
  ctx.fillStyle = "rgba(10,10,10,0.55)";
  ctx.fillRect(W - 196, 14, 180, 40);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(`Day ${state.day} · ${state.phaseLabel}`, W - 24, 33);
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillText(`Score ${state.score}`, W - 24, 49);
  ctx.textAlign = "left";
  // inventory strip
  const inv = state.inventory;
  const items = [
    ["🪵", inv.wood], ["🪨", inv.stone], ["🫐", inv.berry], ["🍖", inv.meat],
  ];
  ctx.fillStyle = "rgba(10,10,10,0.55)";
  ctx.fillRect(16, view.height - 52, 236, 38);
  ctx.font = "16px system-ui, sans-serif";
  items.forEach(([icon, n], i) => {
    ctx.fillText(`${icon} ${n}`, 28 + i * 58, view.height - 28);
  });
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillText(state.hint, 16, view.height - 62);
}

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

function mix(hexA, hexB, f) {
  const a = parseInt(hexA.slice(1), 16), b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * f);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * f);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * f);
  return `rgb(${r},${g},${bl})`;
}
