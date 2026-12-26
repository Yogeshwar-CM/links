/* The page behind the chain: scroll scenes, the punching bags and the before and after slider. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // nine copies of the page every agent makes
  const wall = $(".wall");
  wall.innerHTML = Array.from({ length: 9 }, () => '<div class="mini"><i></i><b></b><b></b><u></u><s></s><s></s><s></s></div>').join("");
  const real = document.createElement("img"); real.src = "img/monsoon.jpg"; real.alt = ""; real.loading = "lazy"; real.className = "real"; wall.append(real);
  const order = [4, 0, 8, 2, 6, 1, 7, 3, 5], minis = $$(".mini");

  const scenes = {
    same(p) { minis.forEach((m, i) => m.classList.toggle("on", p >= 0 && order.indexOf(i) <= p * 14)); wall.classList.toggle("fixed", p > 0.74); },
    done(p) { $$(".list li").forEach((li, i) => li.classList.toggle("bad", p > 0.2 + i * 0.16)); },
    forget(p) {
      const n = Math.floor(1 + p * 9); $$(".msgs p").forEach((m, i) => { m.classList.toggle("on", i < n); m.style.opacity = i < n ? (i < 2 ? Math.max(0.13, 1 - p * 1.5) : 1) : ""; });
      $(".chat").classList.toggle("fixed", p > 0.86);
    },
    feel(p, seen) { punch.run(seen); },
  };
  const probs = $$(".prob");
  let queued = false;
  function scroll() {
    queued = false;
    const vh = innerHeight;
    for (const s of probs) {
      const r = s.getBoundingClientRect(), pinned = r.height > vh * 1.3;
      const p = pinned ? (vh * 0.3 - r.top) / (r.height - vh * 0.75) : (vh * 0.85 - r.top) / (vh * 0.8);
      scenes[s.dataset.p](calm.matches ? 1 : Math.max(0, Math.min(1, p)), r.top < vh * 0.8 && r.bottom > vh * 0.2);
    }
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(scroll); } };

  // ---------- two bags, one punch ----------
  const punch = (() => {
    const c = $("#punch"), g = c.getContext("2d"); let on = false, raf = 0, t0 = 0, W = 0, H = 0;
    const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3), clamp = (x) => Math.min(1, Math.max(0, x));
    const HIT = 0.36, HOLD = 0.11;
    function size() { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
    function bag(x, u, angle, squash, flash) {
      g.save(); g.translate(x, -10); g.rotate(angle);
      g.strokeStyle = "#8d8379"; g.lineWidth = Math.max(3, u * 0.03); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, u * 0.62); g.stroke();
      g.translate(0, u * 1.16); g.scale(1 - squash, 1 + squash * 0.35);
      g.fillStyle = flash ? "#fff" : "#ff5a1f"; g.beginPath(); g.roundRect(-u * 0.25, -u * 0.54, u * 0.5, u * 1.08, u * 0.14); g.fill();
      if (!flash) { g.fillStyle = "#17110d"; g.fillRect(-u * 0.25, -u * 0.34, u * 0.5, u * 0.08); g.fillRect(-u * 0.25, u * 0.26, u * 0.5, u * 0.08); }
      g.restore();
    }
    function glove(x, y, u, sx) {
      g.save(); g.translate(x, y); g.scale(sx, 2 - sx > 0.7 ? Math.min(1, 2 - sx) : 0.7);
      g.fillStyle = "#b98563"; g.fillRect(-u * 2.4, -u * 0.075, u * 2.2, u * 0.15); g.fillStyle = "#fff"; g.fillRect(-u * 0.32, -u * 0.12, u * 0.2, u * 0.24);
      g.fillStyle = "#19c765"; g.beginPath(); g.arc(0, 0, u * 0.2, 0, 7); g.fill(); g.beginPath(); g.arc(-u * 0.02, -u * 0.13, u * 0.09, 0, 7); g.fill(); g.restore();
    }
    function draw(t) {
      g.clearRect(0, 0, W, H);
      const half = W / 2, u = Math.min(half * 0.5, H * 0.42), y = u * 1.16 - 10;
      // left: moves at one speed, nothing reacts
      g.save(); g.beginPath(); g.rect(0, 0, half, H); g.clip();
      { const x = half * 0.6, rest = x - u * 0.92, touch = x - u * 0.42, k = t < 0.45 ? t / 0.45 : 1 - (t - 0.45) / 0.45;
        const a = t > 0.45 && t < 1.25 ? -Math.sin((t - 0.45) / 0.8 * Math.PI) * 0.09 : 0;
        bag(x, u, a, 0, false); glove(rest + (touch - rest) * clamp(k), y, u, 1); }
      g.restore();
      // right: wind up, strike, freeze, release
      g.save(); g.beginPath(); g.rect(half, 0, half, H); g.clip();
      { const x = half + half * 0.6, rest = x - u * 0.92, back = rest - u * 0.24, touch = x - u * 0.36, after = t - HIT - HOLD;
        let gx, sx = 1, a = 0, sq = 0;
        if (t < 0.3) gx = rest + (back - rest) * ease(t / 0.3);
        else if (t < HIT) { gx = back + (touch - back) * Math.pow((t - 0.3) / (HIT - 0.3), 2); sx = 1.35; }
        else if (after < 0) { gx = touch; sx = 0.82; sq = 0.2; }
        else { gx = touch + (rest - touch) * ease(after / 0.45); a = -Math.exp(-1.9 * after) * Math.sin(6.6 * after) * 0.6; sq = 0.2 * Math.exp(-9 * after) * Math.cos(28 * after); }
        const sh = t > HIT ? Math.exp(-7 * (t - HIT)) * u * 0.07 : 0; g.translate(Math.sin(t * 95) * sh, Math.cos(t * 77) * sh);
        if (t > 0.3 && t < HIT + 0.03) { g.fillStyle = "rgb(25 199 101 / .35)"; g.beginPath(); g.moveTo(back - u * 0.1, y); g.lineTo(gx, y - u * 0.2); g.lineTo(gx, y + u * 0.2); g.fill(); }
        bag(x, u, a, sq, t >= HIT && t < HIT + 0.05); glove(gx, y, u, sx);
        if (t > HIT && t < HIT + 0.6) { const q = t - HIT, e = ease(q / 0.5); for (let i = 0; i < 11; i++) { const an = -2.3 + i * 0.46 + (i % 3) * 0.1, d = u * (0.22 + e * (0.5 + (i % 4) * 0.16)), l = u * 0.16 * (1 - q / 0.6); g.strokeStyle = i % 2 ? "#ffd34d" : "#fff"; g.lineWidth = u * 0.035; g.lineCap = "round"; g.beginPath(); g.moveTo(touch + u * 0.12 + Math.cos(an) * d, y + Math.sin(an) * d + q * q * u); g.lineTo(touch + u * 0.12 + Math.cos(an) * (d + l), y + Math.sin(an) * (d + l) + q * q * u); g.stroke(); } } }
      g.restore();
    }
    function frame(now) { raf = 0; let t = (now - t0) / 1000; if (t > 2.5) { t0 = now; t = 0; } draw(Math.max(0, t)); if (on) raf = requestAnimationFrame(frame); }
    addEventListener("resize", () => { if (W) { size(); draw(calm.matches ? HIT + 0.2 : 0); } });
    const start = () => { t0 = performance.now(); if (!raf) raf = requestAnimationFrame(frame); };
    $(".punch").addEventListener("click", () => { if (!calm.matches) start(); else { on = false; start(); } });
    return { run(seen) { if (calm.matches) { if (!W) { size(); draw(HIT + 0.2); } return; } if (seen === on) return; on = seen; if (on) { if (!W || c.clientWidth !== Math.round(W)) size(); start(); } } };
  })();

  // ---------- before and after ----------
  const ba = $(".ba"); ba.querySelector("input").addEventListener("input", (e) => ba.style.setProperty("--x", e.target.value + "%"));

  const go = () => { addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); scroll(); };
  if (!$("#home").hidden) go(); else addEventListener("home", go, { once: true });
})();
