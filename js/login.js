const form = document.getElementById("loginForm");
const errorBox = document.getElementById("errorBox");
const loginBtn = document.getElementById("loginBtn");
const togglePass = document.getElementById("togglePass");
const pass = document.getElementById("password");
const btnText = loginBtn.querySelector(".enter-text");

togglePass.addEventListener("click", () => {
  const show = pass.type === "password";
  pass.type = show ? "text" : "password";
  togglePass.textContent = show ? "Hide" : "Show";
  togglePass.setAttribute("aria-label", show ? "Hide password" : "Show password");
});

const showError = (m) => { errorBox.textContent = m; errorBox.classList.add("show"); };
const clearError = () => { errorBox.classList.remove("show"); errorBox.textContent = ""; };

async function readJson(res) {
  const text = await res.text();
  try { return JSON.parse(text); }
  catch {
    const peek = text.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
    throw new Error("The server did not answer properly (code " + res.status + ")." + (peek ? " It said: " + peek : " It sent an empty reply.") + " Open api.php?p=/api/csrf in your browser to see the raw reply.");
  }
}

// Already signed in (Remember me)? Go straight to the garden.
fetch("api.php?p=/api/me").then((r) => { if (r.ok) location.replace("gallery.html"); }).catch(() => {});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError();
  const username = document.getElementById("username").value.trim();
  const password = pass.value;
  if (!username || !password) return showError("Please enter your username and password.");

  loginBtn.disabled = true;
  btnText.textContent = "Opening the garden…";
  try {
    const t = await readJson(await fetch("api.php?p=/api/csrf"));
    const res = await fetch("api.php?p=/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-csrf-token": t.token },
      body: JSON.stringify({ username, password, remember: document.getElementById("remember").checked }),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error || "Login failed.");
    const r = loginBtn.getBoundingClientRect();
    if (window.Chibi) Chibi.burst(r.left + r.width / 2, r.top, 7);
    setTimeout(() => (location.href = "gallery.html"), 650);
  } catch (err) {
    showError(err.message || "Something went wrong. Please try again.");
    loginBtn.disabled = false;
    btnText.textContent = "Enter our garden";
  }
});
