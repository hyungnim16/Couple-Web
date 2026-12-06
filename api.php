<?php
ob_start();   // swallow any stray output (e.g. a hidden character at the top of config.php) so replies stay valid JSON
function __api_die(string $msg): void {
    while (ob_get_level()) ob_end_clean();
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => $msg]);
    exit;
}
set_exception_handler(function ($e) { __api_die('Server error in ' . basename($e->getFile()) . ' line ' . $e->getLine() . '. Open db_test.php for help.'); });
register_shutdown_function(function () {
    $e = error_get_last();
    if ($e && in_array($e['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) {
        __api_die('Server error in ' . basename($e['file']) . ' line ' . $e['line'] . '. Check config.php for a typo (quotes!).');
    }
});
try {
    require __DIR__ . '/config.php';
} catch (Throwable $e) {
    __api_die('config.php has a typo near line ' . $e->getLine() . ' (check the quotes around your password).');
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

/* ---------- Helpers ---------- */
function json($data, int $code = 200): void {
    while (ob_get_level()) ob_end_clean();
    http_response_code($code);
    echo json_encode($data);
    exit;
}
function fail(string $msg, int $code = 400): void {
    json(['error' => $msg], $code);
}
function body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) return [];
    $d = json_decode($raw, true);
    return is_array($d) ? $d : [];
}
function db(): PDO {
    static $pdo = null;
    if ($pdo !== null) return $pdo;
    $opts = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ];
    if (DB_MODE === 'sqlite') {
        $dir = dirname(SQLITE_FILE);
        if (!is_dir($dir)) @mkdir($dir, 0755, true);
        $pdo = new PDO('sqlite:' . SQLITE_FILE, null, null, $opts);
        $pdo->exec('PRAGMA foreign_keys = ON');
    } else {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $opts + [
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_TIMEOUT => 10,
        ]);
    }
    return $pdo;
}
function ensure_schema(): void {
    if (DB_MODE === 'sqlite') {
        db()->exec('CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT DEFAULT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )');
        db()->exec('CREATE TABLE IF NOT EXISTS memories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            image_path TEXT NOT NULL,
            image_url TEXT NOT NULL,
            title TEXT DEFAULT NULL,
            description TEXT DEFAULT NULL,
            memory_date TEXT NOT NULL,
            is_favorite INTEGER NOT NULL DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )');
        db()->exec('CREATE INDEX IF NOT EXISTS idx_memories_user ON memories(user_id)');
    } else {
        db()->exec('CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(190) UNIQUE NOT NULL,
            email VARCHAR(190) DEFAULT NULL,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
        db()->exec('CREATE TABLE IF NOT EXISTS memories (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            image_path VARCHAR(255) NOT NULL,
            image_url VARCHAR(255) NOT NULL,
            title VARCHAR(200) DEFAULT NULL,
            description TEXT DEFAULT NULL,
            memory_date DATE NOT NULL,
            is_favorite TINYINT(1) NOT NULL DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_memories_user (user_id),
            INDEX idx_memories_date (memory_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    }
}
function seed_account(): void {
    try {
        $n = (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn();
    } catch (Throwable $e) {            // tables not there yet -> create them
        ensure_schema();
        $n = (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn();
    }
    if ($n > 0) return;
    $hash = password_hash(INITIAL_PASSWORD, PASSWORD_BCRYPT);
    $stmt = db()->prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)');
    $stmt->execute([INITIAL_USERNAME, INITIAL_EMAIL ?: null, $hash]);
}
function csrf(): string {
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
    return $_SESSION['csrf'];
}
function require_csrf(): void {
    $t = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!$t || !hash_equals((string)($_SESSION['csrf'] ?? ''), $t)) fail('Please refresh the page and try again.', 403);
}
function current_user(): ?array {
    if (empty($_SESSION['user_id'])) return null;
    $stmt = db()->prepare('SELECT * FROM users WHERE id = ?');
    $stmt->execute([(int)$_SESSION['user_id']]);
    $u = $stmt->fetch();
    return $u ?: null;
}
function require_auth(): array {
    $u = current_user();
    if (!$u) fail('Not authenticated.', 401);
    return $u;
}
function img_url(string $file, bool $thumb = false): string {
    return 'api.php?img=' . rawurlencode($file) . ($thumb ? '&t=1' : '');
}
function memory_row(array $r): array {
    $file = basename((string)$r['image_path']);
    return [
        'id' => (int)$r['id'],
        'imageUrl' => img_url($file),
        'thumbUrl' => img_url($file, true),
        'title' => $r['title'],
        'description' => $r['description'],
        'memoryDate' => $r['memory_date'],
        'isFavorite' => (int)$r['is_favorite'],
        'createdAt' => $r['created_at'],
    ];
}
function valid_date($s): ?string {
    if (!$s || !is_string($s)) return null;
    $d = DateTime::createFromFormat('Y-m-d', $s);
    if (!$d || $d->format('Y-m-d') !== $s) return null;
    return $s;
}
function today(): string { return (new DateTime())->format('Y-m-d'); }
function clip(string $s, int $max): string {
    $s = trim($s);
    return function_exists('mb_substr') ? mb_substr($s, 0, $max) : substr($s, 0, $max);
}

/* ---------- Thumbnails (needs the GD extension; skipped if missing) ---------- */
function thumb_path(string $file): string {
    return UPLOAD_DIR . '/thumbs/' . pathinfo($file, PATHINFO_FILENAME) . '.jpg';
}
function make_thumb(string $file, int $max = 720): ?string {
    $src = UPLOAD_DIR . '/' . $file;
    $dst = thumb_path($file);
    if (is_file($dst)) return $dst;
    if (!is_file($src) || !function_exists('imagecreatetruecolor')) return null;
    $info = @getimagesize($src);
    if (!$info || ($info[0] * $info[1]) > 40000000) return null;
    $mk = ['image/jpeg' => 'imagecreatefromjpeg', 'image/png' => 'imagecreatefrompng', 'image/webp' => 'imagecreatefromwebp'][$info['mime']] ?? null;
    if (!$mk || !function_exists($mk)) return null;
    $im = @$mk($src);
    if (!$im) return null;
    [$w, $h] = $info;
    $s = min(1, $max / max($w, $h));
    $nw = max(1, (int)round($w * $s));
    $nh = max(1, (int)round($h * $s));
    $out = imagecreatetruecolor($nw, $nh);
    imagefill($out, 0, 0, imagecolorallocate($out, 255, 255, 255));
    imagecopyresampled($out, $im, 0, 0, 0, 0, $nw, $nh, $w, $h);
    if (!is_dir(dirname($dst))) @mkdir(dirname($dst), 0755, true);
    $ok = @imagejpeg($out, $dst, 82);
    imagedestroy($im);
    imagedestroy($out);
    return $ok ? $dst : null;
}

/* ---------- Seed + route ---------- */
try {
    seed_account();
} catch (Throwable $e) {
    $why = IS_LOCAL ? ' (' . $e->getMessage() . ')' : '';
    fail('The database is not ready. Check config.php.' . $why, 500);
}

// Resolve the route. ?p=... is used so the site works even without mod_rewrite.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
if (isset($_GET['p'])) {
    $p = (string)$_GET['p'];
    $qpos = strpos($p, '?');
    if ($qpos !== false) {
        parse_str(substr($p, $qpos + 1), $_GET);
        $p = substr($p, 0, $qpos);
    }
    $path = $p;
}
if ($path === '') $path = '/';
if ($path[0] !== '/') $path = '/' . $path;
$method = $_SERVER['REQUEST_METHOD'];

// Image serving: api.php?img=file[&t=1]  (login required)
if ($method === 'GET' && isset($_GET['img'])) {
    require_auth();
    session_write_close();
    $file = basename((string)$_GET['img']);
    $full = UPLOAD_DIR . '/' . $file;
    if (!is_file($full)) { http_response_code(404); exit; }
    $types = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
    if (!empty($_GET['t'])) {
        $th = make_thumb($file);
        if ($th) { $full = $th; $file = 'x.jpg'; }
    }
    $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
    while (ob_get_level()) ob_end_clean();
    header_remove('Content-Type');
    header('Content-Type: ' . ($types[$ext] ?? 'application/octet-stream'));
    header('Cache-Control: private, max-age=31536000, immutable');
    header('Content-Length: ' . filesize($full));
    readfile($full);
    exit;
}

// GET /api/csrf
if ($method === 'GET' && preg_match('#^/api/csrf/?$#', $path)) {
    json(['token' => csrf()]);
}

// GET /api/me
if ($method === 'GET' && preg_match('#^/api/me/?$#', $path)) {
    $u = current_user();
    if (!$u) fail('Not authenticated.', 401);
    json(['user' => ['id' => (int)$u['id'], 'username' => $u['username']], 'csrf' => csrf()]);
}

// POST /api/login
if ($method === 'POST' && preg_match('#^/api/login/?$#', $path)) {
    require_csrf();
    $b = body();
    $username = trim((string)($b['username'] ?? ''));
    $password = (string)($b['password'] ?? '');
    $remember = !empty($b['remember']);
    if ($username === '' || $password === '') fail('Please enter your username and password.');

    $fails = (int)($_SESSION['fails'] ?? 0);
    if ($fails >= 5) sleep(min($fails - 3, 5));   // gentle brute-force slowdown

    $stmt = db()->prepare('SELECT * FROM users WHERE username = ?');
    $stmt->execute([$username]);
    $u = $stmt->fetch();
    if (!$u || !password_verify($password, $u['password_hash'])) {
        $_SESSION['fails'] = $fails + 1;
        fail('Incorrect username or password.', 401);
    }
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)$u['id'];
    $_SESSION['csrf'] = bin2hex(random_bytes(24));
    $_SESSION['fails'] = 0;
    if ($remember) {   // keep the login cookie for 30 days
        $p = session_get_cookie_params();
        setcookie(session_name(), session_id(), [
            'expires' => time() + 60 * 60 * 24 * REMEMBER_DAYS,
            'path' => '/', 'secure' => $p['secure'], 'httponly' => true, 'samesite' => 'Lax',
        ]);
    }
    json(['ok' => true, 'csrf' => $_SESSION['csrf']]);
}

// POST /api/logout
if ($method === 'POST' && preg_match('#^/api/logout/?$#', $path)) {
    require_csrf();
    $_SESSION = [];
    $p = session_get_cookie_params();
    setcookie(session_name(), '', [
        'expires' => time() - 3600, 'path' => $p['path'] ?: '/', 'secure' => $p['secure'], 'httponly' => true, 'samesite' => 'Lax',
    ]);
    session_destroy();
    json(['ok' => true]);
}

// GET /api/memories
if ($method === 'GET' && preg_match('#^/api/memories/?$#', $path)) {
    $u = require_auth();
    $stmt = db()->prepare('SELECT * FROM memories WHERE user_id = ? ORDER BY memory_date DESC, id DESC');
    $stmt->execute([(int)$u['id']]);
    json(['memories' => array_map('memory_row', $stmt->fetchAll())]);
}

// POST /api/memories  (multipart: photos[] + description + memory_date)
if ($method === 'POST' && preg_match('#^/api/memories/?$#', $path)) {
    $u = require_auth();
    require_csrf();

    $files = $_FILES['photos'] ?? null;
    if (!$files || empty($files['name'])) fail('No photo received. It may be bigger than the server allows.');
    if (!is_array($files['name'])) {
        $files = ['name' => [$files['name']], 'tmp_name' => [$files['tmp_name']], 'error' => [$files['error']], 'size' => [$files['size']]];
    }

    $maxBytes = MAX_UPLOAD_MB * 1024 * 1024;
    $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    $memoryDate = valid_date($_POST['memory_date'] ?? '') ?: today();
    $title = clip((string)($_POST['title'] ?? ''), 200) ?: null;
    $desc = clip((string)($_POST['description'] ?? ''), 2000) ?: null;

    if (!is_dir(UPLOAD_DIR)) @mkdir(UPLOAD_DIR, 0755, true);

    $insert = db()->prepare('INSERT INTO memories (user_id, image_path, image_url, title, description, memory_date) VALUES (?, ?, ?, ?, ?, ?)');
    $created = [];
    $saved = [];
    $lastError = '';
    foreach ($files['name'] as $i => $name) {
        $err = $files['error'][$i] ?? UPLOAD_ERR_NO_FILE;
        if ($err !== UPLOAD_ERR_OK) {
            $map = [
                UPLOAD_ERR_INI_SIZE => 'that photo is larger than the server upload limit',
                UPLOAD_ERR_FORM_SIZE => 'that photo is larger than the form limit',
                UPLOAD_ERR_PARTIAL => 'the upload was interrupted',
                UPLOAD_ERR_NO_FILE => 'no file was received',
                UPLOAD_ERR_CANT_WRITE => 'the server could not write the file',
            ];
            $lastError = $map[$err] ?? 'the upload failed';
            continue;
        }
        $tmp = $files['tmp_name'][$i];
        if ($files['size'][$i] > $maxBytes) fail('Photo too large (max ' . MAX_UPLOAD_MB . ' MB).');
        $info = @getimagesize($tmp);
        $mime = $info['mime'] ?? '';
        if (!isset($allowed[$mime])) fail('Only JPG, PNG and WebP photos are allowed.');

        $fname = date('Ymd_His') . '_' . bin2hex(random_bytes(6)) . '.' . $allowed[$mime];
        if (!move_uploaded_file($tmp, UPLOAD_DIR . '/' . $fname)) fail('Could not store the photo on the server.', 500);
        try {
            $insert->execute([(int)$u['id'], $fname, img_url($fname), $title, $desc, $memoryDate]);
        } catch (Throwable $e) {
            @unlink(UPLOAD_DIR . '/' . $fname);
            fail('Could not save the photo.', 500);
        }
        $saved[] = $fname;
        make_thumb($fname);
        $created[] = ['id' => (int)db()->lastInsertId(), 'imageUrl' => img_url($fname)];
    }
    if (!$created) fail($lastError ? ('No photo was uploaded: ' . $lastError . '.') : 'No valid photo was uploaded.');
    json(['ok' => true, 'memories' => $created], 201);
}

// PUT /api/memories/:id  (edit description / date)
if ($method === 'PUT' && preg_match('#^/api/memories/(\d+)/?$#', $path, $m)) {
    $u = require_auth();
    require_csrf();
    $id = (int)$m[1];
    $stmt = db()->prepare('SELECT * FROM memories WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, (int)$u['id']]);
    $row = $stmt->fetch();
    if (!$row) fail('Photo not found.', 404);

    $b = body();
    $title = array_key_exists('title', $b) ? (clip((string)$b['title'], 200) ?: null) : $row['title'];
    $desc = array_key_exists('description', $b) ? (clip((string)$b['description'], 2000) ?: null) : $row['description'];
    $date = array_key_exists('memory_date', $b) ? (valid_date($b['memory_date']) ?: $row['memory_date']) : $row['memory_date'];

    $stmt = db()->prepare('UPDATE memories SET title = ?, description = ?, memory_date = ? WHERE id = ? AND user_id = ?');
    $stmt->execute([$title, $desc, $date, $id, (int)$u['id']]);
    json(['ok' => true]);
}

// PATCH /api/memories/:id/favorite  (toggle)
if ($method === 'PATCH' && preg_match('#^/api/memories/(\d+)/favorite/?$#', $path, $m)) {
    $u = require_auth();
    require_csrf();
    $id = (int)$m[1];
    $stmt = db()->prepare('SELECT is_favorite FROM memories WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, (int)$u['id']]);
    $row = $stmt->fetch();
    if (!$row) fail('Photo not found.', 404);
    $next = $row['is_favorite'] ? 0 : 1;
    $stmt = db()->prepare('UPDATE memories SET is_favorite = ? WHERE id = ? AND user_id = ?');
    $stmt->execute([$next, $id, (int)$u['id']]);
    json(['ok' => true, 'isFavorite' => (bool)$next]);
}

// DELETE /api/memories/:id
if ($method === 'DELETE' && preg_match('#^/api/memories/(\d+)/?$#', $path, $m)) {
    $u = require_auth();
    require_csrf();
    $id = (int)$m[1];
    $stmt = db()->prepare('SELECT image_path FROM memories WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, (int)$u['id']]);
    $row = $stmt->fetch();
    if (!$row) fail('Photo not found.', 404);
    $stmt = db()->prepare('DELETE FROM memories WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, (int)$u['id']]);
    $file = basename($row['image_path']);
    @unlink(UPLOAD_DIR . '/' . $file);
    @unlink(thumb_path($file));
    json(['ok' => true]);
}

fail('Not found.', 404);
