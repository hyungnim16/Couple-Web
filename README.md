# Angelo and Kiarah — Tulip Garden 🌷

A private couple's photo gallery (PHP + MySQL/SQLite, plain HTML/CSS/JS) with chibi characters, a glass photo pop-up, favorites, a journey timeline, a little love-chat, and PWA install support.

## Features
- Login page with *Remember me* and log out button
- Gallery with 3 photos across (mobile friendly), upload with **date + description**, favorites, search, filters
- Glassmorphism photo pop-up, swipe between photos
- "Our Journey" timeline view
- Chibi characters everywhere + tiny chibi pop on hover/tap
- Random couple conversation under the gallery (click to continue)
- Installable app (PWA)

## Run on your computer (localhost)
Needs PHP 7.4+ (XAMPP is fine). No database setup: it uses a SQLite file automatically.

```bash
cp config.example.php config.php     # then edit config.php if you like
php -S localhost:8000
```
Open http://localhost:8000/login.html — default login: **lalove / kiarah** (change it in `config.php` before the first run).

## Deploy to InfinityFree
1. Copy `config.example.php` to `config.php`, set `DB_DRIVER` to `'mysql'` and fill in `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS` from your InfinityFree *MySQL Databases* page.
2. Upload everything (including `config.php`, but **never commit it**) into `htdocs/`.
3. Visit `/login.html`. Tables are created automatically on first visit.

## Notes
- `config.php`, `uploads/` photos and `data/` are git-ignored on purpose (password + private photos).
- Photos are served only after login through `api.php`.
- Optional custom background: put `tulips.jpg` into `assets/bg/`.
