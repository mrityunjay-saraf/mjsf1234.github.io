/* Dot-grid background — adapted from shivam15s.github.io (Shivam Sahni). */
(() => {
  const root = document.documentElement;
  const cv = document.getElementById("dots");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const G = 18, R = 170;
const FONT = {
  h: ['1....', '1....', '1.11.', '11..1', '1...1', '1...1', '1...1'],
  i: ['.1.', '...', '11.', '.1.', '.1.', '.1.', '111'],
  ' ': ['..', '..', '..', '..', '..', '..', '..'],
  ':': ['.', '.', '1', '.', '.', '1', '.'],
  ')': ['1..', '.1.', '..1', '..1', '..1', '.1.', '1..'],
};
const glyphs = [...'hi :)'].map(c => FONT[c]);
const msgW = glyphs.reduce((w, g) => w + g[0].length + 1, -1), msgH = 7;

let W, H, dpr, cols, rows, N, fg, accent;
let secret = new Set(), msgBox = null;
let ox, oy, vx, vy, kind;              // per-dot offset/velocity, and pitch marking type
let disturbed = false, glow = 0;       // scatter state
let soccer = false, pitch = 0;         // soccer mode + its fade-in
const m = { x: -999, y: -999, tx: -999, ty: -999, vx: 0, vy: 0, lx: 0, ly: 0, lt: 0 };
const ball = { x: 0, y: 0, vx: 0, vy: 0, a: 0, show: 1 };
const foot = { x: -999, y: -999 };
let goals = 0, resetAt = 0, mouth = [0, 0];

function colors() {
  const cs = getComputedStyle(root);
  fg = cs.getPropertyValue('--fg').trim(); accent = cs.getPropertyValue('--accent').trim();
}

function layout() {
  dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cols = Math.ceil(W / G) + 1; rows = Math.ceil(H / G) + 1; N = cols * rows;
  ox = new Float32Array(N); oy = new Float32Array(N); vx = new Float32Array(N); vy = new Float32Array(N);
  kind = new Uint8Array(N);

  // hidden message: right margin if there's room, otherwise low on the screen
  const colRight = (W + 640) / 2, gutter = W - colRight;
  let gx, gy;
  if (gutter > (msgW + 2) * G) { gx = Math.round((colRight + (gutter - msgW * G) / 2) / G); gy = Math.round(H * .42 / G); }
  else { gx = Math.round((W - msgW * G) / 2 / G); gy = Math.round(H * .8 / G); }
  secret = new Set();
  let off = 0;
  glyphs.forEach(g => {
    g.forEach((row, ry) => [...row].forEach((c, rx) => { if (c === '1') secret.add((gx + off + rx) + ',' + (gy + ry)); }));
    off += g[0].length + 1;
  });
  msgBox = { x0: gx * G - G, y0: gy * G - G, x1: (gx + msgW) * G + G, y1: (gy + msgH) * G + G };

  // soccer pitch markings
  const cx = W / 2, cy = H / 2, cr = Math.min(W, H) * .16, h = G * .5;
  const bw = Math.max(90, Math.min(200, W * .12)), bh = Math.max(200, Math.min(420, H * .5));
  const gh = Math.max(110, Math.min(220, H * .26));
  mouth = [cy - gh / 2, cy + gh / 2];
  const L = G, Rr = (cols - 2) * G, T = G, B = (rows - 2) * G;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const px = i * G, py = j * G, n = j * cols + i;
    const inY = py >= T && py <= B, inX = px >= L && px <= Rr;
    let k = 0;
    if ((Math.abs(px - L) < h || Math.abs(px - Rr) < h) && inY) k = 1;
    if ((Math.abs(py - T) < h || Math.abs(py - B) < h) && inX) k = 1;
    if (Math.abs(px - cx) < h && inY) k = 1;
    if (Math.abs(Math.hypot(px - cx, py - cy) - cr) < h) k = 1;
    const boxY = py >= cy - bh / 2 - h && py <= cy + bh / 2 + h;
    if (boxY && (Math.abs(px - (L + bw)) < h || Math.abs(px - (Rr - bw)) < h)) k = 1;
    if ((Math.abs(py - (cy - bh / 2)) < h || Math.abs(py - (cy + bh / 2)) < h) && (px <= L + bw + h || px >= Rr - bw - h) && inX) k = 1;
    if (px >= Rr - h && py >= mouth[0] && py <= mouth[1]) k = 2;   // the net
    kind[n] = k;
  }
  if (!soccer) spawnBall();
  draw();
}

function spawnBall() { ball.x = W * .35; ball.y = H / 2; ball.vx = ball.vy = 0; ball.show = 0; }

function burst(x, y, power, reach) {
  if (reduce) return;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const n = j * cols + i, dx = i * G - x, dy = j * G - y, d = Math.hypot(dx, dy) || 1;
    if (d > reach) continue;
    const f = power * (1 - d / reach) * (.7 + Math.random() * .6);
    vx[n] += dx / d * f; vy[n] += dy / d * f;
  }
  disturbed = true; glow = 1; kick();
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  const full = disturbed || glow > .01 || pitch > .01;
  const hasCursor = m.x > -500 && !soccer;
  if (!full && !hasCursor) return;
  let i0 = 0, i1 = cols - 1, j0 = 0, j1 = rows - 1;
  if (!full) {
    i0 = Math.max(0, Math.floor((m.x - R) / G)); i1 = Math.min(cols - 1, Math.ceil((m.x + R) / G));
    j0 = Math.max(0, Math.floor((m.y - R) / G)); j1 = Math.min(rows - 1, Math.ceil((m.y + R) / G));
  }
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const n = j * cols + i, bx = i * G, by = j * G;
    let a = 0, hot = false, r = 1.3;
    if (hasCursor) {
      const d = Math.hypot(bx - m.x, by - m.y);
      if (d < R) {
        const k = 1 - d / R;
        if (secret.has(i + ',' + j)) { a = Math.min(1, k * 1.6); hot = true; r = 2.4; } else a = k * k * .28;
      }
    }
    if (glow > .01) a = Math.max(a, glow * .3);
    if (pitch > .01) {
      const t = kind[n];
      const pa = pitch * (t === 2 ? .85 : t === 1 ? .5 : .14);
      if (pa > a) { a = pa; hot = t === 2; r = t ? 1.8 : 1.3; }
    }
    if (a < .01) continue;
    ctx.globalAlpha = a; ctx.fillStyle = hot ? accent : fg;
    ctx.beginPath(); ctx.arc(bx + ox[n], by + oy[n], r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (pitch > .01 && ball.show > .01) {
    ctx.save(); ctx.globalAlpha = pitch * ball.show;
    ctx.translate(ball.x, ball.y); ctx.rotate(ball.a);
    ctx.font = '26px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('⚽', 0, 1);
    ctx.restore();
  }
}

let raf = 0, last = 0;
function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }
function step(now) {
  raf = 0;
  const dt = Math.min(3, (now - last) / 16.67); last = now;
  let busy = false;

  // flashlight easing
  const e = reduce ? 1 : 1 - Math.pow(.8, dt);
  m.x += (m.tx - m.x) * e; m.y += (m.ty - m.y) * e;
  if (Math.abs(m.tx - m.x) > .3 || Math.abs(m.ty - m.y) > .3) busy = true; else { m.x = m.tx; m.y = m.ty; }

  // the cursor pushes nearby dots around as it moves (a little wake behind it)
  if (now - m.lt > 40) { m.vx *= Math.pow(.7, dt); m.vy *= Math.pow(.7, dt); }
  const sp = Math.hypot(m.vx, m.vy);
  if (!reduce && m.tx > -500 && sp > .8) {
    const RD = 130, s = Math.min(sp, 45);
    const i0 = Math.max(0, Math.floor((m.tx - RD) / G)), i1 = Math.min(cols - 1, Math.ceil((m.tx + RD) / G));
    const j0 = Math.max(0, Math.floor((m.ty - RD) / G)), j1 = Math.min(rows - 1, Math.ceil((m.ty + RD) / G));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const n = j * cols + i, dx = i * G + ox[n] - m.tx, dy = j * G + oy[n] - m.ty, d = Math.hypot(dx, dy) || 1;
      if (d > RD) continue;
      const f = (1 - d / RD) * (1 - d / RD) * dt;
      vx[n] += (dx / d * s * .32 + m.vx * .18) * f;
      vy[n] += (dy / d * s * .32 + m.vy * .18) * f;
    }
    disturbed = true; busy = true;
  }

  // dots spring back after being pushed
  if (disturbed) {
    let mx = 0;
    const k = .07 * dt, damp = Math.pow(.86, dt);
    for (let n = 0; n < N; n++) {
      vx[n] = (vx[n] - ox[n] * k) * damp; vy[n] = (vy[n] - oy[n] * k) * damp;
      ox[n] += vx[n] * dt; oy[n] += vy[n] * dt;
      mx = Math.max(mx, Math.abs(ox[n]) + Math.abs(vx[n]));
    }
    if (mx < .05) { disturbed = false; ox.fill(0); oy.fill(0); vx.fill(0); vy.fill(0); } else busy = true;
  }
  if (glow > .01) { glow *= Math.pow(.965, dt); busy = true; } else glow = 0;

  // soccer
  const target = soccer ? 1 : 0;
  if (Math.abs(pitch - target) > .01) { pitch += (target - pitch) * (1 - Math.pow(.9, dt)); busy = true; } else pitch = target;
  if (soccer) {
    busy = true;
    if (resetAt && now > resetAt) { resetAt = 0; spawnBall(); }
    if (ball.show < 1 && !resetAt) ball.show = Math.min(1, ball.show + .05 * dt);
    if (!resetAt) physics(dt);
  }

  draw();
  if (busy) raf = requestAnimationFrame(step);
}

function physics(dt) {
  const BR = 12, FOOT = 16;
  // kick: the cursor is the foot. Test the whole path it swept since the last frame,
  // so a fast swipe can't skip over the ball.
  if (m.tx > -500) {
    const x0 = foot.x > -500 ? foot.x : m.tx, y0 = foot.x > -500 ? foot.y : m.ty, x1 = m.tx, y1 = m.ty;
    const sx = x1 - x0, sy = y1 - y0, L2 = sx * sx + sy * sy;
    const t = L2 ? Math.max(0, Math.min(1, ((ball.x - x0) * sx + (ball.y - y0) * sy) / L2)) : 1;
    const cx = x0 + sx * t, cy = y0 + sy * t, dx = ball.x - cx, dy = ball.y - cy, d = Math.hypot(dx, dy);
    if (d < BR + FOOT) {
      const fs = Math.hypot(m.vx, m.vy);
      let nx = d ? dx / d : (fs ? m.vx / fs : 1), ny = d ? dy / d : (fs ? m.vy / fs : 0);
      if (fs > 2) {
        let kx = m.vx / fs * .75 + nx * .25, ky = m.vy / fs * .75 + ny * .25;
        const kl = Math.hypot(kx, ky) || 1; kx /= kl; ky /= kl;
        const v = fs * 1.25;
        ball.vx = kx * v; ball.vy = ky * v;
        ball.x = x1 + kx * (BR + FOOT); ball.y = y1 + ky * (BR + FOOT);
      } else {
        ball.vx += nx * 2; ball.vy += ny * 2;
        ball.x = cx + nx * (BR + FOOT); ball.y = cy + ny * (BR + FOOT);
      }
    }
  }
  foot.x = m.tx; foot.y = m.ty;
  const sp = Math.hypot(ball.vx, ball.vy), cap = 32;
  if (sp > cap) { ball.vx *= cap / sp; ball.vy *= cap / sp; }
  ball.x += ball.vx * dt; ball.y += ball.vy * dt;
  const fr = Math.pow(.985, dt); ball.vx *= fr; ball.vy *= fr;
  ball.a += ball.vx / BR * dt;

  const left = G + BR, right = (cols - 2) * G, top = G + BR, bottom = (rows - 2) * G - BR;
  const inMouth = ball.y > mouth[0] && ball.y < mouth[1];
  if (ball.x < left) { ball.x = left; ball.vx = Math.abs(ball.vx) * .8; }
  if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy) * .8; }
  if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy) * .8; }
  if (inMouth && ball.x > right + G * .5) return goal();
  if (!inMouth && ball.x > right - BR) { ball.x = right - BR; ball.vx = -Math.abs(ball.vx) * .8; }
}

const goalEl = document.getElementById('goal'), hud = document.getElementById('hud'), scoreEl = document.getElementById('score');
function goal() {
  goals++; scoreEl.textContent = goals;
  burst(W, H / 2, 26, Math.max(W, H) * .9);
  goalEl.classList.remove('show'); void goalEl.offsetWidth; goalEl.classList.add('show');
  ball.vx = ball.vy = 0; ball.show = 0; resetAt = performance.now() + 1400;
}

function setSoccer(on) {
  soccer = on;
  document.body.classList.toggle('soccer', on);
  hud.hidden = !on;
  if (on) { spawnBall(); ball.show = 0; }
  kick();
}
document.getElementById('hud-exit').addEventListener('click', () => setSoccer(false));

// pointer: flashlight, foot speed, and shake detection
let rev = [], lastDir = 0, lastTurnX = 0;
addEventListener('pointermove', e => {
  const now = performance.now(), x = e.clientX, y = e.clientY;
  if (m.x < -500) { m.x = x; m.y = y; m.lx = x; m.ly = y; m.lt = now; }
  const dtm = Math.max(8, now - m.lt);
  m.vx = m.vx * .5 + (x - m.lx) / dtm * 16.67 * .5; m.vy = m.vy * .5 + (y - m.ly) / dtm * 16.67 * .5;
  m.lx = x; m.ly = y; m.lt = now; m.tx = x; m.ty = y;

  // shake = several fast left/right reversals in a short window
  if (!soccer) {
    const dir = Math.sign(x - lastTurnX);
    if (Math.abs(x - lastTurnX) > 30) {
      if (lastDir && dir !== lastDir) rev.push(now);
      lastDir = dir; lastTurnX = x;
    }
    rev = rev.filter(t => now - t < 700);
    if (rev.length >= 4 && Math.hypot(m.vx, m.vy) > 12) { rev = []; burst(x, y, 34, 620); }
  }
  kick();
}, { passive: true });
document.addEventListener('pointerleave', () => { m.tx = m.ty = m.x = m.y = -999; kick(); });

// tapping the hidden message also starts the game (handy on phones)
document.addEventListener('click', e => {
  if (soccer || e.target.closest('a, button')) return;
  const b = msgBox;
  if (b && e.clientX > b.x0 && e.clientX < b.x1 && e.clientY > b.y0 && e.clientY < b.y1) setSoccer(true);
});

// konami code
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let kp = 0;
addEventListener('keydown', e => {
  if (e.key === 'Escape' && soccer) { setSoccer(false); return; }
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  kp = k === KONAMI[kp] ? kp + 1 : (k === KONAMI[0] ? 1 : 0);
  if (kp === KONAMI.length) { kp = 0; setSoccer(!soccer); }
});

addEventListener('resize', layout);
new MutationObserver(() => { colors(); draw(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  colors();
  layout();
})();
