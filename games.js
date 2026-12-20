// Shared helpers for the games: small celebrations, a gentle buzz,
// protection from accidental zoom, and offline support.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['#f9a825', '#e53935', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00', '#00acc1'];

  // One full-screen canvas for all the effects. It never takes a tap.
  let cv, g, bits = [], running = false;
  function canvas() {
    if (cv) return;
    cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:10001';
    document.body.appendChild(cv);
    g = cv.getContext('2d');
  }

  function run() {
    if (running) return;
    running = true;
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dpr = window.devicePixelRatio || 1;
      const w = innerWidth, h = innerHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      bits = bits.filter((b) => (b.t += dt) < b.life && b.y < h + 40);
      for (const b of bits) {
        b.vy += b.grav * dt;
        b.vx *= 1 - b.drag * dt;
        b.vy *= 1 - b.drag * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.spin * dt;
        const fade = Math.min(1, (b.life - b.t) / 0.4);
        g.save();
        g.globalAlpha = fade;
        g.translate(b.x, b.y);
        g.rotate(b.rot);
        g.fillStyle = b.color;
        if (b.kind === 'star') star(b.size * (0.6 + 0.4 * fade));
        else g.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2 * (0.4 + 0.6 * Math.abs(Math.cos(b.rot * 2))));
        g.restore();
      }
      if (bits.length) requestAnimationFrame(frame);
      else { running = false; g.clearRect(0, 0, w, h); }
    };
    requestAnimationFrame(frame);
  }

  function star(r) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const k = i % 2 ? r * 0.45 : r;
      g.lineTo(Math.cos(a) * k, Math.sin(a) * k);
    }
    g.closePath();
    g.fill();
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  window.Juice = {
    calm,

    // A small burst of stars at a point on the screen (or at the middle of an element).
    burst(x, y, opts = {}) {
      if (calm) return;
      if (x instanceof Element) {
        const r = x.getBoundingClientRect();
        opts = y || {};
        y = r.top + r.height / 2;
        x = r.left + r.width / 2;
      }
      canvas();
      const n = opts.count || 12;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rand(-0.3, 0.3);
        const v = rand(140, 320);
        bits.push({
          kind: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
          grav: 500, drag: 3, rot: rand(0, 6), spin: rand(-6, 6),
          size: rand(7, 12), color: opts.color || pick(COLORS), t: 0, life: rand(0.6, 0.9),
        });
      }
      run();
    },

    // Confetti that falls from the top of the screen.
    confetti() {
      if (calm) return;
      canvas();
      const w = innerWidth;
      for (let i = 0; i < 140; i++) {
        bits.push({
          kind: 'paper', x: rand(0, w), y: rand(-200, -10), vx: rand(-60, 60), vy: rand(80, 260),
          grav: 160, drag: 0.6, rot: rand(0, 6), spin: rand(-8, 8),
          size: rand(10, 16), color: pick(COLORS), t: 0, life: rand(3, 4.5),
        });
      }
      run();
    },

    // A short buzz on phones that can do it.
    buzz(ms = 12) {
      try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not allowed */ }
    },

    // Play a CSS animation class again from the start.
    replay(el, cls) {
      if (!el) return;
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    },
  };

  // iPhone and iPad ignore the no-zoom setting: stop two-finger zoom here.
  for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { });
})();
