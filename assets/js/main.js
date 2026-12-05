// huawan — site interactions
// 交互点阵 · 文字解码 · 本地时钟 · 主题切换 · 滚动显现 · 代码复制

const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- theme ---------------- */
function setTheme(t) {
  root.dataset.theme = t;
  try { localStorage.setItem("theme", t); } catch (e) {}
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = t === "light" ? "#f3f2ed" : "#0b0b0a";
  window.dispatchEvent(new Event("themechange"));
}
document.querySelectorAll("[data-theme-toggle]").forEach((btn) =>
  btn.addEventListener("click", () => setTheme(root.dataset.theme === "light" ? "dark" : "light"))
);

/* ---------------- header state ---------------- */
const header = document.querySelector(".site-header");
const onScroll = () => header && header.classList.toggle("is-scrolled", window.scrollY > 12);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

document.querySelectorAll("[data-to-top]").forEach((a) =>
  a.addEventListener("click", (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  })
);

/* ---------------- reveal on scroll ---------------- */
const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !reduceMotion) {
  const io = new IntersectionObserver(
    (entries) => {
      let i = 0;
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.style.transitionDelay = `${Math.min(i++ * 70, 420)}ms`;
        en.target.classList.add("in");
        io.unobserve(en.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
  );
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("in"));
}

/* ---------------- text scramble ---------------- */
const LATIN = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+=/<>";
const CJK = "零一二三四五六七八九十口日月山水火木金土田中天人之文字";
const pick = (s) => s[(Math.random() * s.length) | 0];

function scramble(el) {
  const node = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
  if (!node || el.dataset.busy) return;
  const target = el.dataset.scramble || node.textContent;
  const chars = [...target];
  const reveal = chars.map((_, i) => 6 + i * 3 + ((Math.random() * 8) | 0));
  const end = Math.max(...reveal);
  let frame = 0;
  el.dataset.busy = "1";
  const tick = () => {
    node.textContent = chars
      .map((c, i) => (frame >= reveal[i] || c === " " ? c : pick(c.charCodeAt(0) > 255 ? CJK : LATIN)))
      .join("");
    if (frame++ < end) requestAnimationFrame(tick);
    else { node.textContent = target; delete el.dataset.busy; }
  };
  tick();
}
if (!reduceMotion) {
  document.querySelectorAll("[data-scramble]").forEach((el) => {
    scramble(el);
    el.addEventListener("pointerenter", () => scramble(el));
  });
}

/* ---------------- local clock ---------------- */
document.querySelectorAll("[data-clock]").forEach((el) => {
  const tz = el.dataset.clock || undefined;
  let fmt;
  try {
    fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit",
      hour12: false, timeZoneName: "shortOffset",
    });
  } catch (e) {
    fmt = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  }
  const update = () => (el.textContent = fmt.format(new Date()));
  update();
  setInterval(update, 1000);
});

/* ---------------- copy code ---------------- */
document.querySelectorAll(".prose .highlight").forEach((block) => {
  const code = block.querySelector("code");
  if (!code || !navigator.clipboard) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "copy-btn";
  btn.textContent = "copy";
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.innerText.replace(/\n$/, ""));
      btn.textContent = "copied";
    } catch (e) {
      btn.textContent = "failed";
    }
    setTimeout(() => (btn.textContent = "copy"), 1600);
  });
  block.appendChild(btn);
});

/* ---------------- interactive dot field ---------------- */
function field(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1, gap = 26, points = [];
  let colDot = "236,235,230", colAcc = "255,90,54";
  const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
  const waves = [];
  let running = false, visible = true, raf = 0;
  const t0 = performance.now();

  const readColors = () => {
    const cs = getComputedStyle(root);
    colDot = cs.getPropertyValue("--dot").trim() || colDot;
    colAcc = cs.getPropertyValue("--dot-accent").trim() || colAcc;
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gap = w < 640 ? 22 : 26;
    points = [];
    const ox = (w % gap) / 2, oy = (h % gap) / 2;
    for (let y = oy; y <= h; y += gap)
      for (let x = ox; x <= w; x += gap) points.push(x, y);
    if (!running) draw(performance.now());
  };

  const draw = (now) => {
    const t = (now - t0) / 1000;
    ctx.clearRect(0, 0, w, h);

    mouse.x += (mouse.tx - mouse.x) * 0.12;
    mouse.y += (mouse.ty - mouse.y) * 0.12;

    for (let i = waves.length - 1; i >= 0; i--) if (t - waves[i].t > 1.8) waves.splice(i, 1);

    const R = Math.min(200, w * 0.25);
    const cx = w * 0.62, cy = h * 0.46;

    for (let i = 0; i < points.length; i += 2) {
      let x = points[i], y = points[i + 1];
      let alpha = 0.13, size = 1.3, hot = 0;

      // 环境波纹：从中心缓慢向外扩散
      if (!reduceMotion) {
        const dc = Math.hypot(x - cx, y - cy);
        const s = Math.sin(dc * 0.016 - t * 1.1) * 0.5 + 0.5;
        alpha += Math.pow(s, 6) * 0.16;
      }

      // 鼠标：推开并点亮附近的点
      const dx = x - mouse.x, dy = y - mouse.y;
      const d = Math.hypot(dx, dy);
      if (d < R) {
        const f = (1 - d / R) ** 2;
        const push = f * 14;
        x += (dx / (d || 1)) * push;
        y += (dy / (d || 1)) * push;
        hot = Math.max(hot, f);
      }

      // 点击冲击波
      for (const wv of waves) {
        const age = t - wv.t;
        const ring = age * 520;
        const dd = Math.hypot(points[i] - wv.x, points[i + 1] - wv.y);
        const k = Math.max(0, 1 - Math.abs(dd - ring) / 46) * (1 - age / 1.8);
        if (k > 0) {
          const ddx = points[i] - wv.x, ddy = points[i + 1] - wv.y;
          x += (ddx / (dd || 1)) * k * 10;
          y += (ddy / (dd || 1)) * k * 10;
          hot = Math.max(hot, k);
        }
      }

      if (hot > 0.02) {
        size += hot * 1.6;
        ctx.fillStyle = `rgba(${colAcc},${Math.min(1, 0.25 + hot * 0.85)})`;
      } else {
        ctx.fillStyle = `rgba(${colDot},${alpha})`;
      }
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
  };

  const loop = (now) => {
    draw(now);
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (running || reduceMotion || !visible || document.hidden) return;
    running = true;
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  const host = canvas.parentElement;
  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  host.addEventListener("pointermove", (e) => {
    const [x, y] = toLocal(e);
    if (!mouse.active) { mouse.x = x; mouse.y = y; mouse.active = true; }
    mouse.tx = x; mouse.ty = y;
  });
  host.addEventListener("pointerleave", () => {
    mouse.tx = mouse.ty = -9999;
    mouse.active = false;
  });
  host.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button")) return;
    const [x, y] = toLocal(e);
    waves.push({ x, y, t: (performance.now() - t0) / 1000 });
    if (waves.length > 4) waves.shift();
  });

  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    visible ? start() : stop();
  }).observe(canvas);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  window.addEventListener("themechange", () => { readColors(); if (!running) draw(performance.now()); });
  new ResizeObserver(resize).observe(canvas);

  readColors();
  resize();
  start();
}
document.querySelectorAll("[data-field]").forEach(field);
