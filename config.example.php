<?php
// ================= Angelo and Kiarah : config =================
//
//  ONLINE BUILD: uses your InfinityFree MySQL database (tables are created automatically).
//                SQLite file (data/memories.sqlite) and creates it for you.
//  Just put your real database password in DB_PASS below.
//
// You can force a mode by changing DB_DRIVER to 'sqlite' or 'mysql'.
define('DB_DRIVER', 'auto');

// ---- MySQL (InfinityFree) ----
define('DB_HOST', 'sql112.infinityfree.com');
define('DB_NAME', 'if0_43551247_kiarah');
define('DB_USER', 'if0_43551247');
define('DB_PASS', 'YOUR_DB_PASSWORD_HERE'); // <-- put your DB password here (online only)

// ---- Login account (created automatically on first run) ----
define('INITIAL_USERNAME', 'lalove');
define('INITIAL_PASSWORD', 'kiarah');
define('INITIAL_EMAIL', '');

// ---- Storage ----
define('UPLOAD_DIR', __DIR__ . '/uploads');
define('MAX_UPLOAD_MB', 15);
define('SQLITE_FILE', __DIR__ . '/data/memories.sqlite'); // unused online

// ---- Detect where we are running ----
$__host = strtolower((string)($_SERVER['SERVER_NAME'] ?? 'localhost'));
$__local = PHP_SAPI === 'cli-server'
    || in_array($__host, ['localhost', '127.0.0.1', '::1', '[::1]'], true)
    || substr($__host, -6) === '.local';
define('DB_MODE', DB_DRIVER === 'auto' ? ($__local ? 'sqlite' : 'mysql') : DB_DRIVER);
define('IS_LOCAL', $__local);

// ---- Sessions (must be set before session_start) ----
$__https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
define('REMEMBER_DAYS', 30);
ini_set('session.gc_maxlifetime', 60 * 60 * 24 * REMEMBER_DAYS);
session_set_cookie_params([
    'lifetime' => 0,            // browser-session cookie unless "Remember me" is ticked
    'path'     => '/',
    'secure'   => $__https,
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();
