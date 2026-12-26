/* Static page: no accounts, no cookies. Visits and taps are counted anonymously in stats.js. */
(() => {
  "use strict";
  const stat = (name) => window.stat && window.stat("links: " + name);
  const $ = (s) => document.querySelector(s);
  const root = document.documentElement;
  const cfg = window.LINKS, handle = cfg.HANDLE;
  const params = new URLSearchParams(location.search);
  const asked = params.get("pack");
  const slug = asked && Object.hasOwn(cfg.PACKS, asked) ? asked : cfg.DEFAULT_PACK;
  const pack = cfg.PACKS[slug], items = pack.items;
  const KEY = "links:" + slug;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const memory = {
    get: () => { try { return localStorage.getItem(KEY) === "open"; } catch { return false; } },
    set: (on) => { try { on ? localStorage.setItem(KEY, "open") : localStorage.removeItem(KEY); } catch { /* private mode: it just asks again next time */ } },
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  let toastT;
  const toast = (msg) => { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2400); };

  const parsePost = (raw) => {
    for (const part of String(raw || "").trim().split(/\s+/)) {
      try {
        const u = new URL(/^https?:\/\//i.test(part) ? part : "https://" + part);
        const m = /^((www|mobile|m)\.)?(x|twitter)\.com$/i.test(u.hostname) && u.pathname.match(/\/status(?:es)?\/(\d{1,25})/);
        if (m) return m[1];
      } catch { /* not a link, try the next word */ }
    }
    return null;
  };
  const postId = parsePost(pack.postUrl);
  const isLocked = pack.locked !== false;
  let open = false, chain = null, waiting = false, left = false;

  // ---------- words ----------
  document.title = pack.title + ", by @" + handle;
  $("#who").textContent = "@" + handle; $("#who").href = "https://x.com/" + handle;
  $("#lead").textContent = pack.subtitle;
  $("#card-title").textContent = pack.title;
  $("#follow").href = "https://x.com/intent/follow?screen_name=" + encodeURIComponent(handle);
  $("#share").href = postId
    ? "https://x.com/intent/retweet?tweet_id=" + postId
    : "https://x.com/intent/post?" + new URLSearchParams({ text: pack.title + ", from @" + handle, url: location.origin + location.pathname + (slug === cfg.DEFAULT_PACK ? "" : "?pack=" + slug) });
  if (postId) $("#share").textContent = "Repost it";
  if (asked && asked !== slug) toast("That pack doesn't exist, so here is the main one");

  const headline = (a, b) => { const h = $("#headline"); h.replaceChildren(el("span", "", a), " ", el("span", "", b)); };

  // ---------- list ----------
  function render() {
    $("#list").replaceChildren(...items.map((it, i) => {
      const row = el("li", "row"); row.style.setProperty("--i", i);
      const top = el("div", "top");
      const name = el(open ? "a" : "span", "name", it.name);
      if (open) { name.href = it.url; name.target = "_blank"; name.rel = "noopener"; name.addEventListener("click", () => stat("open " + it.name)); }
      top.append(name, el("span", "kind", it.kind));
      const more = el("div", "more"), inner = el("div");
      if (open) {
        inner.append(el("p", "", it.summary));
        if (it.catch) inner.append(el("p", "catch", "The catch: " + it.catch.charAt(0).toLowerCase() + it.catch.slice(1)));
        if (it.prompt) {
          const b = el("button", "btn copy", "Copy the prompt"); b.type = "button";
          b.addEventListener("click", async () => { stat("copy prompt " + it.name); toast(await copy(it.prompt) ? "Prompt copied" : "Your browser blocked copying. The prompt is on the linked page too."); });
          inner.append(b);
        }
      }
      more.append(inner); row.append(top, more);
      return row;
    }));
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* older browsers */ }
    const t = el("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch { /* blocked */ }
    t.remove(); return ok;
  }

  // ---------- states ----------
  function paint() {
    const needPost = !open && pack.askForPost && postId && !paint.posted;
    $("#gate").hidden = open; $("#after").hidden = !open;
    $("#post-step").hidden = !needPost; $("#follow-step").hidden = !!needPost;
    if (needPost) $("#post-link").href = pack.postUrl;
    $("#relock").hidden = !isLocked;
    $("#state").textContent = open ? "Open" : "Locked";
    if (open) headline("It’s all", "yours."); else headline(items.length + (items.length === 1 ? " link." : " links."), "One follow.");
    document.querySelector("meta[name=theme-color]").content = open ? "#19c765" : "#ff5a1f";
  }
  function reveal(animated) {
    open = true; memory.set(true);
    root.classList.toggle("play", animated);
    render(); paint();
    if (animated) { void $("#list").offsetHeight; }
    root.classList.add("open");
  }
  function unlock() {
    if (open || unlock.busy) return;
    waiting = false; stat("unlocked");
    const finish = () => { unlock.busy = false; $("#headline").focus({ preventScroll: true }); if (innerWidth <= 960) setTimeout(() => $("#card").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "start" }), calm.matches ? 0 : 1500); };
    if (!chain || calm.matches) { $("#chain").classList.remove("in"); dropChain(); reveal(!calm.matches); finish(); return; }
    unlock.busy = true;
    // hold the canvas at its size while the page underneath grows
    const c = $("#chain"); c.style.height = c.clientHeight + "px";
    if (innerWidth <= 960) $("#card").scrollIntoView({ behavior: "smooth", block: "center" });
    chain.open({
      snap: ({ x, y }) => {
        const r = c.getBoundingClientRect();
        $("#flood").style.setProperty("--fx", r.left + x + "px"); $("#flood").style.setProperty("--fy", r.top + y + "px");
        void $("#flood").offsetHeight;
        reveal(true); finish();
      },
      gone: () => { c.classList.remove("in"); dropChain(); },
    });
  }
  function dropChain() {
    const c = $("#chain"); if (chain) chain.destroy(); chain = null;
    const n = c.cloneNode(false); n.removeAttribute("style"); n.classList.remove("in"); c.replaceWith(n);
  }

  // ---------- the chain ----------
  async function hang() {
    if (open || !window.Chain) return;
    const c = $("#chain"), card = $("#card");
    try {
      await document.fonts.load('900 40px "Sofia Sans Extra Condensed"', "@" + handle);
      chain = window.Chain.create(c, {
        handle, still: calm.matches,
        rect: () => { const a = c.getBoundingClientRect(), b = card.getBoundingClientRect(); return { width: a.width, height: a.height, card: { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height } }; },
      });
    } catch (e) { console.warn("No 3D here, the page works without it.", e); chain = null; }
  }
  function loadChain() {
    if (window.Chain) return hang();
    const s = document.createElement("script"); s.src = "chain.js"; s.onload = hang; document.head.append(s);
  }

  // ---------- events ----------
  $("#post-step").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = parsePost($("#post").value), err = $("#post-err");
    err.hidden = id === postId;
    if (id !== postId) { err.textContent = id ? "That's a different post. Open mine, tap Share, then Copy link." : "That isn't an X post link. Open my post, tap Share, then Copy link."; $("#post").focus(); return; }
    paint.posted = true; paint(); $("#follow").focus();
  });
  $("#follow").addEventListener("click", () => { waiting = true; left = false; stat("follow button"); });
  $("#already").addEventListener("click", () => { stat("already follow button"); unlock(); });
  $("#share").addEventListener("click", () => stat("share button"));
  document.addEventListener("visibilitychange", () => {
    if (!waiting) return;
    if (document.hidden) left = true; else if (left) setTimeout(unlock, 450);
  });
  // a follow window that opens beside the page never hides it, so focus counts too
  addEventListener("blur", () => { if (waiting) left = true; });
  addEventListener("focus", () => { if (waiting && left && !document.hidden) setTimeout(unlock, 450); });
  $("#card").addEventListener("click", () => {
    if (open || unlock.busy) return;
    if (chain) chain.rattle();
    toast("Locked. One follow opens it.");
    const f = $("#follow"); f.classList.remove("nudge"); void f.offsetWidth; f.classList.add("nudge");
  });
  $("#relock").addEventListener("click", () => {
    memory.set(false); open = false; root.classList.remove("open", "play");
    render(); paint(); dropChain(); scrollTo(0, 0); $("#headline").focus({ preventScroll: true }); loadChain();
  });
  $("#stage").addEventListener("pointermove", (e) => { if (chain && e.pointerType === "mouse") { const r = $("#chain").getBoundingClientRect(); chain.move(e.clientX - r.left, e.clientY - r.top); } });
  $("#stage").addEventListener("pointerleave", () => chain && chain.leave());
  let rt;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (chain && !open && !unlock.busy) chain.resize(); }, 120); }).observe($("#stage"));

  // ---------- start ----------
  if (!isLocked || memory.get()) { open = true; root.classList.add("open"); }
  render(); paint();
  if (!open) (document.readyState === "complete" ? loadChain() : addEventListener("load", loadChain));
})();
