/* coded flowers 💐  made by @nikkilogsoff (MIT) */
(() => {
"use strict";

// Where the hosted copy lives. Used by the send button when you run from a local file.
const PUBLIC_URL = "https://neetikapaliwal98.github.io/coded-flowers/";

const BG = "#0b0d1d";
const CELL = 11.5;                       // spacing between characters
const FONT = 'ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace';
const GLYPHS = "01<>/\\{}[]=+*#;";       // flickered through before a character settles
const FRESH = 0.32;                      // seconds a new character keeps flickering

// ---------- small helpers ----------
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v) => 1 - Math.pow(1 - clamp(v), 3);
const TAU = Math.PI * 2;
const rad = (d) => (d * Math.PI) / 180;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => {
  const x = hex(a), y = hex(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("");
};
// the line character that best follows a direction (screen coordinates)
const lineGlyph = (dx, dy) => {
  const a = ((Math.atan2(dy, dx) * 180) / Math.PI + 180) % 180;
  return a < 22.5 || a >= 157.5 ? "-" : a < 67.5 ? "\\" : a < 112.5 ? "|" : "/";
};

// ---------- glyph sprites (fast to stamp thousands of times) ----------
const sprites = new Map();
function sprite(glyph, color, size) {
  const key = glyph + color + size;
  let c = sprites.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = Math.ceil(size * 1.7) * 2;
    const g = c.getContext("2d");
    g.scale(2, 2);
    g.font = `bold ${size}px ${FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = color;
    g.fillText(glyph, c.width / 4, c.height / 4);
    sprites.set(key, c);
  }
  return c;
}
function stamp(g, glyph, color, x, y, size = 16) {
  const c = sprite(glyph, color, size);
  g.drawImage(c, x - c.width / 4, y - c.height / 4, c.width / 2, c.height / 2);
}
// a character that flickers through code while it is brand new
function grown(g, p, t, x = p.x, y = p.y) {
  const age = t - p.born;
  if (age < 0) return;
  if (age < FRESH) {
    const i = (Math.floor(t * 24) + p.id * 7) % GLYPHS.length;
    stamp(g, GLYPHS[i], "#fff6dc", x, y, p.size);
  } else stamp(g, p.glyph, p.color, x, y, p.size);
}

let uid = 0;
const cell = (x, y, glyph, color, born, size = 16) => ({ x, y, glyph, color, born, size, id: uid++ });

// ---------- petals and leaves ----------
const SHAPES = {
  round: (t) => Math.sqrt(Math.max(0, 1 - ((t - 0.56) / 0.46) ** 2)),
  cup:   (t) => Math.pow(Math.sin(Math.PI * clamp(0.14 + 0.86 * t)), 0.85),
  point: (t) => Math.pow(Math.sin(Math.PI * Math.pow(clamp(t), 0.78)), 1.05),
};

function petal({ ox = 0, oy = 0, angle, len, wid, shape, color, light, fill, start, dur, style }) {
  const ux = Math.cos(angle), uy = Math.sin(angle), vx = -uy, vy = ux;
  const at = (u, v) => [ox + ux * u + vx * v, oy + uy * u + vy * v];
  const half = (u) => SHAPES[shape](u / len) * wid;
  const N = 18, left = [], right = [];
  for (let i = 0; i <= N; i++) {
    const u = (len * i) / N;
    left.push(at(u, -half(u)));
    right.push(at(u, half(u)));
  }
  const cells = [];
  const bornAt = (u) => start + (u / len) * dur + rnd() * 0.12;
  // outline
  const outline = left.concat(right.slice().reverse());
  let carry = 0;
  for (let i = 1; i < outline.length; i++) {
    const [ax, ay] = outline[i - 1], [bx, by] = outline[i];
    const d = Math.hypot(bx - ax, by - ay);
    while (carry < d) {
      const k = carry / d, x = ax + (bx - ax) * k, y = ay + (by - ay) * k;
      const u = (x - ox) * ux + (y - oy) * uy;
      if (u > len * 0.14) {
        const side = (x - ox) * vx + (y - oy) * vy;
        const glyph = style === "leaf" ? (side < 0 ? "{" : "}") : lineGlyph(bx - ax, by - ay);
        cells.push(cell(x, y, glyph, mix(light, "#ffffff", 0.12), bornAt(u), 15));
      }
      carry += CELL * 0.82;
    }
    carry -= d;
  }
  // inside
  for (let u = CELL; u < len - CELL * 0.5; u += CELL) {
    const h = half(u) - CELL * 0.6;
    const cols = Math.floor(h / (CELL * 0.86));
    for (let j = -cols; j <= cols; j++) {
      const v = j * CELL * 0.86;
      const [x, y] = at(u, v);
      const shade = mix(color, light, clamp((u / len) * 0.9 + rnd() * 0.25 - 0.1));
      let glyph = pick(fill), col = shade;
      if (style === "leaf" && j === 0) { glyph = "~"; col = light; }
      if (style === "lily" && j === 0 && u < len * 0.78) { glyph = lineGlyph(ux, uy); col = mix(color, "#ff6fa5", 0.45); }
      cells.push(cell(x, y, glyph, col, bornAt(u), 15));
    }
  }
  return { cells, poly: outline, ox, oy, tint: mix(BG, color, style === "leaf" ? 0.3 : 0.42), start, dur, end: start + dur + 0.2 };
}

// ---------- flower heads ----------
function rose(r, c, t0) {
  const parts = [];
  // five broad outer petals
  for (let i = 0; i < 5; i++)
    parts.push(petal({ angle: rad(-90) + (i * TAU) / 5, len: r, wid: r * 0.66, shape: "round",
      color: c.deep, light: c.mid, fill: [":", "%", ";"], start: t0 + 0.55 + i * 0.05, dur: 0.75 }));
  // then curled crescent petals spiralling into the heart
  for (let i = 9; i >= 0; i--) {
    const outer = r * (0.17 + i * 0.062), from = i * 2.4, span = rad(175 - i * 4);
    const start = t0 + 0.1 + i * 0.08;
    const pt = (k, d) => [Math.cos(from + span * k) * d, Math.sin(from + span * k) * d];
    const poly = [];
    for (let j = 0; j <= 20; j++) poly.push(pt(j / 20, outer));
    for (let j = 20; j >= 0; j--) poly.push(pt(j / 20, outer - Math.sin((Math.PI * j) / 20) * r * 0.2));
    const cells = [];
    const n = Math.max(5, Math.round((outer * span) / 9));
    for (let j = 0; j <= n; j++) {
      const k = j / n, born = start + k * 0.4;
      const [x, y] = pt(k, outer), [dx, dy] = pt(k + 0.01, outer);
      cells.push(cell(x, y, lineGlyph(dx - x, dy - y), mix(c.light, "#ffffff", i % 2 ? 0.25 : 0), born, 15));
      if (j % 2 && k > 0.12 && k < 0.88) {
        const [ix, iy] = pt(k, outer - 8);
        cells.push(cell(ix, iy, pick(["&", "%", "@"]), mix(c.mid, c.light, 0.3), born + 0.08, 13));
      }
    }
    parts.push({ cells, poly, ox: 0, oy: 0, tint: mix(BG, i % 2 ? c.mid : c.deep, 0.62), start, dur: 0.6, end: start + 0.9 });
  }
  parts.push({ cells: [cell(0, 0, "@", c.light, t0, 19)], start: t0, dur: 0.4, end: t0 + 0.6 });
  return parts;
}

function tulip(h, c, t0) {
  const base = h * 0.45, up = rad(-90);
  const p = (angle, len, wid, color, light, start) =>
    petal({ oy: base, angle, len, wid, shape: "cup", color, light, fill: ["v", "V", "y", ":"], start, dur: 0.9 });
  return [
    p(up, h * 1.04, h * 0.25, c.deep, c.mid, t0 + 0.35),
    p(up - rad(19), h * 0.95, h * 0.26, mix(c.deep, c.mid, 0.5), c.light, t0 + 0.2),
    p(up + rad(19), h * 0.95, h * 0.26, mix(c.deep, c.mid, 0.5), c.light, t0 + 0.2),
    p(up, h * 0.76, h * 0.25, c.mid, c.light, t0),
  ];
}

function lily(r, c, t0, turn) {
  const parts = [];
  [0, 2, 4, 1, 3, 5].forEach((i, n) => {
    parts.push(petal({
      angle: turn + (i * TAU) / 6, len: n < 3 ? r : r * 0.9, wid: r * 0.23, shape: "point", style: "lily",
      color: n < 3 ? c.deep : c.mid, light: c.light, fill: [":", "'", "*", "."], start: t0 + (n < 3 ? 0 : 0.3), dur: 0.95,
    }));
  });
  const stamens = [];
  for (let i = 0; i < 5; i++) {
    const a = turn + rad(30) + (i * TAU) / 5, len = r * (0.34 + rnd() * 0.12);
    for (let d = 8; d < len; d += 9)
      stamens.push(cell(Math.cos(a) * d, Math.sin(a) * d, lineGlyph(Math.cos(a), Math.sin(a)), "#ffe9a8", t0 + 0.9 + d / 200, 13));
    stamens.push(cell(Math.cos(a) * (len + 5), Math.sin(a) * (len + 5), "o", "#ffc46b", t0 + 1.35, 17));
  }
  parts.push({ cells: stamens, start: t0 + 0.9, dur: 0.5, end: t0 + 1.6 });
  return parts;
}

function breath(r, t0) {
  const cells = [];
  for (let i = 0; i < 9; i++) {
    const a = rad(-90) + (rnd() - 0.5) * rad(210), d = r * (0.35 + rnd() * 0.65);
    const x = Math.cos(a) * d, y = Math.sin(a) * d;
    for (let s = 6; s < d - 6; s += 9) cells.push(cell((x * s) / d, (y * s) / d, ".", "#7fae8c", t0 + s / 150, 15));
    const col = pick(["#ffffff", "#fff4fb", "#e9e0ff", "#ffe9f1"]);
    const born = t0 + d / 150 + rnd() * 0.35;
    cells.push(cell(x, y, pick(["*", "o", "*"]), col, born, 18));
    for (let k = 0; k < 2; k++) cells.push(cell(x + (rnd() - 0.5) * 18, y + (rnd() - 0.5) * 18, pick([".", "'", "°"]), col, born + 0.1, 15));
  }
  return [{ cells, start: t0, dur: 0.8, end: t0 + 1.4 }];
}

// ---------- the bouquet (tie point is 0,0 and up is negative) ----------
const COLORS = {
  pink:     { deep: "#c94f86", mid: "#ff8fbd", light: "#ffd3e4" },
  blush:    { deep: "#d96f8e", mid: "#ffabc2", light: "#ffe4ea" },
  peach:    { deep: "#d9774f", mid: "#ffab84", light: "#ffdcc2" },
  lavender: { deep: "#7e6bc4", mid: "#b7a2f2", light: "#e6dcff" },
  white:    { deep: "#a7a3c4", mid: "#e4e0f2", light: "#ffffff" },
};

const things = [];   // everything that sways: flowers, sprigs, leaves
const stems = [];

function addStem(tx, ty, sx, bx, start, thing) {
  const pts = [];
  const push = (x, y, dx, dy, u) => pts.push({ x, y, u, glyph: lineGlyph(dx, dy), color: pick(["#4f9d6e", "#6cbb84", "#5fae7a"]), size: 17, id: uid++, born: 0 });
  const by = 250 + rnd() * 30;
  const L = Math.hypot(sx - bx, by);
  for (let d = 0; d < L; d += 12) { const k = d / L; push(bx + (sx - bx) * k, by * (1 - k), sx - bx, -by, 0); }
  const cx = sx * 0.6, cy = ty * 0.55;
  const q = (k) => [(1 - k) ** 2 * sx + 2 * (1 - k) * k * cx + k * k * tx, 2 * (1 - k) * k * cy + k * k * ty];
  let prev = q(0), acc = 0;
  for (let i = 1; i <= 200; i++) {
    const p = q(i / 200);
    acc += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    if (acc >= 12) { push(p[0], p[1], p[0] - prev[0], p[1] - prev[1], i / 200); acc = 0; }
    prev = p;
  }
  pts.forEach((p, i) => (p.born = start + (i / pts.length) * 2.1));
  stems.push({ pts, thing });
}

function add(kind, x, y, parts, opts = {}) {
  const t = {
    kind, x, y, parts, tilt: opts.tilt || 0, z: opts.z || 0,
    radius: opts.radius || 90, phase: rnd() * TAU, ox: 0, oy: 0, vx: 0, vy: 0,
    end: Math.max(...parts.map((p) => p.end)) + FRESH,
  };
  things.push(t);
  return t;
}

function build() {
  seed = 7; uid = 0;
  things.length = 0; stems.length = 0;

  const head = (kind, x, y, parts, opts, sx, bx, st) => addStem(x, y + (opts.drop || 0), sx, bx, st, add(kind, x, y, parts, opts));

  head("tulip", 8, -650, tulip(165, COLORS.peach, 3.3), { z: 1, drop: 72, radius: 80 }, 2, -6, 0.1);
  head("tulip", -200, -605, tulip(150, COLORS.pink, 3.6), { z: 1, drop: 62, tilt: rad(-20), radius: 75 }, -16, 62, 0.25);
  head("tulip", 205, -590, tulip(148, COLORS.lavender, 3.9), { z: 1, drop: 62, tilt: rad(20), radius: 75 }, 16, -62, 0.3);
  head("lily", -218, -418, lily(138, COLORS.white, 3.3, rad(-100)), { z: 2, radius: 120 }, -24, 88, 0.15);
  head("lily", 226, -396, lily(132, COLORS.lavender, 3.6, rad(-78)), { z: 2, radius: 115 }, 24, -88, 0.2);
  head("rose", 4, -425, rose(122, COLORS.pink, 2.6), { z: 4, radius: 118 }, 0, 14, 0);
  head("rose", -126, -268, rose(76, COLORS.peach, 3.5), { z: 5, radius: 72 }, -12, 40, 0.35);
  head("rose", 134, -258, rose(79, COLORS.blush, 3.8), { z: 5, radius: 74 }, 12, -40, 0.4);

  const leaf = (x, y, deg, len, start, z) => {
    const dx = Math.cos(rad(deg)), dy = Math.sin(rad(deg));
    const t = add("leaf", x, y, [petal({ angle: rad(deg), len, wid: len * 0.2, shape: "point", style: "leaf",
      color: "#2f7d55", light: "#9be0a8", fill: ["~"], start, dur: 0.9 })], { z, radius: len * 0.6 });
    addStem(x + dx * 6, y + dy * 6, x * 0.08, -x * 0.2, 0.3, t);
  };
  leaf(-118, -168, 197, 185, 1.7, 0);
  leaf(120, -160, -17, 185, 1.85, 0);
  leaf(-150, -330, 222, 195, 2.0, 0);
  leaf(154, -322, -42, 195, 2.15, 0);
  leaf(-78, -520, 248, 170, 2.3, 0);
  leaf(96, -510, -68, 165, 2.45, 0);
  leaf(-58, -112, 165, 120, 1.55, 3);
  leaf(60, -108, 15, 120, 1.65, 3);

  [[-108, -662, 0], [118, -690, 0], [-318, -500, 0], [322, -478, 0], [-305, -318, 3],
   [312, -302, 3], [-112, -470, 3], [128, -478, 3], [2, -245, 6], [-228, -215, 6], [232, -208, 6]]
    .forEach(([x, y, z], i) => {
      const t = add("breath", x, y, breath(58, 4.9 + i * 0.09), { z, radius: 55 });
      addStem(x, y, x * 0.05, -x * 0.12, 0.6, t);
    });

  things.sort((a, b) => a.z - b.z);
}

const RIBBON_AT = 6.5, TYPE_AT = 7.5, LETTER = 0.13;
const GROWN_AT = 7.2;

// ---------- canvas and layout ----------
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const layer = document.createElement("canvas"), lg = layer.getContext("2d");
const glow = document.createElement("canvas"), gg = glow.getContext("2d");
const haze = document.createElement("canvas"), hg = haze.getContext("2d");
let W = 1920, H = 1080, view = { x: 960, y: 800, s: 1 }, backdrop;
let portrait = window.innerHeight > window.innerWidth;

function layout() {
  W = portrait ? 1080 : 1920;
  H = portrait ? 1920 : 1080;
  view = portrait ? { x: 540, y: 1250, s: 1.33 } : { x: 960, y: 768, s: 0.98 };
  canvas.width = layer.width = W;
  canvas.height = layer.height = H;
  glow.width = W / 4; glow.height = H / 4;
  haze.width = W / 10; haze.height = H / 10;
  paintBackdrop();
  fit();
  document.getElementById("format").textContent = portrait ? "16:9" : "9:16";
}
function fit() {
  const box = document.getElementById("stage").getBoundingClientRect();
  const s = Math.min(box.width / W, box.height / H);
  canvas.style.width = W * s + "px";
  canvas.style.height = H * s + "px";
  document.body.style.background = BG;
}
function paintBackdrop() {
  backdrop = document.createElement("canvas");
  backdrop.width = W; backdrop.height = H;
  const g = backdrop.getContext("2d");
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const cy = view.y - 360 * view.s;
  const warm = g.createRadialGradient(view.x, cy, 0, view.x, cy, 720 * view.s);
  warm.addColorStop(0, "rgba(255,170,130,0.17)");
  warm.addColorStop(0.45, "rgba(190,100,150,0.08)");
  warm.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = warm; g.fillRect(0, 0, W, H);
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    g.globalAlpha = 0.08 + r() * 0.2;
    stamp(g, r() < 0.8 ? "." : "+", "#cfd3ff", r() * W, r() * H, 14);
  }
  g.globalAlpha = 1;
}

// ---------- ribbon ----------
const segment = window.Intl && Intl.Segmenter
  ? (s) => Array.from(new Intl.Segmenter().segment(s), (p) => p.segment)
  : (s) => Array.from(s);
const cleanName = (s) => segment((s || "").replace(/\s+/g, " ").trim()).slice(0, 24).join("");
let name = cleanName(new URLSearchParams(location.search).get("to")) || "for you";
let typeFrom = TYPE_AT;

const bow = [];
(() => {
  let n = 0;
  const line = (pt, steps, color, start) => {
    let prev = pt(0);
    for (let i = 1; i <= steps; i++) {
      const p = pt(i / steps);
      bow.push({ x: p[0], y: p[1], glyph: lineGlyph(p[0] - prev[0], p[1] - prev[1]), color, size: 17, id: n++, born: RIBBON_AT + start + (i / steps) * 0.5 });
      prev = p;
    }
  };
  for (const side of [-1, 1]) {
    for (const [k, color] of [[1, "#ffb3cf"], [0.64, "#ff8fbd"]])
      line((t) => [side * Math.sin(Math.PI * t) * 112 * k, -Math.sin(TAU * t) * 34 * k - Math.sin(Math.PI * t) * 12], Math.round(26 * k), color, 0.2);
    line((t) => [side * (10 + t * 74 + Math.sin(t * 5) * 8), 10 + t * 158], 15, "#ff8fbd", 0.45);
    line((t) => [side * (24 + t * 80 + Math.sin(t * 5) * 8), 8 + t * 146], 14, "#ffb3cf", 0.5);
  }
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++)
    bow.push({ x: i * 8, y: j * 10, glyph: "@", color: "#ffd3e4", size: 16, id: n++, born: RIBBON_AT + 0.1 });
})();

function drawRibbon(g, t) {
  if (t < RIBBON_AT) return;
  for (const p of bow) grown(g, p, t);
  const letters = segment(name);
  g.font = `bold 40px ${FONT}`;
  const full = g.measureText(name).width;
  const k = ease((t - RIBBON_AT - 0.4) / 0.6);
  if (k <= 0) return;
  const half = Math.max(150, full / 2 + 56) * k, y = 86;
  g.beginPath();
  g.moveTo(-half, y - 34);
  g.quadraticCurveTo(0, y - 24, half, y - 34);
  g.lineTo(half - 24, y);
  g.lineTo(half, y + 34);
  g.quadraticCurveTo(0, y + 44, -half, y + 34);
  g.lineTo(-half + 24, y);
  g.closePath();
  g.fillStyle = "#6d2449";
  g.fill();
  for (let x = -half + 18; x <= half - 16; x += 13) {
    const bend = 5 * (1 - (x / half) ** 2);
    stamp(g, "=", "#ff9ec4", x, y - 31 + bend, 15);
    stamp(g, "=", "#ff9ec4", x, y + 33 + bend, 15);
  }
  const typed = clamp(Math.floor((t - typeFrom) / LETTER), 0, letters.length);
  const text = letters.slice(0, typed).join("");
  g.textAlign = "left"; g.textBaseline = "middle";
  g.fillStyle = "#fff4e8";
  g.fillText(text, -full / 2, y + 5);
  const typing = typed < letters.length;
  if (t >= typeFrom - 0.4 && (typing || (t - typeFrom - letters.length * LETTER < 1.6 && Math.floor(t * 3) % 2 === 0)))
    g.fillText("_", -full / 2 + g.measureText(text).width, y + 5);
}

// ---------- falling petals ----------
const PETAL_COLORS = ["#ff8fbd", "#ffd3e4", "#ffab84", "#b7a2f2", "#ffffff"];
let petals = [], nextDrift = 0;
function drop(x, y, vx, vy) {
  petals.push({ x, y, vx, vy, glyph: "()*~,'o}{"[Math.floor(Math.random() * 9)], color: PETAL_COLORS[Math.floor(Math.random() * 5)],
    size: 15 + Math.floor(Math.random() * 3) * 3, age: 0, life: 4 + Math.random() * 3, phase: Math.random() * TAU });
}
function updatePetals(dt, t) {
  if (t > GROWN_AT) {
    nextDrift -= dt;
    if (nextDrift <= 0) {
      nextDrift = 0.28 + Math.random() * 0.3;
      drop((Math.random() - 0.5) * 640, -680 + Math.random() * 400, (Math.random() - 0.5) * 20, 20);
    }
  }
  for (const p of petals) {
    p.age += dt;
    p.vy += (48 - p.vy) * dt * 1.6;
    p.vx += (Math.sin(p.age * 2.2 + p.phase) * 34 - p.vx) * dt * 1.4;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  petals = petals.filter((p) => p.age < p.life);
}

// ---------- motion ----------
const mouse = { x: 1e5, y: 1e5 };
function updateSway(dt, t) {
  const breeze = clamp((t - GROWN_AT + 1) / 2);
  for (const o of things) {
    const reach = -o.y / 650;            // higher flowers move more
    let tx = (Math.sin(t * 1.25 + o.x * 0.006) * 11 + Math.sin(t * 2.1 + o.phase) * 3) * reach * breeze;
    let ty = Math.sin(t * 1.7 + o.phase) * 3 * breeze;
    const dx = o.x + o.ox - mouse.x, dy = o.y + o.oy - mouse.y;
    const d = Math.hypot(dx, dy) || 1, near = o.radius + 110;
    if (d < near) {
      const push = (1 - d / near) * (o.kind === "leaf" ? 45 : 70);
      tx += (dx / d) * push;
      ty += (dy / d) * push * 0.6;
    }
    // under-damped spring, so it overshoots a little on the way back
    o.vx += ((tx - o.ox) * 70 - o.vx * 7) * dt;
    o.vy += ((ty - o.oy) * 70 - o.vy * 7) * dt;
    o.ox += o.vx * dt;
    o.oy += o.vy * dt;
  }
}

// ---------- drawing ----------
function drawPart(g, part, t) {
  if (part.poly) {
    const k = ease((t - part.start) / part.dur);
    if (k > 0) {
      g.save();
      g.translate(part.ox, part.oy); g.scale(k, k); g.translate(-part.ox, -part.oy);
      g.beginPath();
      part.poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.globalAlpha = 0.95;
      g.fillStyle = part.tint;
      g.fill();
      g.restore();
    }
  }
  for (const p of part.cells) grown(g, p, t);
}

// once a flower has finished growing it is kept as one picture
function cached(o) {
  if (!o.image) {
    // trim the picture to the flower, so there are far fewer pixels to move each frame
    let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
    for (const part of o.parts)
      for (const [x, y] of part.cells.map((c) => [c.x, c.y]).concat(part.poly || [])) {
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
    o.left = Math.floor(x0) - 16;
    o.top = Math.floor(y0) - 16;
    o.image = document.createElement("canvas");
    o.image.width = Math.ceil(x1) + 16 - o.left;
    o.image.height = Math.ceil(y1) + 16 - o.top;
    const g = o.image.getContext("2d");
    g.translate(-o.left, -o.top);
    for (const part of o.parts) drawPart(g, part, 100);
  }
  return o.image;
}

function drawThing(g, o, t) {
  g.save();
  g.translate(o.x + o.ox, o.y + o.oy);
  g.rotate(o.tilt + (o.kind === "leaf" ? o.ox * 0.0012 : o.ox * 0.0035));
  if (t > o.end) { const image = cached(o); g.drawImage(image, o.left, o.top); }
  else for (const part of o.parts) drawPart(g, part, t);
  g.restore();
}

function draw(t) {
  lg.setTransform(1, 0, 0, 1, 0, 0);
  lg.clearRect(0, 0, W, H);
  lg.setTransform(view.s, 0, 0, view.s, view.x, view.y);
  for (const s of stems)
    for (const p of s.pts) {
      const w = Math.pow(p.u, 1.5);
      grown(lg, p, t, p.x + s.thing.ox * w, p.y + s.thing.oy * w);
    }
  for (const o of things) drawThing(lg, o, t);
  drawRibbon(lg, t);
  for (const p of petals) {
    lg.globalAlpha = clamp((p.life - p.age) / 1.2) * clamp(p.age * 6);
    stamp(lg, p.glyph, p.color, p.x, p.y, p.size);
  }
  lg.globalAlpha = 1;

  // glow: shrink the flowers twice, then stretch them back over the top
  gg.clearRect(0, 0, glow.width, glow.height);
  gg.drawImage(layer, 0, 0, glow.width, glow.height);
  hg.clearRect(0, 0, haze.width, haze.height);
  hg.drawImage(glow, 0, 0, haze.width, haze.height);

  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.drawImage(backdrop, 0, 0);
  ctx.drawImage(layer, 0, 0);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.46 + 0.07 * Math.sin(t * 1.6);
  ctx.drawImage(haze, 0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 0.45;
  const mx = portrait ? W / 2 - 58 : W - 176, my = portrait ? H - 190 : H - 30;
  stamp(ctx, "@", "#d9c6ff", mx, my, 20);
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.font = `18px ${FONT}`; ctx.fillStyle = "#d9c6ff";
  ctx.fillText("nikkilogsoff", mx + 8, my);
  ctx.globalAlpha = 1;
}

// ---------- loop ----------
let time = 0, last = performance.now(), speed = 1, paused = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!paused) {
    time += dt * speed;
    updateSway(dt, time);
    updatePetals(dt, time);
  }
  draw(time);
  requestAnimationFrame(frame);
}
function replay() {
  time = 0; petals = []; typeFrom = TYPE_AT;
  for (const o of things) o.ox = o.oy = o.vx = o.vy = 0;
}

// ---------- controls ----------
const $ = (id) => document.getElementById(id);
const input = $("name");
input.value = name === "for you" ? "" : name;

function shareLink() {
  const local = !/^https?:$/.test(location.protocol) || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const url = new URL(local ? PUBLIC_URL : location.origin + location.pathname);
  if (name !== "for you") url.searchParams.set("to", name);
  return url.href;
}
let toastTimer;
function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
async function send() {
  const link = shareLink();
  try {
    await navigator.clipboard.writeText(link);
    toast("link copied 💌 now send it");
  } catch {
    window.prompt("Copy this link:", link);
  }
}
input.addEventListener("input", () => {
  name = cleanName(input.value) || "for you";
  if (time > TYPE_AT) typeFrom = time;   // retype the new name on the ribbon
});
input.addEventListener("keydown", (e) => { if (e.key === "Enter") send(); });

function toggleFull() {
  if (document.fullscreenElement) return document.exitFullscreen();
  portrait = false;
  document.body.classList.add("clean");
  layout();
  document.documentElement.requestFullscreen?.().catch(() => {});
}
document.addEventListener("fullscreenchange", () => {
  document.body.classList.toggle("clean", !!document.fullscreenElement);
  fit();
});
window.addEventListener("resize", fit);
$("send").onclick = send;
$("replay").onclick = replay;
$("full").onclick = toggleFull;
$("format").onclick = () => { portrait = !portrait; layout(); };
document.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => b.blur()));

window.addEventListener("keydown", (e) => {
  if (e.target === input || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === "r") replay();
  else if (k === "f") toggleFull();
  else if (k === "v") { portrait = !portrait; layout(); }
  else if (k === "s") speed = speed === 1 ? 2 : 1;
  else if (k === "h") { document.body.classList.toggle("clean"); fit(); }
});

function toWorld(e) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (((e.clientX - box.left) / box.width) * W - view.x) / view.s,
    y: (((e.clientY - box.top) / box.height) * H - view.y) / view.s,
  };
}
canvas.addEventListener("pointermove", (e) => Object.assign(mouse, toWorld(e)));
canvas.addEventListener("pointerleave", () => Object.assign(mouse, { x: 1e5, y: 1e5 }));
canvas.addEventListener("pointerup", (e) => { if (e.pointerType === "touch") Object.assign(mouse, { x: 1e5, y: 1e5 }); });
canvas.addEventListener("pointerdown", (e) => {
  const p = toWorld(e);
  Object.assign(mouse, p);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU + Math.random() * 0.4, v = 60 + Math.random() * 180;
    drop(p.x, p.y, Math.cos(a) * v, Math.sin(a) * v - 60);
  }
});

build();
layout();
requestAnimationFrame(frame);

// handy for screenshots: bouquet.seek(3) freezes at 3 seconds, bouquet.play() resumes
window.bouquet = {
  seek(t) { paused = true; time = t; petals = []; draw(t); },
  play() { paused = false; },
  link: shareLink,
};
})();
