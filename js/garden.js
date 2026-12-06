/* Shared garden magic: tulip decoration, petals, random chibi everywhere,
   and the tiny chibi that pops up on hover / tap. */
(function () {
  const NAMES = ["couple-wave", "couple-lean", "couple-grumpy", "girl-thumb", "boy-grumpy",
                 "girl-hand", "boy-tee", "boy-hair", "girl-smile"];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const src = (n, small) => `assets/chibi/${n}${small ? "-s" : ""}.webp`;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => arr.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

  window.Chibi = {
    names: NAMES, src, rand: () => pick(NAMES), shuffle,
    img(name, small, cls) {
      const i = new Image();
      i.src = src(name || pick(NAMES), small);
      i.alt = ""; i.decoding = "async"; i.draggable = false;
      if (cls) i.className = cls;
      return i;
    },
  };

  /* ---------- SVG defs (tulips, leaves, blossoms, UI glyphs) ---------- */
  const tulip = (id, light, mid, dark) => `
    <symbol id="${id}" viewBox="0 0 100 170">
      <path d="M50 168 C50 130 50 108 50 86" stroke="#7d9b78" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <path d="M50 150 C28 142 16 120 14 92 C36 100 48 120 50 140 Z" fill="url(#lf)" stroke="#6e8c6a" stroke-opacity=".35"/>
      <path d="M50 158 C74 150 86 128 88 102 C66 108 52 128 50 148 Z" fill="url(#lf2)" stroke="#6e8c6a" stroke-opacity=".35"/>
      <path d="M20 36 C20 14 34 4 50 4 C66 4 80 14 80 36 C80 64 66 86 50 86 C34 86 20 64 20 36 Z" fill="${mid}" stroke="${dark}" stroke-opacity=".45" stroke-width="1.4"/>
      <path d="M50 5 C38 20 36 50 50 85 C64 50 62 20 50 5 Z" fill="${dark}" fill-opacity=".55"/>
      <path d="M21 32 C26 56 38 76 50 85 C44 60 40 36 41 14 C30 16 23 22 21 32 Z" fill="${light}"/>
      <path d="M79 32 C74 56 62 76 50 85 C56 60 60 36 59 14 C70 16 77 22 79 32 Z" fill="${light}"/>
    </symbol>`;
  const DEFS = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="lf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c3d6b8"/><stop offset="1" stop-color="#8fae88"/></linearGradient>
    <linearGradient id="lf2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3caa7"/><stop offset="1" stop-color="#7f9f79"/></linearGradient>
    ${tulip("t-pink", "#fbd3da", "#f3a9b8", "#d9768d")}
    ${tulip("t-peach", "#ffe4d2", "#f8c2a4", "#e49a78")}
    ${tulip("t-yellow", "#fff2b8", "#f7da79", "#dcae3a")}
    <symbol id="sakura" viewBox="0 0 100 100">
      <g fill="#f78fc4" stroke="#e45aa5" stroke-width="1.5" stroke-opacity=".6">
        <path d="M50 50 C30 40 28 10 50 6 C72 10 70 40 50 50Z"/>
        <path d="M50 50 C30 40 28 10 50 6 C72 10 70 40 50 50Z" transform="rotate(72 50 50)"/>
        <path d="M50 50 C30 40 28 10 50 6 C72 10 70 40 50 50Z" transform="rotate(144 50 50)"/>
        <path d="M50 50 C30 40 28 10 50 6 C72 10 70 40 50 50Z" transform="rotate(216 50 50)"/>
        <path d="M50 50 C30 40 28 10 50 6 C72 10 70 40 50 50Z" transform="rotate(288 50 50)"/>
      </g>
      <path d="M50 38 L54 47 L64 48 L56 55 L58 65 L50 60 L42 65 L44 55 L36 48 L46 47Z" fill="#fbe3ef" stroke="#d9559a" stroke-opacity=".5"/>
    </symbol>
    <symbol id="leafy" viewBox="0 0 120 120">
      <path d="M60 118 C60 80 60 50 60 20" stroke="#7d9b78" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M60 70 C40 66 28 52 26 34 C46 38 58 52 60 66Z" fill="url(#lf)"/>
      <path d="M60 84 C80 80 92 66 94 48 C74 52 62 66 60 80Z" fill="url(#lf2)"/>
    </symbol>
    <!-- UI glyphs (drawn on a 24x24 grid) -->
    <symbol id="g-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/></symbol>
    <symbol id="g-heart" viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11.2C4 6.6 6.2 5 8.3 5c1.5 0 2.9.8 3.7 2 .8-1.2 2.2-2 3.7-2C17.8 5 20 6.600 20 9.800 20 15.800 12 21 12 21z" fill="currentColor"/></symbol>
    <symbol id="g-grid" viewBox="0 0 24 24"><g fill="currentColor"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></g></symbol>
    <symbol id="g-path" viewBox="0 0 24 24"><path d="M5 19c0-5 5-3 7-7s-3-5 0-8M16 4h3v3" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></symbol>
    <symbol id="g-sliders" viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="7" r="2.6" fill="currentColor"/><circle cx="8" cy="17" r="2.6" fill="currentColor"/></symbol>
    <symbol id="g-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></symbol>
    <symbol id="g-check" viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7" stroke="currentColor" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round" fill="none"/></symbol>
    <symbol id="g-left" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></symbol>
    <symbol id="g-right" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></symbol>
    <symbol id="g-pencil" viewBox="0 0 24 24"><path d="M4 20l1-5L16 4l4 4L9 19z" fill="currentColor"/></symbol>
    <symbol id="g-trash" viewBox="0 0 24 24"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" fill="none"/></symbol>
    <symbol id="g-cal" viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2.400"/><path d="M4 11h16M8 3v4M16 3v4" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></symbol>
    <symbol id="g-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.500" fill="none" stroke="currentColor" stroke-width="2.800"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/></symbol>
    <symbol id="g-camera" viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.500" fill="none" stroke="currentColor" stroke-width="2.400"/></symbol>
  </defs></svg>`;
  document.body.insertAdjacentHTML("afterbegin", DEFS);

  /* ---------- Tulip frame around the screen ---------- */
  const frame = document.createElement("div");
  frame.className = "floral-frame";
  frame.setAttribute("aria-hidden", "true");
  document.body.prepend(frame);
  const TYPES = ["t-pink", "t-pink", "t-pink", "t-peach", "t-yellow"];
  function flower(type, left, top, k, rot, flip) {
    return `<svg class="fl" viewBox="0 0 100 170" style="left:${left}%;top:${top}%;width:calc(var(--u)*${k});transform:translate(-50%,-50%) rotate(${rot}deg) scaleX(${flip ? -1 : 1})"><use href="#${type}"/></svg>`;
  }
  let html = "";
  // bottom row (big, cropped by the screen edge)
  for (let x = -2; x <= 104; x += rand(15, 24)) html += flower(pick(TYPES), x, rand(98, 106), rand(.9, 1.45), rand(-16, 16), Math.random() > .5);
  // left & right edges
  for (let y = 12; y <= 88; y += rand(16, 26)) {
    html += flower(pick(TYPES), rand(-3, 3), y, rand(.9, 1.5), rand(-35, -8), false);
    html += flower(pick(TYPES), rand(97, 103), y + rand(-6, 6), rand(.9, 1.5), rand(8, 35), true);
  }
  // little ones along the top
  for (let x = 6; x <= 96; x += rand(20, 30)) html += flower(pick(["t-yellow", "t-pink", "t-peach"]), x, rand(-2, 6), rand(.6, .95), rand(-10, 10), Math.random() > .5);
  html += `<svg class="fl lf1" viewBox="0 0 120 120"><use href="#leafy"/></svg><svg class="fl lf2" viewBox="0 0 120 120"><use href="#leafy"/></svg>`;
  frame.innerHTML = html;

  // Optional: drop your own tulip picture at assets/bg/tulips.jpg (or .webp) and it is used automatically.
  ["tulips.jpg", "tulips.webp", "tulips.png"].some((f, i, a) => {
    const t = new Image();
    t.onload = () => {
      document.documentElement.style.setProperty("--bg-img", `url("assets/bg/${f}")`);
      document.documentElement.classList.add("has-bg");
    };
    t.src = "assets/bg/" + f;
    return false;
  });

  /* ---------- Falling petals ---------- */
  if (!reduce) {
    const wrap = document.createElement("div");
    wrap.className = "petals"; wrap.setAttribute("aria-hidden", "true");
    document.body.prepend(wrap);
    const n = window.innerWidth < 600 ? 10 : 16;
    for (let i = 0; i < n; i++) {
      const p = document.createElement("span");
      p.className = "petal" + (i % 3 === 0 ? " p2" : "");
      p.style.left = rand(0, 100) + "vw";
      p.style.animationDuration = rand(10, 20) + "s";
      p.style.animationDelay = -rand(0, 18) + "s";
      p.style.setProperty("--s", rand(.6, 1.4));
      p.style.setProperty("--drift", rand(-60, 60) + "px");
      wrap.appendChild(p);
    }
  }

  /* ---------- Fill <img data-chibi="name|random"> ---------- */
  function fillChibi(root) {
    (root || document).querySelectorAll("img[data-chibi]").forEach((el) => {
      if (el.dataset.done) return;
      el.dataset.done = "1";
      const v = el.dataset.chibi;
      el.src = src(v === "random" ? pick(NAMES) : v, el.hasAttribute("data-small"));
      el.alt = el.alt || ""; el.draggable = false;
    });
  }
  window.Chibi.fill = fillChibi;
  fillChibi();

  /* ---------- Random chibi peeking in from the edges ---------- */
  const layer = document.createElement("div");
  layer.className = "peekers"; layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  const sides = (document.body.dataset.peek || "bottom,left,right").split(",");
  const count = parseInt(document.body.dataset.peekCount || (window.innerWidth < 600 ? 3 : 5), 10);
  shuffle(NAMES).slice(0, count).forEach((n, i) => {
    const side = sides[i % sides.length];
    const el = Chibi.img(n, false, "peeker " + side);
    const p = rand(8, 82);
    if (side === "bottom") el.style.left = p + "%";
    else el.style.top = rand(14, 78) + "%";
    el.style.setProperty("--d", rand(0, 3) + "s");
    el.style.setProperty("--r", rand(-8, 8) + "deg");
    el.addEventListener("pointerdown", () => { el.classList.remove("wiggle"); void el.offsetWidth; el.classList.add("wiggle"); });
    layer.appendChild(el);
  });

  /* ---------- Tiny chibi on hover / click / tap ---------- */
  const fx = document.createElement("div");
  fx.className = "fx-layer"; fx.setAttribute("aria-hidden", "true");
  document.body.appendChild(fx);
  let alive = 0;
  function spawn(cls, x, y, size) {
    if (alive > 9) return;
    alive++;
    const el = Chibi.img(pick(NAMES), true, "fx " + cls);
    el.style.left = x + "px"; el.style.top = y + "px";
    el.style.width = size + "px";
    el.style.setProperty("--dx", rand(-38, 38) + "px");
    el.style.setProperty("--rot", rand(-18, 18) + "deg");
    fx.appendChild(el);
    el.addEventListener("animationend", () => { el.remove(); alive--; });
  }
  window.Chibi.pop = (x, y) => spawn("pop", x, y, rand(34, 48));
  window.Chibi.burst = (x, y, n = 6) => { for (let i = 0; i < n; i++) setTimeout(() => spawn("pop", x + rand(-30, 30), y + rand(-10, 10), rand(34, 52)), i * 70); };

  // tap / click anywhere -> a tiny chibi floats up from the finger
  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("input, textarea, select")) return;
    spawn("pop", e.clientX, e.clientY, rand(34, 48));
  }, { passive: true });

  // hover (mouse) on anything clickable -> a tiny chibi peeks over its top edge
  const HOVER = "button, a, .card, .tl-card, .cbtn, .check, .enter, summary, [role=button]";
  const last = new WeakMap();
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const t = e.target.closest && e.target.closest(HOVER);
    if (!t || t.contains(e.relatedTarget)) return;
    const now = Date.now();
    if (now - (last.get(t) || 0) < 900) return;
    last.set(t, now);
    const r = t.getBoundingClientRect();
    spawn("peek", r.left + r.width * rand(.2, .8), r.top + 4, rand(30, 40));
  }, { passive: true });
})();
