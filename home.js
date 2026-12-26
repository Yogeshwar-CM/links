/* The page behind the chain: the four things people can use right there, and the before and after slider. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- feel: one bag, three numbers ----------
  const wind = $("#wind"), hold = $("#hold"), kick = $("#kick"), num = (e) => +e.value;
  const frames = (n) => n + (n === 1 ? " frame" : " frames");
  function read() {
    const w = num(wind), h = num(hold), k = num(kick);
    $("#wind-o").textContent = frames(w) + (w < 3 ? ", no weight" : w <= 5 ? ", light hit" : w <= 10 ? ", heavy hit" : ", slow");
    $("#hold-o").textContent = frames(h) + (h < 3 ? ", like hitting air" : h <= 5 ? ", light hit" : h < 8 ? ", in between" : h <= 12 ? ", heavy hit" : ", like a crash");
    $("#kick-o").textContent = k + " px" + (k === 0 ? ", still" : k <= 4 ? ", a nudge" : k <= 12 ? ", you notice it" : ", too much");
    $$(".sets button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.set === [w, h, k].join()));
  }
  const ring = (() => {
    const c = $("#punch"), g = c.getContext("2d"), F = 1 / 60, STRIKE = 3 * F;
    let raf = 0, t0 = 0, W = 0, H = 0, set = { w: 0, h: 0, k: 0 };
    const out = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    function size() { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; W = r.width; H = r.height; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
    function draw(t) {                                       // t in seconds since the button, or -1 at rest
      g.clearRect(0, 0, W, H);
      const u = Math.min(H * 0.5, W * 0.4), x = W * 0.56, y = u * 1.02, rest = x - u * 1.05, touch = x - u * 0.4, back = rest - u * 0.3 * Math.min(1, set.w / 6);
      const a = set.w * F, hit = a + STRIKE, go = hit + set.h * F;
      let gx = rest, stretch = 1, swing = 0, squash = 0, push = 0;
      if (t >= 0) {
        if (t < a) gx = rest + (back - rest) * out(t / a);
        else if (t < hit) { gx = back + (touch - back) * Math.pow((t - a) / STRIKE, 2); stretch = 1.25; }
        else if (t < go) { gx = touch; stretch = 0.86; squash = 0.17; }
        else { const q = t - go; gx = touch + (rest - touch) * out(q / 0.4); swing = -Math.exp(-1.9 * q) * Math.sin(6.4 * q) * 0.5; squash = 0.12 * Math.exp(-10 * q) * Math.cos(26 * q); }
        if (t >= hit) push = Math.exp(-9 * (t - hit)) * set.k;
      }
      g.save(); g.translate(push, 0);
      g.save(); g.translate(x, -14); g.rotate(swing);
      g.strokeStyle = "#8d8379"; g.lineWidth = Math.max(3, u * 0.03); g.beginPath(); g.moveTo(0, -30); g.lineTo(0, u * 0.5); g.stroke();
      g.translate(0, u * 1.04); g.scale(1 - squash, 1 + squash * 0.3);
      g.fillStyle = "#ff5a1f"; g.beginPath(); g.roundRect(-u * 0.25, -u * 0.56, u * 0.5, u * 1.12, u * 0.12); g.fill();
      g.fillStyle = "#17110d"; g.fillRect(-u * 0.25, -u * 0.37, u * 0.5, u * 0.07); g.fillRect(-u * 0.25, u * 0.3, u * 0.5, u * 0.07); g.restore();
      g.translate(gx, y); g.scale(stretch, 1);
      g.fillStyle = "#b98563"; g.fillRect(-W, -u * 0.08, W - u * 0.1, u * 0.16); g.fillStyle = "#fff"; g.fillRect(-u * 0.32, -u * 0.13, u * 0.2, u * 0.26);
      g.fillStyle = "#19c765"; g.beginPath(); g.roundRect(-u * 0.2, -u * 0.19, u * 0.38, u * 0.38, u * 0.15); g.fill(); g.beginPath(); g.roundRect(-u * 0.13, -u * 0.27, u * 0.2, u * 0.16, u * 0.08); g.fill();
      g.restore();
    }
    function frame(now) { const t = Math.max(0, (now - t0) / 1000); if (t > 3) { raf = 0; draw(-1); return; } draw(t); raf = requestAnimationFrame(frame); }
    const still = () => { size(); if (W && !raf) draw(-1); };
    addEventListener("resize", still);
    return { still, hit() { if (!W) size(); set = { w: num(wind), h: num(hold), k: num(kick) }; t0 = performance.now(); if (!raf) raf = requestAnimationFrame(frame); } };
  })();
  $("#ring").addEventListener("click", ring.hit);
  let settle; const changed = () => { read(); clearTimeout(settle); settle = setTimeout(ring.hit, 180); };
  [wind, hold, kick].forEach((e) => e.addEventListener("input", changed));
  $$(".sets button").forEach((b) => b.addEventListener("click", () => { [wind.value, hold.value, kick.value] = b.dataset.set.split(","); read(); ring.hit(); }));
  read();

  // ---------- rules ----------
  const rules = () => [...$$("#rules input:checked").map((e) => e.value), $("#own").value.trim()].filter(Boolean);
  const label = () => { const n = rules().length, b = $('[data-copy="rules"]'); b.textContent = n ? `Copy ${n} ${n === 1 ? "rule" : "rules"}` : "Pick a rule first"; b.disabled = !n; };
  $("#rules").addEventListener("change", label); $("#own").addEventListener("input", label); label();

  // ---------- copy ----------
  const list = (head, lines) => head + "\n" + lines.map((l) => "- " + l).join("\n");
  const texts = {
    swap: (b) => b.previousElementSibling.textContent,
    done: () => list("Before you say it's done:", $$("#proof-list li").map((l) => l.textContent)),
    rules: () => list("House rules for this project:", rules()),
    feel: () => list("Use this timing for hits, at 60 frames per second:", [
      `Wind up before the swing: ${frames(num(wind))}`, "The swing itself: 3 frames",
      `Freeze both characters on contact: ${frames(num(hold))}`, `Push the camera in the direction of the hit: ${num(kick)} px, easing back at once`,
      "Keep these numbers in one settings object so I can tune them."]),
  };
  $$("[data-copy]").forEach((b) => { let t; b.addEventListener("click", async () => {
    const kind = b.dataset.copy, ok = await window.LINKS.copy(texts[kind](b));
    if (ok && window.stat) window.stat("links: copied " + kind);
    clearTimeout(t); b.classList.toggle("yes", ok); b.textContent = ok ? "Copied" : "Copying is blocked here";
    b.focus({ preventScroll: true });
    t = setTimeout(() => { b.classList.remove("yes"); if (kind === "rules") label(); else b.textContent = { swap: "Copy", done: "Copy this check", feel: "Copy these numbers" }[kind]; }, 1800);
  }); });

  // ---------- before and after ----------
  const ba = $(".ba"); ba.querySelector("input").addEventListener("input", (e) => ba.style.setProperty("--x", e.target.value + "%"));

  const go = () => {
    ring.still();
    if (calm.matches || !window.IntersectionObserver) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); ring.hit(); } }, { threshold: 0.7 }); io.observe($("#ring"));
  };
  if (!$("#home").hidden) go(); else addEventListener("home", go, { once: true });
})();
