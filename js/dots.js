/* Cursor flashlight + scatter — adapted from shivam15s.github.io */
(() => {
  const root = document.documentElement;
  const cv = document.getElementById("dots");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  const G = 18;
  const R = 150;
  const DOT_R = 1.05;
  const FONT = {
    h: ["1....", "1....", "1.11.", "11..1", "1...1", "1...1", "1...1"],
    i: [".1.", "...", "11.", ".1.", ".1.", ".1.", "111"],
    " ": ["..", "..", "..", "..", "..", "..", ".."],
    ":": [".", ".", "1", ".", ".", "1", "."],
    ")": ["1..", ".1.", "..1", "..1", "..1", ".1.", "1.."],
  };
  const glyphList = [... "hi :)"].map((c) => FONT[c]);
  const msgW = glyphList.reduce((w, g) => w + g[0].length + 1, -1);

  let W, H, dpr, cols, rows, N, fg, accent;
  let secret = new Set();
  let ox, oy, vx, vy;
  let disturbed = false;
  let glow = 0;
  const m = { x: -999, y: -999, tx: -999, ty: -999, vx: 0, vy: 0, lx: 0, ly: 0, lt: 0 };

  function colors() {
    const cs = getComputedStyle(root);
    fg = cs.getPropertyValue("--fg").trim() || "#1b1a18";
    accent = cs.getPropertyValue("--accent").trim() || "#c4532b";
  }

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth;
    H = innerHeight;
    cv.width = Math.floor(W * dpr);
    cv.height = Math.floor(H * dpr);
    cv.style.width = W + "px";
    cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cols = Math.ceil(W / G) + 1;
    rows = Math.ceil(H / G) + 1;
    N = cols * rows;
    ox = new Float32Array(N);
    oy = new Float32Array(N);
    vx = new Float32Array(N);
    vy = new Float32Array(N);

    const colRight = (W + 640) / 2;
    const gutter = W - colRight;
    let gx;
    let gy;
    if (gutter > (msgW + 2) * G) {
      gx = Math.round((colRight + (gutter - msgW * G) / 2) / G);
      gy = Math.round((H * 0.42) / G);
    } else {
      gx = Math.round((W - msgW * G) / 2 / G);
      gy = Math.round((H * 0.8) / G);
    }
    secret = new Set();
    let off = 0;
    glyphList.forEach((g) => {
      g.forEach((row, ry) =>
        [...row].forEach((c, rx) => {
          if (c === "1") secret.add(gx + off + rx + "," + (gy + ry));
        })
      );
      off += g[0].length + 1;
    });
    draw();
  }

  function burst(x, y, power, reach) {
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const n = j * cols + i;
        const dx = i * G - x;
        const dy = j * G - y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > reach) continue;
        const f = power * (1 - d / reach) * (0.7 + Math.random() * 0.6);
        vx[n] += (dx / d) * f;
        vy[n] += (dy / d) * f;
      }
    disturbed = true;
    glow = 1;
    kick();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const full = disturbed || glow > 0.01;
    const hasCursor = m.x > -500;
    if (!full && !hasCursor) return;

    let i0 = 0;
    let i1 = cols - 1;
    let j0 = 0;
    let j1 = rows - 1;
    if (!full) {
      i0 = Math.max(0, Math.floor((m.x - R) / G));
      i1 = Math.min(cols - 1, Math.ceil((m.x + R) / G));
      j0 = Math.max(0, Math.floor((m.y - R) / G));
      j1 = Math.min(rows - 1, Math.ceil((m.y + R) / G));
    }

    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const n = j * cols + i;
        const bx = i * G;
        const by = j * G;
        let a = 0;
        let hot = false;
        let r = DOT_R;
        if (hasCursor) {
          const d = Math.hypot(bx - m.x, by - m.y);
          if (d < R) {
            const k = 1 - d / R;
            if (secret.has(i + "," + j)) {
              a = Math.min(1, k * 1.6);
              hot = true;
              r = 2;
            } else a = k * k * 0.22;
          }
        }
        if (glow > 0.01) a = Math.max(a, glow * 0.25);
        if (a < 0.01) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = hot ? accent : fg;
        ctx.beginPath();
        ctx.arc(bx + ox[n], by + oy[n], r, 0, 7);
        ctx.fill();
      }
    ctx.globalAlpha = 1;
  }

  let raf = 0;
  let last = 0;
  function kick() {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(step);
    }
  }

  function step(now) {
    raf = 0;
    const dt = Math.min(3, (now - last) / 16.67);
    last = now;
    let busy = false;

    const e = 1 - Math.pow(0.8, dt);
    m.x += (m.tx - m.x) * e;
    m.y += (m.ty - m.y) * e;
    if (Math.abs(m.tx - m.x) > 0.3 || Math.abs(m.ty - m.y) > 0.3) busy = true;
    else {
      m.x = m.tx;
      m.y = m.ty;
    }

    if (now - m.lt > 40) {
      m.vx *= Math.pow(0.7, dt);
      m.vy *= Math.pow(0.7, dt);
    }
    const sp = Math.hypot(m.vx, m.vy);
    if (m.tx > -500 && sp > 0.8) {
      const RD = 120;
      const s = Math.min(sp, 45);
      const i0 = Math.max(0, Math.floor((m.tx - RD) / G));
      const i1 = Math.min(cols - 1, Math.ceil((m.tx + RD) / G));
      const j0 = Math.max(0, Math.floor((m.ty - RD) / G));
      const j1 = Math.min(rows - 1, Math.ceil((m.ty + RD) / G));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const n = j * cols + i;
          const dx = i * G + ox[n] - m.tx;
          const dy = j * G + oy[n] - m.ty;
          const d = Math.hypot(dx, dy) || 1;
          if (d > RD) continue;
          const f = (1 - d / RD) * (1 - d / RD) * dt;
          vx[n] += (dx / d) * s * 0.28 * f + m.vx * 0.15 * f;
          vy[n] += (dy / d) * s * 0.28 * f + m.vy * 0.15 * f;
        }
      disturbed = true;
      busy = true;
    }

    if (disturbed) {
      let mx = 0;
      const k = 0.07 * dt;
      const damp = Math.pow(0.86, dt);
      for (let n = 0; n < N; n++) {
        vx[n] = (vx[n] - ox[n] * k) * damp;
        vy[n] = (vy[n] - oy[n] * k) * damp;
        ox[n] += vx[n] * dt;
        oy[n] += vy[n] * dt;
        mx = Math.max(mx, Math.abs(ox[n]) + Math.abs(vx[n]));
      }
      if (mx < 0.05) {
        disturbed = false;
        ox.fill(0);
        oy.fill(0);
        vx.fill(0);
        vy.fill(0);
      } else busy = true;
    }
    if (glow > 0.01) {
      glow *= Math.pow(0.965, dt);
      busy = true;
    } else glow = 0;

    draw();
    if (busy) raf = requestAnimationFrame(step);
  }

  let rev = [];
  let lastDir = 0;
  let lastTurnX = 0;
  addEventListener(
    "pointermove",
    (e) => {
      const now = performance.now();
      const x = e.clientX;
      const y = e.clientY;
      if (m.x < -500) {
        m.x = x;
        m.y = y;
        m.lx = x;
        m.ly = y;
        m.lt = now;
      }
      const dtm = Math.max(8, now - m.lt);
      m.vx = m.vx * 0.5 + ((x - m.lx) / dtm) * 16.67 * 0.5;
      m.vy = m.vy * 0.5 + ((y - m.ly) / dtm) * 16.67 * 0.5;
      m.lx = x;
      m.ly = y;
      m.lt = now;
      m.tx = x;
      m.ty = y;

      const dir = Math.sign(x - lastTurnX);
      if (Math.abs(x - lastTurnX) > 30) {
        if (lastDir && dir !== lastDir) rev.push(now);
        lastDir = dir;
        lastTurnX = x;
      }
      rev = rev.filter((t) => now - t < 700);
      if (rev.length >= 4 && Math.hypot(m.vx, m.vy) > 12) {
        rev = [];
        burst(x, y, 34, 620);
      }
      kick();
    },
    { passive: true }
  );
  document.addEventListener("pointerleave", () => {
    m.tx = m.ty = m.x = m.y = -999;
    kick();
  });

  addEventListener("resize", layout);
  colors();
  layout();
})();