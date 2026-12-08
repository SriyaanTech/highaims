<?php
/* =========================================================
   HATC website API (PHP 7.4+)
   Every request to /api/... arrives here (see public_html/.htaccess).
   ========================================================= */
define('HATC_API', true);
date_default_timezone_set('Asia/Kolkata');

require __DIR__ . '/lib/core.php';
require __DIR__ . '/lib/images.php';
require __DIR__ . '/lib/mailer.php';

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('X-Frame-Options: DENY');

$cfgFile = __DIR__ . '/config.php';
$debug = is_file($cfgFile) ? (bool)((require $cfgFile)['debug'] ?? false) : false;
ini_set('display_errors', $debug ? '1' : '0');
error_reporting(E_ALL);

/* ---------- Tiny router ---------- */
$routes = [];
function route($method, $pattern, callable $fn)
{
    global $routes;
    $routes[] = [$method, '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $pattern) . '$#', $fn];
}

/* =========================================================
   AUTH
   ========================================================= */
function current_admin()
{
    start_session();
    if (empty($_SESSION['admin_id'])) return null;
    if (time() - (int)($_SESSION['seen'] ?? 0) > 8 * 3600) { $_SESSION = []; return null; }
    $_SESSION['seen'] = time();
    $a = q_one('SELECT id, username, must_change_password FROM admins WHERE id = ?', [$_SESSION['admin_id']]);
    if (!$a) { $_SESSION = []; return null; }
    $a['id'] = (int)$a['id'];
    $a['must_change_password'] = (bool)$a['must_change_password'];
    return $a;
}
function require_admin()
{
    $a = current_admin();
    if (!$a) throw new UserError('Please log in.', 401);
    return $a;
}
function require_ready_admin()
{
    $a = require_admin();
    if ($a['must_change_password']) throw new UserError('Please change the default password first.', 403, ['mustChangePassword' => true]);
    return $a;
}

route('POST', '/auth/login', function () {
    $ip = client_ip();
    $fails = (int)q_val('SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND attempted_at > ?', [$ip, date('Y-m-d H:i:s', time() - 900)]);
    if ($fails >= 5) throw new UserError('Too many failed attempts. Please wait 15 minutes and try again.', 429);

    $user = trim(input('username'));
    $pass = input('password');
    if ($user === '' || $pass === '') throw new UserError('Enter your username and password.');
    $a = q_one('SELECT * FROM admins WHERE username = ?', [$user]);
    if (!$a || !password_verify($pass, $a['password_hash'])) {
        q('INSERT INTO login_attempts (ip, attempted_at) VALUES (?, ?)', [$ip, now()]);
        usleep(400000);
        throw new UserError('Wrong username or password.', 401);
    }
    q('DELETE FROM login_attempts WHERE ip = ?', [$ip]);
    if (password_needs_rehash($a['password_hash'], PASSWORD_DEFAULT)) {
        q('UPDATE admins SET password_hash = ? WHERE id = ?', [password_hash($pass, PASSWORD_DEFAULT), $a['id']]);
    }
    start_session();
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int)$a['id'];
    $_SESSION['seen'] = time();
    json_out(['admin' => ['id' => (int)$a['id'], 'username' => $a['username'], 'must_change_password' => (bool)$a['must_change_password']]]);
});

route('POST', '/auth/logout', function () {
    start_session();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $p['path'], 'secure' => $p['secure'], 'httponly' => true, 'samesite' => 'Strict']);
    }
    session_destroy();
    json_out(['ok' => true]);
});

route('GET', '/auth/me', function () {
    json_out(['admin' => require_admin()]);
});

route('POST', '/auth/password', function () {
    $a = require_admin();
    $cur = input('current');
    $next = input('next');
    if (strlen($next) < 8) throw new UserError('New password must be at least 8 characters.');
    if ($next === 'Admin@12345') throw new UserError('Please choose a password different from the default one.');
    $hash = q_val('SELECT password_hash FROM admins WHERE id = ?', [$a['id']]);
    if (!$hash || !password_verify($cur, $hash)) throw new UserError('Current password is wrong.');
    q('UPDATE admins SET password_hash = ?, must_change_password = 0 WHERE id = ?', [password_hash($next, PASSWORD_DEFAULT), $a['id']]);
    session_regenerate_id(true);
    json_out(['ok' => true]);
});

/* =========================================================
   PUBLIC
   ========================================================= */
route('GET', '/students', function () {
    $where = ['photo IS NOT NULL'];
    $args = [];
    if (qs('home') === '1') $where[] = 'show_home = 1';
    $course = qs('course');
    if (isset(COURSES[$course])) { $where[] = 'course = ?'; $args[] = $course; }
    $search = substr(trim(qs('q')), 0, 80);
    if ($search !== '') { $where[] = 'name LIKE ?'; $args[] = '%' . $search . '%'; }
    $w = ' WHERE ' . implode(' AND ', $where);
    $per = min(max((int)qs('limit', '24'), 1), 48);
    $page = max((int)qs('page', '1'), 1);
    $total = (int)q_val("SELECT COUNT(*) FROM students$w", $args);
    $rows = q_all("SELECT id, name, course, centre, passed_on, photo, quote FROM students$w ORDER BY created_at DESC, id DESC LIMIT $per OFFSET " . (($page - 1) * $per), $args);
    json_out(['students' => array_map('student_dto', $rows), 'total' => $total, 'page' => $page, 'pages' => max(1, (int)ceil($total / $per))]);
});

route('POST', '/enquiries', function () {
    if (input('website') !== '') { json_out(['ok' => true, 'message' => 'Thank you! We will call you shortly.']); return; } // honeypot

    $ip = client_ip();
    $recent = (int)q_val('SELECT COUNT(*) FROM enquiries WHERE ip = ? AND created_at > ?', [$ip, date('Y-m-d H:i:s', time() - 3600)]);
    if ($recent >= 5) { json_out(['ok' => false, 'message' => 'Too many enquiries from your connection. Please call us instead.'], 429); return; }

    $source = input('source') === 'hero' ? 'hero' : 'contact';
    $name = trim(input('name'));
    $phone = trim(input('phone'));
    $email = trim(input('email'));
    $course = input('course');
    $centre = in_array(input('centre'), MMD_CENTRES, true) ? input('centre') : null;
    $mode = in_array(input('mode'), ['Online', 'In person'], true) ? input('mode') : null;
    $message = str_cut(trim(input('message')), 2000);

    $errors = [];
    if ($name === '' || str_len($name) > 120) $errors['name'] = 'Enter your name.';
    if (!preg_match('/^[0-9+\s-]{10,20}$/', $phone)) $errors['phone'] = 'Enter a valid phone number.';
    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Enter a valid email.';
    if (!isset(COURSES[$course])) $errors['course'] = 'Choose a course.';
    if ($errors) { json_out(['ok' => false, 'message' => 'Please check the highlighted fields.', 'errors' => $errors], 422); return; }

    q('INSERT INTO enquiries (source, name, phone, email, course, centre, mode, message, ip, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [$source, $name, $phone, $email ?: null, $course, $centre, $mode, $message ?: null, $ip, now()]);

    $first = explode(' ', $name)[0];
    json_out(['ok' => true, 'message' => "Thank you, $first! Our team will call you shortly about " . COURSES[$course] . '.']);

    // Send the email after the visitor already has their answer
    if (function_exists('litespeed_finish_request')) litespeed_finish_request();
    elseif (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    notify_enquiry(['source' => $source, 'name' => $name, 'phone' => $phone, 'email' => $email, 'course' => COURSES[$course], 'centre' => $centre, 'mode' => $mode, 'message' => $message]);
});

function post_summary(array $p)
{
    return ['id' => (int)$p['id'], 'title' => $p['title'], 'slug' => $p['slug'], 'excerpt' => $p['excerpt'], 'cover' => file_url($p['cover'], 'blog'), 'published_at' => $p['published_at']];
}

route('GET', '/posts', function () {
    $per = min(max((int)qs('limit', '9'), 1), 30);
    $page = max((int)qs('page', '1'), 1);
    $total = (int)q_val("SELECT COUNT(*) FROM posts WHERE status = 'published'");
    $rows = q_all("SELECT id, title, slug, excerpt, cover, published_at FROM posts WHERE status = 'published' ORDER BY published_at DESC, id DESC LIMIT $per OFFSET " . (($page - 1) * $per));
    json_out(['posts' => array_map('post_summary', $rows), 'total' => $total, 'page' => $page, 'pages' => max(1, (int)ceil($total / $per))]);
});

route('GET', '/posts/{slug}', function ($p) {
    $post = q_one("SELECT * FROM posts WHERE slug = ? AND status = 'published'", [urldecode($p['slug'])]);
    if (!$post) throw new UserError('Post not found.', 404);
    $more = q_all("SELECT id, title, slug, excerpt, cover, published_at FROM posts WHERE status = 'published' AND id <> ? ORDER BY published_at DESC LIMIT 3", [$post['id']]);
    json_out(['post' => post_summary($post) + ['content' => $post['content'], 'updated_at' => $post['updated_at']], 'more' => array_map('post_summary', $more)]);
});

/* Quick setup check: open /api/health in the browser after uploading */
route('GET', '/health', function () {
    $db = false;
    try { q_val('SELECT COUNT(*) FROM admins'); $db = true; } catch (Exception $e) { $db = false; }
    json_out([
        'ok' => $db,
        'database' => $db,
        'image_tools' => function_exists('imagecreatefromstring'),
        'email_alerts' => mail_enabled(),
        'uploads_writable' => is_writable(UPLOAD_ROOT . '/students') && is_writable(UPLOAD_ROOT . '/blog'),
        'upload_limit' => ini_get('upload_max_filesize'),
    ]);
});

/* =========================================================
   ADMIN: dashboard
   ========================================================= */
route('GET', '/admin/stats', function () {
    require_ready_admin();
    $latestEnq = q_all('SELECT id, source, name, phone, course, is_read, created_at FROM enquiries ORDER BY created_at DESC, id DESC LIMIT 6');
    foreach ($latestEnq as &$r) { $r['id'] = (int)$r['id']; $r['is_read'] = (bool)$r['is_read']; }
    json_out([
        'students' => (int)q_val('SELECT COUNT(*) FROM students'),
        'onHome' => (int)q_val('SELECT COUNT(*) FROM students WHERE show_home = 1'),
        'enquiries' => (int)q_val('SELECT COUNT(*) FROM enquiries'),
        'unread' => (int)q_val('SELECT COUNT(*) FROM enquiries WHERE is_read = 0'),
        'posts' => (int)q_val("SELECT COUNT(*) FROM posts WHERE status = 'published'"),
        'latestEnquiries' => $latestEnq,
        'latestStudents' => array_map('student_dto', q_all('SELECT * FROM students WHERE photo IS NOT NULL ORDER BY created_at DESC, id DESC LIMIT 8')),
    ]);
});

/* =========================================================
   ADMIN: passed students (images)
   ========================================================= */
route('GET', '/admin/students', function () {
    require_ready_admin();
    $h = qs('home');
    $w = $h === '1' ? ' WHERE show_home = 1' : ($h === '0' ? ' WHERE show_home = 0' : '');
    json_out(['students' => array_map('student_dto', q_all("SELECT * FROM students$w ORDER BY created_at DESC, id DESC"))]);
});

route('GET', '/admin/students/{id}', function ($p) {
    require_ready_admin();
    $s = q_one('SELECT * FROM students WHERE id = ?', [(int)$p['id']]);
    if (!$s) throw new UserError('Not found.', 404);
    json_out(['student' => student_dto($s)]);
});

route('POST', '/admin/students', function () {
    require_ready_admin();
    $files = uploaded_files('photos');
    if (!$files) $files = uploaded_files('photo');
    if (!$files) throw new UserError('Choose at least one image. (If you did, the file may be bigger than the server allows: ' . ini_get('upload_max_filesize') . '.)');
    $showHome = input('show_home', '1') === '0' ? 0 : 1;
    $saved = []; $skipped = [];
    foreach (array_slice($files, 0, 20) as $f) {
        try { $saved[] = save_uploaded_image($f, 'students', 1400, 1800); }
        catch (UserError $e) { $skipped[] = $f['name']; if (count($files) === 1) throw $e; }
    }
    if (!$saved) throw new UserError('None of the files are valid images (JPG, PNG or WEBP).');
    foreach ($saved as $photo) q('INSERT INTO students (photo, show_home, created_at) VALUES (?, ?, ?)', [$photo, $showHome, now()]);
    json_out(['added' => count($saved), 'skipped' => $skipped], 201);
});

route('PUT', '/admin/students/{id}', function ($p) {
    require_ready_admin();
    $s = q_one('SELECT * FROM students WHERE id = ?', [(int)$p['id']]);
    if (!$s) throw new UserError('Not found.', 404);
    $files = uploaded_files('photo');
    $photo = $files ? save_uploaded_image($files[0], 'students', 1400, 1800) : $s['photo'];
    $sh = input('show_home', '');
    $showHome = $sh === '' ? (int)$s['show_home'] : ($sh === '1' ? 1 : 0);
    q('UPDATE students SET photo = ?, show_home = ? WHERE id = ?', [$photo, $showHome, $s['id']]);
    if ($s['photo'] && $s['photo'] !== $photo) delete_upload($s['photo'], 'students');
    json_out(['ok' => true]);
});

route('PATCH', '/admin/students/{id}/home', function ($p) {
    require_ready_admin();
    $id = (int)$p['id'];
    if (!q('UPDATE students SET show_home = 1 - show_home WHERE id = ?', [$id])->rowCount()) throw new UserError('Not found.', 404);
    json_out(['show_home' => (bool)q_val('SELECT show_home FROM students WHERE id = ?', [$id])]);
});

route('DELETE', '/admin/students/{id}', function ($p) {
    require_ready_admin();
    $s = q_one('SELECT photo FROM students WHERE id = ?', [(int)$p['id']]);
    if (!$s) throw new UserError('Not found.', 404);
    q('DELETE FROM students WHERE id = ?', [(int)$p['id']]);
    delete_upload($s['photo'], 'students');
    json_out(['ok' => true]);
});

/* =========================================================
   ADMIN: enquiries
   ========================================================= */
function enquiry_filter()
{
    $w = []; $a = [];
    if (in_array(qs('source'), ['hero', 'contact'], true)) { $w[] = 'source = ?'; $a[] = qs('source'); }
    if (qs('status') === 'unread') $w[] = 'is_read = 0';
    if (qs('status') === 'read') $w[] = 'is_read = 1';
    $s = trim(qs('q'));
    if ($s !== '') { $w[] = '(name LIKE ? OR phone LIKE ? OR email LIKE ?)'; array_push($a, "%$s%", "%$s%", "%$s%"); }
    return [$w ? ' WHERE ' . implode(' AND ', $w) : '', $a];
}

route('GET', '/admin/enquiries/export.csv', function () {
    require_ready_admin();
    list($w, $a) = enquiry_filter();
    $rows = q_all("SELECT * FROM enquiries$w ORDER BY created_at DESC", $a);
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="enquiries-' . date('Y-m-d') . '.csv"');
    $out = fopen('php://output', 'w');
    fwrite($out, "\xEF\xBB\xBF");
    fputcsv($out, ['Date', 'Form', 'Name', 'Phone', 'Email', 'Course', 'MMD centre', 'Mode', 'Message', 'Status']);
    foreach ($rows as $r) {
        $line = [$r['created_at'], $r['source'], $r['name'], $r['phone'], $r['email'], course_name($r['course']), $r['centre'], $r['mode'], $r['message'], $r['is_read'] ? 'Read' : 'New'];
        $line = array_map(function ($v) { $v = (string)$v; return preg_match('/^[=+\-@]/', $v) ? "'" . $v : $v; }, $line);
        fputcsv($out, $line);
    }
    fclose($out);
});

route('GET', '/admin/enquiries', function () {
    require_ready_admin();
    list($w, $a) = enquiry_filter();
    $per = 30;
    $page = max((int)qs('page', '1'), 1);
    $total = (int)q_val("SELECT COUNT(*) FROM enquiries$w", $a);
    $rows = q_all("SELECT * FROM enquiries$w ORDER BY created_at DESC, id DESC LIMIT $per OFFSET " . (($page - 1) * $per), $a);
    $out = [];
    foreach ($rows as $r) {
        unset($r['ip']);
        $r['id'] = (int)$r['id'];
        $r['is_read'] = (bool)$r['is_read'];
        $r['course_name'] = course_name($r['course']);
        $out[] = $r;
    }
    json_out(['enquiries' => $out, 'total' => $total, 'page' => $page, 'pages' => max(1, (int)ceil($total / $per))]);
});

route('POST', '/admin/enquiries/read-all', function () {
    require_ready_admin();
    q('UPDATE enquiries SET is_read = 1 WHERE is_read = 0');
    json_out(['ok' => true]);
});

route('PATCH', '/admin/enquiries/{id}', function ($p) {
    require_ready_admin();
    $b = body();
    q('UPDATE enquiries SET is_read = ? WHERE id = ?', [!empty($b['is_read']) ? 1 : 0, (int)$p['id']]);
    json_out(['ok' => true]);
});

route('DELETE', '/admin/enquiries/{id}', function ($p) {
    require_ready_admin();
    q('DELETE FROM enquiries WHERE id = ?', [(int)$p['id']]);
    json_out(['ok' => true]);
});

/* =========================================================
   ADMIN: blog
   ========================================================= */
function post_dto(array $p) { $p['id'] = (int)$p['id']; $p['cover'] = file_url($p['cover'], 'blog'); return $p; }

function unique_slug($base, $exceptId = 0)
{
    $slug = $base;
    for ($i = 2; ; $i++) {
        if (!q_one('SELECT id FROM posts WHERE slug = ? AND id <> ?', [$slug, $exceptId])) return $slug;
        $slug = substr($base . '-' . $i, 0, 220);
    }
}

function read_post_body()
{
    $title = trim(input('title'));
    $content = trim(input('content'));
    $excerpt = str_cut(trim(input('excerpt')), 400);
    $status = input('status') === 'published' ? 'published' : 'draft';
    if ($title === '' || str_len($title) > 200) throw new UserError('Enter a title (max 200 characters).');
    if ($content === '') throw new UserError('Write some content for the post.');
    $slugIn = trim(input('slug'));
    return ['title' => $title, 'content' => $content, 'excerpt' => $excerpt !== '' ? $excerpt : null, 'status' => $status, 'slugBase' => slugify($slugIn !== '' ? $slugIn : $title)];
}

route('GET', '/admin/posts', function () {
    require_ready_admin();
    $st = qs('status');
    $ok = in_array($st, ['draft', 'published'], true);
    $rows = q_all('SELECT id, title, slug, excerpt, cover, status, published_at, created_at, updated_at FROM posts' . ($ok ? ' WHERE status = ?' : '') . ' ORDER BY COALESCE(published_at, created_at) DESC, id DESC', $ok ? [$st] : []);
    json_out(['posts' => array_map('post_dto', $rows)]);
});

route('GET', '/admin/posts/{id}', function ($p) {
    require_ready_admin();
    $post = q_one('SELECT * FROM posts WHERE id = ?', [(int)$p['id']]);
    if (!$post) throw new UserError('Post not found.', 404);
    json_out(['post' => post_dto($post)]);
});

route('POST', '/admin/posts', function () {
    require_ready_admin();
    $b = read_post_body();
    $slug = unique_slug($b['slugBase']);
    $files = uploaded_files('cover');
    $cover = $files ? save_uploaded_image($files[0], 'blog', 1800, 1200) : null;
    q('INSERT INTO posts (title, slug, excerpt, content, cover, status, published_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)',
      [$b['title'], $slug, $b['excerpt'], $b['content'], $cover, $b['status'], $b['status'] === 'published' ? now() : null, now(), now()]);
    json_out(['id' => (int)db()->lastInsertId(), 'slug' => $slug], 201);
});

route('PUT', '/admin/posts/{id}', function ($p) {
    require_ready_admin();
    $post = q_one('SELECT * FROM posts WHERE id = ?', [(int)$p['id']]);
    if (!$post) throw new UserError('Post not found.', 404);
    $b = read_post_body();
    $slug = unique_slug($b['slugBase'], (int)$post['id']);
    $cover = $post['cover'];
    $files = uploaded_files('cover');
    if ($files) $cover = save_uploaded_image($files[0], 'blog', 1800, 1200);
    elseif (input('remove_cover') === '1') $cover = null;
    $publishedAt = $b['status'] === 'published' ? ($post['published_at'] ?: now()) : $post['published_at'];
    q('UPDATE posts SET title=?, slug=?, excerpt=?, content=?, cover=?, status=?, published_at=?, updated_at=? WHERE id=?',
      [$b['title'], $slug, $b['excerpt'], $b['content'], $cover, $b['status'], $publishedAt, now(), $post['id']]);
    if ($post['cover'] && $post['cover'] !== $cover) delete_upload($post['cover'], 'blog');
    json_out(['ok' => true, 'slug' => $slug]);
});

route('PATCH', '/admin/posts/{id}/status', function ($p) {
    require_ready_admin();
    $post = q_one('SELECT status, published_at FROM posts WHERE id = ?', [(int)$p['id']]);
    if (!$post) throw new UserError('Post not found.', 404);
    $status = $post['status'] === 'published' ? 'draft' : 'published';
    q('UPDATE posts SET status = ?, published_at = ?, updated_at = ? WHERE id = ?',
      [$status, $status === 'published' ? ($post['published_at'] ?: now()) : $post['published_at'], now(), (int)$p['id']]);
    json_out(['status' => $status]);
});

route('DELETE', '/admin/posts/{id}', function ($p) {
    require_ready_admin();
    $post = q_one('SELECT cover FROM posts WHERE id = ?', [(int)$p['id']]);
    if (!$post) throw new UserError('Post not found.', 404);
    q('DELETE FROM posts WHERE id = ?', [(int)$p['id']]);
    delete_upload($post['cover'], 'blog');
    json_out(['ok' => true]);
});

/* =========================================================
   DISPATCH
   ========================================================= */
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'POST' && isset($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'])) {
    $ov = strtoupper($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE']);
    if (in_array($ov, ['PUT', 'PATCH', 'DELETE'], true)) $method = $ov; // PHP only reads file uploads on POST
}
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$pos = strpos($path, '/api/');
$path = $pos === false ? '/' : substr($path, $pos + 4);
$path = '/' . trim($path, '/');

try {
    // Uploads bigger than post_max_size arrive empty: explain instead of failing silently
    if ($method !== 'GET' && empty($_POST) && empty($_FILES) && (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 0
        && stripos($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data') !== false) {
        throw new UserError('The upload is bigger than the server allows (' . ini_get('post_max_size') . '). Try fewer or smaller images.', 413);
    }
    foreach ($routes as $r) {
        if ($r[0] === $method && preg_match($r[1], $path, $m)) {
            $r[2](array_filter($m, 'is_string', ARRAY_FILTER_USE_KEY));
            exit;
        }
    }
    throw new UserError('Not found.', 404);
} catch (UserError $e) {
    json_out(['error' => $e->getMessage(), 'ok' => false, 'message' => $e->getMessage()] + $e->extra, $e->status);
} catch (Throwable $e) {
    error_log('HATC API error: ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    json_out(['error' => 'Something went wrong on the server.' . ($debug ? ' ' . $e->getMessage() : '')], 500);
}
