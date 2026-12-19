// fireworks.js : a real firework show, from physics
const W = 1080, H = 1920, GROUND = 1500;
const G = 150;                        // gravity, px / s^2

// real fireworks get their colour from metal salts
const SALT = {
  strontium: [1.00, 0.13, 0.08],      // red
  barium:    [0.22, 1.00, 0.28],      // green
  copper:    [0.20, 0.38, 1.00],      // blue
  sodium:    [1.00, 0.66, 0.14],      // yellow
  calcium:   [1.00, 0.34, 0.05],      // orange
  charcoal:  [1.00, 0.46, 0.12],      // gold willow
  aqua:      [0.08, 0.85, 0.80],      // copper + barium
  titanium:  [1.00, 0.92, 0.80]       // white sparks
};

// n stars, k air drag, life in seconds, gap between embers
const TYPE = {
  peony:  { n: 460, k: 2.5, life: 2.0, gap: 0 },
  chrys:  { n: 320, k: 2.1, life: 2.4, gap: 0.03, glow: 0.30 },
  willow: { n: 260, k: 1.35, life: 4.0, gap: 0.04, glow: 0.75 },
  ring:   { n: 64,  k: 2.4, life: 1.8, gap: 0 },
  digit:  { n: 0,   k: 3.0, life: 4.6, gap: 0 }
};

// seeded random, so every show is the same
let seed = 2027;
const rand = () => {
  let z = seed = (seed + 0x6D2B79F5) | 0;
  z = Math.imul(z ^ z >>> 15, z | 1);
  z ^= z + Math.imul(z ^ z >>> 7, z | 61);
  return ((z ^ z >>> 14) >>> 0) / 4294967296;
};
const noise = (a, b) => {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

// gravity pulls, air slows: solved exactly, no frame steps
function at(s, v, k, t) {
  const e = (1 - Math.exp(-k * t)) / k, fall = G / k;
  return [s.x + v[0] * e, s.y + (v[1] - fall) * e + fall * t];
}

// light the fuse: stars leave the centre in every direction
function shell(time, x, y, R, type, salt, salt2, shape) {
  const T = TYPE[type], v = [], tilt = rand() * 3;
  for (let i = 0; i < T.n; i++) {
    const a = rand() * 6.283, z = rand() * 2 - 1;
    const r = Math.sqrt(1 - z * z), p = R * T.k * (0.9 + 0.1 * rand());
    if (type === "ring") {
      const c = i / T.n * 6.283;
      const u = Math.cos(c), w = Math.sin(c) * 0.45;
      v.push([(u * Math.cos(tilt) - w * Math.sin(tilt)) * R * T.k,
              (u * Math.sin(tilt) + w * Math.cos(tilt)) * R * T.k]);
    } else v.push([Math.cos(a) * r * p, Math.sin(a) * r * p]);
  }
  // a star stops at v / k, so aim it at the shape we want
  for (const [dx, dy] of shape || []) v.push([dx * T.k, dy * T.k]);
  const rise = 1.1 + (GROUND - y) / 2600;
  return { x, y, R, T, type, v, rise, boom: time, up: time - rise,
           from: x + (rand() - 0.5) * 160,
           c1: SALT[salt], c2: SALT[salt2 || salt] };
}

// the rocket going up, slower and slower
function rocket(s, t) {
  const p = 1 - (1 - t / s.rise) ** 2;
  return [s.from + (s.x - s.from) * p, GROUND + (s.y - GROUND) * p];
}

function draw(shells, t, dot) {
  shells.forEach((s, id) => {
    const up = t - s.up, b = t - s.boom, { k, life, gap, glow } = s.T;
    if (up < 0) return;
    for (let a = 0; a < 0.5; a += 0.02) {       // rocket tail
      if (up - a < 0 || up - a > s.rise) continue;
      const [x, y] = rocket(s, up - a);
      const j = Math.floor((up - a) / 0.02);
      dot(x + (noise(j, id) - 0.5) * 14 * a * 6, y + a * 50, x, y,
          SALT.charcoal, 1.6 * Math.exp(-a * 8) * noise(j, 3), 2.2);
    }
    if (b < 0) return;
    s.v.forEach((v, i) => {
      const burn = life * (0.78 + 0.22 * noise(i, id));
      if (b < burn) {                           // the burning star
        const [x, y] = at(s, v, k, b), q = b / burn;
        const [px, py] = at(s, v, k, Math.max(0, b - 0.15));
        const m = Math.min(1, Math.max(0, q * 3 - 1.1));
        const hot = Math.exp(-b * 9);           // white-hot at first
        const c = s.c1.map((n, j) => n + (s.c2[j] - n) * m + hot);
        const die = q < 0.7 ? 1
          : noise(i, Math.floor(t * 24)) * (1 - q) / 0.3;
        dot(px, py, x, y, c,
          (2.6 + 3.5 * hot) * die * (q > 0.55 && noise(i, Math.floor(t * 30)) > 0.6 ? 2.2 : 1), 2.2 - q * 0.9, s.type);
      }
      if (!gap) return;                         // embers left behind
      for (let j = Math.ceil(Math.max(0, b - glow * 3) / gap); ; j++) {
        const born = j * gap, a = b - born;
        if (a < 0 || born > burn) break;
        const [x, y] = at(s, v, k, born), f = noise(i * 31 + j, id);
        const ex = x + (f - 0.5) * 30 * a;
        const ey = y + a * a * 26 * noise(j * 17 + i, id);
        dot(ex, ey - 1, ex, ey + 1, s.c1,
            0.9 * Math.exp(-a / glow) * (1 - 0.7 * born / burn)
              * (0.2 + noise(i + j, Math.floor(t * 20))), 0.8 + f);
      }
    });
  });
}

return { SALT, shell, draw };
