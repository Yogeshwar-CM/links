/* The gate: like and follow, come back, the chain drops, the page opens. Static, no accounts, no cookies. Taps are counted anonymously in stats.js. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const stat = (name) => window.stat && window.stat("links: " + name);
  const root = document.documentElement;
  const cfg = window.LINKS, handle = cfg.HANDLE;
  const params = new URLSearchParams(location.search);
  const asked = params.get("pack");
  const slug = asked && Object.hasOwn(cfg.PACKS, asked) ? asked : cfg.DEFAULT_PACK;
  const pack = cfg.PACKS[slug];
  const KEY = "links:" + slug;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const memory = {
    get: () => { try { return localStorage.getItem(KEY) === "open"; } catch { return false; } },
    set: (on) => { try { on ? localStorage.setItem(KEY, "open") : localStorage.removeItem(KEY); } catch { /* private mode: it just asks again next time */ } },
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  let toastT;
  const toast = (msg) => { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2400); };
  let open = false, busy = false, chain = null, waiting = false, left = false;

  // ---------- words ----------
  const profile = "https://x.com/" + handle;
  document.title = pack.title + ", by @" + handle;
  $("#who").textContent = "@" + handle; $("#who").href = profile;
  $("#follow").href = pack.postUrl || profile;
  $("#card-title").textContent = pack.title;
  $("#list").replaceChildren(...pack.items.map((it) => { const r = el("li", "row"); r.append(el("span", "name", it.name), el("span", "kind", it.kind)); return r; }));
  $("#kit").replaceChildren(...pack.items.map((it) => { const r = el("li"); r.append(el("b", "", it.name), el("p", "", it.line)); return r; }));
  $("#prompt").textContent = pack.prompt; $("#repo").href = pack.repo;
  if (asked && asked !== slug) toast("That pack doesn't exist, so here is the main one");

  // ---------- opening ----------
  function openPage(animated) {
    open = true; memory.set(true);
    const gate = $("#gate"), y = scrollY;
    if (animated) {                                   // the locked page falls away on top of the new one
      gate.style.cssText = `position:fixed;left:0;right:0;top:${-y}px;height:${gate.offsetHeight}px;`;
      root.classList.add("play");
    } else gate.hidden = true;
    root.classList.add("open"); $("#home").hidden = false;
    $("meta[name=theme-color]").content = "#19c765"; $("#state").textContent = "Open";
    root.style.scrollBehavior = "auto"; scrollTo(0, 0); root.style.scrollBehavior = "";
    dispatchEvent(new Event("home"));
  }
  function done() { $("#gate").hidden = true; root.classList.remove("play"); if (chain) chain.destroy(); chain = null; busy = false; }
  function unlock() {
    if (open || busy) return;
    waiting = false; busy = true; stat("unlocked");
    const focus = () => $("#hello").focus({ preventScroll: true });
    if (calm.matches) { openPage(false); done(); focus(); return; }
    if (!chain) { openPage(true); focus(); setTimeout(done, 1500); return; }
    const c = $("#chain"); c.style.height = c.clientHeight + "px";
    chain.open({
      snap: ({ x, y }) => {
        const r = c.getBoundingClientRect(), f = $("#flood");
        f.style.setProperty("--fx", r.left + x + "px"); f.style.setProperty("--fy", Math.min(innerHeight, Math.max(0, r.top + y)) + "px"); void f.offsetHeight;
        openPage(true); focus();
      },
      gone: done,
    });
  }

  // ---------- the chain ----------
  async function hang() {
    if (open || busy || !window.Chain) return;
    const c = $("#chain"), card = $("#card");
    try {
      await document.fonts.load('900 40px "Sofia Sans Extra Condensed"', "@" + handle);
      if (open || busy) return;
      chain = window.Chain.create(c, {
        handle, still: calm.matches,
        rect: () => { const a = c.getBoundingClientRect(), b = card.getBoundingClientRect(); return { width: a.width, height: a.height, card: { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height } }; },
      });
    } catch (e) { console.warn("No 3D here, the page works without it.", e); chain = null; }
  }

  // ---------- events ----------
  $("#follow").addEventListener("click", () => { waiting = true; left = false; stat("like and follow button"); });
  $("#already").addEventListener("click", () => { if (!open && !busy) stat("already did button"); unlock(); });
  document.addEventListener("visibilitychange", () => {
    if (!waiting) return;
    if (document.hidden) left = true; else if (left) setTimeout(unlock, 450);
  });
  // a window that opens beside the page never hides it, so focus counts too
  addEventListener("blur", () => { if (waiting) left = true; });
  addEventListener("focus", () => { if (waiting && left && !document.hidden) setTimeout(unlock, 450); });
  $("#card").addEventListener("click", () => {
    if (open || busy) return;
    if (chain) chain.rattle();
    toast("Locked. Like the post and follow first.");
    const f = $("#follow"); f.classList.remove("nudge"); void f.offsetWidth; f.classList.add("nudge");
  });
  $("#gate").addEventListener("pointermove", (e) => { if (chain && e.pointerType === "mouse") { const r = $("#chain").getBoundingClientRect(); chain.move(e.clientX - r.left, e.clientY - r.top); } });
  $("#gate").addEventListener("pointerleave", () => chain && chain.leave());
  let rt;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (chain && !open && !busy) chain.resize(); }, 120); }).observe($("#gate"));

  // ---------- the window with the prompt ----------
  const box = $("#get");
  document.querySelectorAll("[data-get]").forEach((b) => b.addEventListener("click", () => {
    stat("get the resource, " + b.dataset.get);
    $("#copy").textContent = "Copy the prompt"; $("#get-h").textContent = "Paste this into Claude"; box.classList.remove("ok");
    box.showModal(); root.classList.add("held"); $("#copy").focus();
  }));
  box.addEventListener("close", () => root.classList.remove("held"));
  $("#shut").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  $("#repo").addEventListener("click", () => stat("github button"));
  $("#copy").addEventListener("click", async () => {
    stat("copy the prompt");
    if (await copy(pack.prompt)) { $("#copy").textContent = "Copied"; $("#get-h").textContent = "Now paste it into Claude"; box.classList.add("ok"); return; }
    const s = getSelection(), r = document.createRange(); r.selectNodeContents($("#prompt")); s.removeAllRanges(); s.addRange(r);
    $("#copy").textContent = "Selected, now copy it";
  });
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* older browsers */ }
    const t = el("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0"; (box.open ? box : document.body).append(t); t.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch { /* blocked */ }
    t.remove(); return ok;
  }

  window.LINKS.copy = copy;

  // ---------- start ----------
  if (params.has("again")) { memory.set(false); params.delete("again"); history.replaceState(null, "", location.pathname + (params.size ? "?" + params : "")); }
  if (pack.locked === false || memory.get()) openPage(false);
  else {
    const load = () => { const s = document.createElement("script"); s.src = "chain.js"; s.onload = hang; document.head.append(s); };
    document.readyState === "complete" ? load() : addEventListener("load", load);
  }
})();
