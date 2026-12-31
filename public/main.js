import { COUNT, route, scenes } from "./scenes.js";

const TAU = Math.PI * 2;
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d", { colorSpace: "display-p3" });
const still = matchMedia("(prefers-reduced-motion: reduce)");
const links = [...document.querySelectorAll("h1 a, nav a")];
const KEYS = ["x", "y", "w", "h"];
const REST = { vx: 0, vy: 0, vw: 0, vh: 0 };

let current = "";
let goal = scenes.asiones.marks;
let marks = goal.map((m) => ({ ...m, ...REST }));
let delays = new Float64Array(COUNT);
let lit = still.matches ? 1 : 0;
let changedAt = 0;
let last = 0;
let frame = 0;

function draw() {
  const { width, height } = canvas;
  const style = getComputedStyle(document.documentElement);
  const probe = getComputedStyle(canvas);
  const scale = Math.min(width / 95.2, height / 90);
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(47.6 * scale, height / 2);
  ctx.scale(scale, scale);
  ctx.fillStyle = probe.color;
  ctx.beginPath();
  for (let i = 1; i < COUNT; i++) shape(marks[i]);
  ctx.fill();
  ctx.beginPath();
  shape(marks[0]);
  if (lit < 1) ctx.fill();
  ctx.globalAlpha = lit;
  ctx.fillStyle = style.getPropertyValue("--one").trim();
  ctx.fill();
  ctx.restore();
}

function shape({ x, y, w, h }) {
  w = Math.max(w, 0.1);
  h = Math.max(h, 0.1);
  if (Math.abs(w - h) < 0.01) {
    ctx.moveTo(x + w / 2, y);
    ctx.arc(x, y, w / 2, 0, TAU);
  } else {
    ctx.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) / 2);
  }
}

function step(now) {
  let left = Math.min((now - last) / 1000, 0.05);
  last = now;
  // A tap can land in the same frame, before any time has passed.
  let moving = left <= 0;
  while (left > 0) {
    const dt = Math.min(left, 1 / 120);
    left -= dt;
    for (let i = 0; i < COUNT; i++) {
      const m = marks[i];
      if (now - changedAt < delays[i]) {
        moving = true;
        continue;
      }
      for (const k of KEYS) {
        const v = "v" + k;
        const gap = goal[i][k] - m[k];
        m[v] += (gap * 150 - m[v] * 23) * dt;
        m[k] += m[v] * dt;
        if (Math.abs(gap) > 0.01 || Math.abs(m[v]) > 0.05) moving = true;
      }
    }
  }
  if (!moving) marks.forEach((m, i) => Object.assign(m, goal[i], REST));
  draw();
  frame = moving ? requestAnimationFrame(step) : 0;
}

function show(name) {
  if (!scenes[name] || name === current) return;
  current = name;
  for (const link of links) {
    if (link.hash === "#" + name) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
  for (const section of document.querySelectorAll(".notes section")) {
    section.classList.toggle("on", section.id === name);
  }
  if (still.matches) {
    goal = scenes[name].marks;
    marks = goal.map((m) => ({ ...m, ...REST }));
    draw();
    return;
  }
  goal = route(marks, scenes[name].marks);
  // The change spreads outwards from the red mark.
  delays = goal.map((m) => Math.hypot(m.x - goal[0].x, m.y - goal[0].y) * 1.6);
  changedAt = performance.now();
  if (!frame) {
    last = changedAt;
    frame = requestAnimationFrame(step);
  }
}

let dwell;
for (const link of links) {
  const name = link.hash.slice(1);
  link.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(dwell);
    dwell = setTimeout(show, 70, name);
  });
  link.addEventListener("pointerleave", () => clearTimeout(dwell));
  link.addEventListener("focus", () => link.matches(":focus-visible") && show(name));
  link.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    clearTimeout(dwell);
    history.replaceState(null, "", name === "asiones" ? location.pathname : link.hash);
    show(name);
  });
}
document.querySelector("main").addEventListener("keydown", (e) => {
  const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  const at = links.indexOf(document.activeElement);
  if (!move || at < 0) return;
  e.preventDefault();
  const next = links[(at + move + links.length) % links.length];
  next.focus();
  next.click();
});
canvas.addEventListener("click", () => {
  const at = links.findIndex((link) => link.hash === "#" + current);
  links[(at + 1) % links.length].click();
});
addEventListener("hashchange", () => show(location.hash.slice(1) || "asiones"));

new ResizeObserver(() => {
  const ratio = devicePixelRatio;
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  draw();
}).observe(canvas);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);

document.documentElement.classList.add("js");
const start = location.hash.slice(1);
show(scenes[start] ? start : "asiones");

if (!lit) {
  const begin = performance.now() + 450;
  const light = (now) => {
    lit = Math.min(Math.max((now - begin) / 500, 0), 1);
    if (!frame) draw();
    if (lit < 1) requestAnimationFrame(light);
  };
  requestAnimationFrame(light);
}
