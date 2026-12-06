const state = { memories: [], filtered: [], csrf: null, view: "gallery", idx: -1, entries: [], editId: null, deleteId: null, favOnly: false };
const $ = (id) => document.getElementById(id);
const MAX_MB = 15;
let uid = 0;

const api = (url, opts = {}) =>
  fetch("api.php?p=" + encodeURIComponent(url), {
    ...opts,
    headers: { "Content-Type": "application/json", "x-csrf-token": state.csrf, ...(opts.headers || {}) },
  });

function toast(msg, type = "") {
  const el = document.createElement("div");
  el.className = "toast " + type;
  const c = Chibi.img(null, true);
  el.append(c, Object.assign(document.createElement("span"), { textContent: msg }));
  $("toastWrap").appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, 3200);
}
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
function fmtDate(iso) {
  if (!iso) return "";
  const d = new Date(iso.slice(0, 10) + "T00:00:00");
  return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}
const fmtShort = (iso) => new Date(iso.slice(0, 10) + "T00:00:00").toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

/* ---------- Boot / data ---------- */
async function boot() {
  try {
    const me = await api("/api/me");
    if (!me.ok) return location.replace("login.html");
    state.csrf = (await me.json()).csrf;
    await loadMemories();
  } catch (e) {
    location.replace("login.html");
  }
}
async function loadMemories() {
  const res = await api("/api/memories");
  if (res.status === 401) return location.replace("login.html");
  const data = await res.json();
  state.memories = data.memories || [];
  buildYearFilter();
  applyFilters();
}

/* ---------- Filters (all in the browser) ---------- */
function applyFilters() {
  const q = $("searchInput").value.trim().toLowerCase();
  const y = $("yearFilter").value, m = $("monthFilter").value, oldest = $("sortFilter").value === "oldest";
  let list = state.memories.filter((x) => {
    if (state.favOnly && !x.isFavorite) return false;
    if (y && x.memoryDate.slice(0, 4) !== y) return false;
    if (m && x.memoryDate.slice(5, 7) !== m) return false;
    if (q && !((x.description || "") + " " + (x.title || "") + " " + x.memoryDate + " " + fmtDate(x.memoryDate)).toLowerCase().includes(q)) return false;
    return true;
  });
  list.sort((a, b) => (a.memoryDate === b.memoryDate ? a.id - b.id : a.memoryDate.localeCompare(b.memoryDate)));
  if (!oldest) list.reverse();
  state.filtered = list;
  const n = [y, m, oldest].filter(Boolean).length;
  $("filtersBtn").classList.toggle("on", n > 0);
  render();
}
function buildYearFilter() {
  const sel = $("yearFilter"), cur = sel.value;
  const years = [...new Set(state.memories.map((m) => m.memoryDate.slice(0, 4)))].sort().reverse();
  sel.innerHTML = '<option value="">All years</option>' + years.map((y) => `<option>${y}</option>`).join("");
  sel.value = years.includes(cur) ? cur : "";
}

/* ---------- Render ---------- */
function emptyHtml(filtered) {
  return `<div class="empty"><img src="assets/chibi/${filtered ? "boy-grumpy" : "couple-wave"}.webp" alt="" />
    ${filtered ? "" : '<button class="cbtn big" id="emptyUpload" aria-label="Upload photo"><img data-chibi="couple-lean" data-small /><svg class="glyph plus"><use href="#g-plus"/></svg></button>'}</div>`;
}
function render() {
  $("countNum").textContent = state.memories.length;
  const g = $("gallery"), t = $("timeline");
  g.hidden = state.view !== "gallery";
  t.hidden = state.view !== "journey";
  const list = state.filtered;
  if (!list.length) {
    const html = emptyHtml(state.memories.length > 0);
    g.innerHTML = state.view === "gallery" ? html : "";
    t.innerHTML = state.view === "journey" ? html : "";
    Chibi.fill();
    const eu = $("emptyUpload"); if (eu) eu.onclick = openUpload;
    return;
  }
  state.view === "gallery" ? renderGrid(list) : renderTimeline(list);
  Chibi.fill();
}
function renderGrid(list) {
  const g = $("gallery");
  g.innerHTML = "";
  // random spots for little chibi stickers between the photos
  const stick = new Set();
  const want = Math.min(4, 1 + Math.floor(list.length / 5));
  while (stick.size < want && list.length > 2) stick.add(1 + Math.floor(Math.random() * (list.length - 1)));
  list.forEach((m, i) => {
    const card = document.createElement("div");
    card.className = "card" + (m.isFavorite ? " is-fav" : "");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", (m.description || "Photo") + ", " + fmtShort(m.memoryDate));
    card.style.animationDelay = Math.min(i * 35, 350) + "ms";
    card.innerHTML = `<img src="${m.thumbUrl}" alt="" loading="lazy" decoding="async" />
      <button class="heart" aria-label="Favorite" aria-pressed="${!!m.isFavorite}"><svg><use href="#g-heart"/></svg></button>
      <div class="cap"><span class="d">${esc(fmtShort(m.memoryDate))}</span><span class="t">${esc(m.description || "")}</span></div>`;
    card.querySelector("img").onerror = (e) => { if (!e.target.dataset.f) { e.target.dataset.f = 1; e.target.src = m.imageUrl; } };
    card.querySelector(".heart").addEventListener("click", (e) => { e.stopPropagation(); toggleFavorite(m.id, e); });
    card.addEventListener("click", () => openDetail(i));
    card.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target === card) { e.preventDefault(); openDetail(i); } });
    g.appendChild(card);
    if (stick.has(i)) {
      const s = document.createElement("div");
      s.className = "sticker";
      s.appendChild(Chibi.img(null, false));
      s.style.setProperty("--r", (Math.random() * 14 - 7) + "deg");
      g.appendChild(s);
    }
  });
}
function renderTimeline(list) {
  const tl = $("timeline");
  tl.innerHTML = "";
  const sorted = list.slice().sort((a, b) => a.memoryDate.localeCompare(b.memoryDate) || a.id - b.id);
  sorted.forEach((m, k) => {
    const item = document.createElement("div");
    item.className = "tl-item";
    item.innerHTML = `<div class="tl-dot"></div>
      <div class="tl-card" tabindex="0" role="button">
        <img src="${m.thumbUrl}" alt="" loading="lazy" decoding="async" />
        <div class="tl-body"><span class="tl-date">${esc(fmtDate(m.memoryDate))}${m.isFavorite ? ' <svg class="glyph-inline"><use href="#g-heart"/></svg>' : ""}</span>
        <p>${esc(m.description || "")}</p></div>
      </div>`;
    const open = () => { const i = state.filtered.findIndex((x) => x.id === m.id); if (i >= 0) openDetail(i); };
    item.querySelector(".tl-card").addEventListener("click", open);
    tl.appendChild(item);
    if (k % 3 === 1) { const c = Chibi.img(null, false, "tl-chibi"); tl.appendChild(c); }
  });
}

/* ---------- Detail viewer ---------- */
function openDetail(i) {
  state.idx = i;
  paintDetail();
  openModal("detailModal");
}
function paintDetail() {
  const m = state.filtered[state.idx];
  if (!m) return;
  const img = $("detailImg");
  img.classList.remove("in"); void img.offsetWidth;
  img.src = m.imageUrl;
  img.classList.add("in");
  $("detailDate").textContent = fmtDate(m.memoryDate);
  const d = $("detailDesc");
  d.textContent = m.description || "";
  d.classList.toggle("none", !m.description);
  $("detailFav").classList.toggle("active", !!m.isFavorite);
  $("detailFav").setAttribute("aria-pressed", !!m.isFavorite);
  $("prevBtn").disabled = state.idx <= 0;
  $("nextBtn").disabled = state.idx >= state.filtered.length - 1;
}
function step(dir) {
  const n = state.idx + dir;
  if (n < 0 || n >= state.filtered.length) return;
  state.idx = n; paintDetail();
}

/* ---------- Favorites ---------- */
async function toggleFavorite(id, ev) {
  const res = await api(`/api/memories/${id}/favorite`, { method: "PATCH" });
  if (!res.ok) return toast("Could not update favorite.", "error");
  const data = await res.json();
  const m = state.memories.find((x) => x.id === id);
  if (m) m.isFavorite = data.isFavorite ? 1 : 0;
  if (data.isFavorite) {
    const r = ev && ev.currentTarget ? ev.currentTarget.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0 };
    Chibi.burst(r.left + r.width / 2, r.top, 4);
  }
  const keep = state.filtered[state.idx] && state.filtered[state.idx].id;
  const open = $("detailModal").classList.contains("open");
  applyFilters();
  if (open) { const ni = state.filtered.findIndex((x) => x.id === keep); if (ni >= 0) { state.idx = ni; paintDetail(); } else closeModal("detailModal"); }
}

/* ---------- Upload ---------- */
function openUpload() {
  state.entries = [];
  $("entries").innerHTML = "";
  $("uploadError").classList.remove("show");
  $("uploadForm").classList.remove("has-files");
  $("progress").style.display = "none";
  openModal("uploadModal");
}
function addFiles(files) {
  let bad = 0;
  for (const f of files) {
    if (!f.type.startsWith("image/")) { bad++; continue; }
    state.entries.push({ id: ++uid, file: f, url: URL.createObjectURL(f), description: "", date: todayStr() });
  }
  if (bad) toast(`${bad} file(s) skipped: not a photo.`, "error");
  renderEntries();
}
function renderEntries() {
  const box = $("entries");
  box.innerHTML = "";
  $("uploadForm").classList.toggle("has-files", state.entries.length > 0);
  state.entries.forEach((en) => {
    const row = document.createElement("div");
    row.className = "entry";
    row.innerHTML = `<img src="${en.url}" alt="" />
      <div class="fields">
        <textarea rows="2" maxlength="2000" placeholder="Write about this photo…" aria-label="Photo description">${esc(en.description)}</textarea>
        <label class="datef"><svg><use href="#g-cal"/></svg><input type="date" value="${en.date}" aria-label="Date" /></label>
      </div>
      <button type="button" class="rm" aria-label="Remove"><svg><use href="#g-x"/></svg></button>`;
    row.querySelector("textarea").oninput = (e) => (en.description = e.target.value);
    row.querySelector("input").onchange = (e) => (en.date = e.target.value || todayStr());
    row.querySelector(".rm").onclick = () => { URL.revokeObjectURL(en.url); state.entries = state.entries.filter((x) => x !== en); renderEntries(); };
    box.appendChild(row);
  });
}
// Shrink big phone photos before upload (fast on mobile data, fits server limits).
async function shrink(file) {
  const okType = /^image\/(jpeg|png|webp)$/.test(file.type);
  if (okType && file.size < 1.5 * 1024 * 1024) return file;
  try {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.86));
    if (blob && (!okType || blob.size < file.size)) return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch (e) { /* fall through */ }
  return file;
}
function sendOne(fd, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "api.php?p=/api/memories");
    xhr.setRequestHeader("x-csrf-token", state.csrf);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      let d = {}; try { d = JSON.parse(xhr.responseText); } catch {}
      xhr.status >= 200 && xhr.status < 300 ? resolve(d) : reject(new Error(d.error || (xhr.status === 413 ? "That photo is too big for the server." : "Upload failed.")));
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(fd);
  });
}
async function submitUpload(e) {
  e.preventDefault();
  const err = $("uploadError");
  err.classList.remove("show");
  if (!state.entries.length) { err.textContent = "Choose at least one photo first."; err.classList.add("show"); return; }
  const btn = $("uploadSubmit"), bar = $("progress");
  btn.disabled = true; bar.style.display = "block";
  const total = state.entries.length;
  let done = 0;
  try {
    for (const en of state.entries.slice()) {
      const file = await shrink(en.file);
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(`"${en.file.name}" is not a JPG, PNG or WebP photo.`);
      if (file.size > MAX_MB * 1024 * 1024) throw new Error(`"${en.file.name}" is larger than ${MAX_MB} MB.`);
      const fd = new FormData();
      fd.append("photos[]", file);
      fd.append("description", en.description.trim());
      fd.append("memory_date", en.date || todayStr());
      await sendOne(fd, (p) => (bar.firstElementChild.style.width = ((done + p) / total) * 100 + "%"));
      done++;
      URL.revokeObjectURL(en.url);
      state.entries = state.entries.filter((x) => x !== en);
    }
    closeModal("uploadModal");
    toast(done > 1 ? `${done} photos added` : "Photo added", "success");
    Chibi.burst(innerWidth / 2, innerHeight / 2, 6);
    await loadMemories();
  } catch (ex) {
    renderEntries();
    err.textContent = ex.message; err.classList.add("show");
    if (done) loadMemories();
  } finally {
    btn.disabled = false; bar.style.display = "none"; bar.firstElementChild.style.width = "0";
  }
}

/* ---------- Edit / delete ---------- */
function openEdit() {
  const m = state.filtered[state.idx]; if (!m) return;
  state.editId = m.id;
  $("editDesc").value = m.description || "";
  $("editDate").value = m.memoryDate.slice(0, 10);
  $("editError").classList.remove("show");
  closeModal("detailModal"); openModal("editModal");
}
async function submitEdit(e) {
  e.preventDefault();
  const res = await api(`/api/memories/${state.editId}`, { method: "PUT", body: JSON.stringify({ description: $("editDesc").value.trim(), memory_date: $("editDate").value }) });
  if (!res.ok) { const d = await res.json().catch(() => ({})); $("editError").textContent = d.error || "Could not save."; $("editError").classList.add("show"); return; }
  closeModal("editModal"); toast("Saved", "success"); await loadMemories();
}
function askDelete() {
  const m = state.filtered[state.idx]; if (!m) return;
  state.deleteId = m.id; closeModal("detailModal"); openModal("confirmModal");
}
async function confirmDelete() {
  const res = await api(`/api/memories/${state.deleteId}`, { method: "DELETE" });
  closeModal("confirmModal");
  if (!res.ok) return toast("Could not remove the photo.", "error");
  toast("Removed", "success"); await loadMemories();
}

/* ---------- Modals ---------- */
let lastFocus = null;
function openModal(id) {
  lastFocus = document.activeElement;
  $(id).classList.add("open");
  document.body.classList.add("noscroll");
  const f = $(id).querySelector("textarea, input:not([hidden]), button"); // focus first control
  if (f && id !== "uploadModal") setTimeout(() => f.focus({ preventScroll: true }), 50);
}
function closeModal(id) {
  $(id).classList.remove("open");
  if (!document.querySelector(".modal-backdrop.open")) document.body.classList.remove("noscroll");
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}

/* ---------- Wire up ---------- */
document.addEventListener("DOMContentLoaded", () => {
  boot();
  $("uploadBtn").onclick = openUpload;
  $("uploadForm").onsubmit = submitUpload;
  $("editForm").onsubmit = submitEdit;
  $("confirmDelete").onclick = confirmDelete;
  $("detailFav").onclick = (e) => { const m = state.filtered[state.idx]; if (m) toggleFavorite(m.id, e); };
  $("detailEdit").onclick = openEdit;
  $("detailDelete").onclick = askDelete;
  $("prevBtn").onclick = () => step(-1);
  $("nextBtn").onclick = () => step(1);

  document.querySelectorAll(".tab").forEach((t) => (t.onclick = () => {
    document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x === t));
    state.view = t.dataset.view; render();
  }));
  $("favToggle").onclick = () => {
    state.favOnly = !state.favOnly;
    $("favToggle").classList.toggle("on", state.favOnly);
    $("favToggle").setAttribute("aria-pressed", state.favOnly);
    applyFilters();
  };
  let t; $("searchInput").addEventListener("input", () => { clearTimeout(t); t = setTimeout(applyFilters, 180); });
  ["yearFilter", "monthFilter", "sortFilter"].forEach((id) => $(id).addEventListener("change", applyFilters));
  $("filtersBtn").onclick = () => {
    const o = $("filterPanel").classList.toggle("open");
    $("filtersBtn").setAttribute("aria-expanded", o);
  };

  const dz = $("dropzone");
  const browse = () => $("fileInput").click();
  dz.onclick = browse;
  dz.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); browse(); } };
  $("fileInput").onchange = (e) => { addFiles([...e.target.files]); e.target.value = ""; };
  ["dragenter", "dragover"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("drag"); }));
  ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("drag"); }));
  dz.addEventListener("drop", (e) => addFiles([...e.dataTransfer.files]));

  document.querySelectorAll("[data-close]").forEach((b) => (b.onclick = () => closeModal(b.dataset.close)));
  document.querySelectorAll(".modal-backdrop").forEach((bd) => bd.addEventListener("click", (e) => { if (e.target === bd) closeModal(bd.id); }));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") document.querySelectorAll(".modal-backdrop.open").forEach((m) => closeModal(m.id));
    else if ($("detailModal").classList.contains("open") && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    }
  });
  // swipe left / right on the photo
  let sx = 0, sy = 0;
  const pane = document.querySelector(".photo-pane");
  pane.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  pane.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  }, { passive: true });
});
