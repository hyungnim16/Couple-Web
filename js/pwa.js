/* PWA setup: manifest, service worker, "don't show in Google", and the chibi Install button. */
(function () {
  const head = document.head;
  const add = (tag, attrs) => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); head.appendChild(e); };
  if (!document.querySelector('link[rel="manifest"]')) add('link', { rel: 'manifest', href: 'manifest.json' });
  add('link', { rel: 'icon', type: 'image/png', href: 'icon.php?size=192' });
  add('link', { rel: 'apple-touch-icon', href: 'icon.php?size=180' });
  add('meta', { name: 'robots', content: 'noindex, nofollow' });
  add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-title', content: 'Our Garden' });
  add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'default' });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  // ---- Install button (shows only when Chrome says the app can be installed) ----
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let snoozed = false;
  try { snoozed = Date.now() < Number(localStorage.getItem('pwaSnooze') || 0); } catch (e) {}
  if (standalone) return;

  const css = document.createElement('style');
  css.textContent = `
  .pwa-install{position:fixed;left:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:9000;width:58px;height:58px;border:2px solid #fff;border-radius:50%;padding:0;
    background:linear-gradient(180deg,#fffaf3,#fbe9ee);box-shadow:0 8px 20px rgba(177,90,115,.35);display:none;place-items:center;cursor:pointer;animation:pwaPop .5s cubic-bezier(.2,.9,.3,1.2)}
  .pwa-install.show{display:grid}
  .pwa-install>img{width:80%;height:80%;object-fit:contain;pointer-events:none}
  .pwa-install .dl{position:absolute;right:-4px;bottom:-4px;width:24px;height:24px;padding:5px;border-radius:50%;background:#b4506b;color:#fff;border:2px solid #fff}
  .pwa-install .x{position:absolute;left:-6px;top:-6px;width:22px;height:22px;border-radius:50%;border:2px solid #fff;background:#8a6a76;color:#fff;font:700 12px/18px sans-serif;text-align:center;padding:0;cursor:pointer}
  @keyframes pwaPop{from{transform:scale(.3);opacity:0}}`;
  head.appendChild(css);

  const btn = document.createElement('div');
  btn.className = 'pwa-install';
  btn.innerHTML = `<img src="assets/chibi/couple-lean-s.webp" alt="">
    <svg class="dl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>
    <button class="x" aria-label="Hide">×</button>`;
  btn.setAttribute('role', 'button'); btn.setAttribute('aria-label', 'Install the app'); btn.title = 'Install app'; btn.tabIndex = 0;
  document.body.appendChild(btn);

  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); deferred = e;
    if (!snoozed) btn.classList.add('show');
  });
  const install = async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice.catch(() => {});
    deferred = null; btn.classList.remove('show');
  };
  btn.addEventListener('click', (e) => {
    if (e.target.closest('.x')) {                       // little x: hide for 7 days
      e.stopPropagation(); btn.classList.remove('show');
      try { localStorage.setItem('pwaSnooze', String(Date.now() + 7 * 864e5)); } catch (er) {}
      return;
    }
    install();
  });
  btn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); install(); } });
  window.addEventListener('appinstalled', () => btn.classList.remove('show'));
})();
