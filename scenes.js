export const COUNT = 150;

const random = (seed) => {
  const x = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const dot = (x, y, d) => ({ x, y, w: d, h: d });

// Each scene places the same 150 marks in a 100 x 100 space centred on 0,0. `one` is the mark that matters.
export const scenes = {
  asiones: {
    one: 56,
    place: (i) => dot(((i % 15) - 7) * 6.6, (Math.floor(i / 15) - 4.5) * 6.6, 2.3),
  },
  mdgate: {
    one: 50,
    place: (i) => {
      const slant = 0.2;
      if (i < 76) {
        const y = -42 + (i % 38) * (84 / 37);
        return dot((i < 38 ? -15 : 15) - y * slant, y, 2.3);
      }
      const n = i - 76;
      const y = n < 37 ? -15 : 15;
      return dot(-40 + (n % 37) * (80 / 36) - y * slant, y, 2.3);
    },
  },
  vismore: {
    one: 67,
    layout: () => {
      const marks = [];
      let x = -47.6;
      let row = 0;
      for (let i = 0; i < COUNT; i++) {
        const w = i === 67 ? 12 : 2.2 + random(i) * 6.4;
        if (x + w > 47.6) {
          x = -47.6;
          row++;
        }
        marks.push({ x: x + w / 2, row, w, h: 2.3 });
        x += w + 1.7;
      }
      return marks.map((m) => ({ ...m, y: (m.row - row / 2) * 7 }));
    },
  },
  leadmore: {
    one: 97,
    place: (i) => {
      const r = 3.45 * Math.sqrt(i + 0.5);
      const a = i * 2.399963;
      return dot(Math.cos(a) * r, Math.sin(a) * r, i === 97 ? 5.4 : 1.3 + random(i + 3) * 3.4);
    },
  },
  easyjob: {
    one: 104,
    place: (i) => ({ x: (i - 74.5) * 0.636, y: i === 104 ? -13 : 0, w: i === 104 ? 0.6 : 0.24, h: 56 }),
  },
  autofill: {
    one: 149,
    place: (i) => {
      const top = (row) => -34 + row * 17;
      if (i < 120) {
        const row = Math.floor(i / 24);
        return { x: -45.5 + (i % 24) * 3.956, y: top(row) + 5, w: 4.2, h: 0.5 };
      }
      if (i < 149) {
        const n = i - 120;
        const row = n < 11 ? 0 : 1;
        const col = row ? n - 11 : n;
        return { x: -46.35 + col * 3.6, y: top(row), w: 2.5, h: 2.5 };
      }
      return { x: -47.1, y: top(2) - 0.6, w: 1, h: 7.6 };
    },
  },
  orsino: {
    one: 149,
    layout: () =>
      [2, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 15, 18, 21, 26].flatMap((height, column) =>
        Array.from({ length: height }, (_, n) => dot((column - 7) * 6.6, 42.5 - n * 3.4, 2.3)),
      ),
  },
};

for (const scene of Object.values(scenes)) {
  scene.marks = scene.layout ? scene.layout() : Array.from({ length: COUNT }, (_, i) => scene.place(i));
  // Mark 0 is always the red one, so it stays the same mark from scene to scene.
  [scene.marks[0], scene.marks[scene.one]] = [scene.marks[scene.one], scene.marks[0]];
}

const distance = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

// Grey marks are interchangeable, so each takes a nearby place and the paths do not cross.
export function route(from, to) {
  const order = [0];
  const free = new Set(to.keys());
  free.delete(0);
  for (let i = 1; i < from.length; i++) {
    let best = -1;
    let least = Infinity;
    for (const j of free) {
      const d = distance(from[i], to[j]);
      if (d < least) [least, best] = [d, j];
    }
    order.push(best);
    free.delete(best);
  }
  for (let pass = 0, better = true; better && pass < 20; pass++) {
    better = false;
    for (let a = 1; a < order.length; a++) {
      for (let b = a + 1; b < order.length; b++) {
        const now = distance(from[a], to[order[a]]) + distance(from[b], to[order[b]]);
        const swapped = distance(from[a], to[order[b]]) + distance(from[b], to[order[a]]);
        if (swapped < now - 1e-6) {
          [order[a], order[b]] = [order[b], order[a]];
          better = true;
        }
      }
    }
  }
  return order.map((j) => to[j]);
}
