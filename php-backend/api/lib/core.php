<?php
/* Core helpers for the HATC API. Works on PHP 7.4 and newer. */

if (!defined('HATC_API')) { http_response_code(404); exit; }

/* ---------- Errors safe to show to the user ---------- */
class UserError extends Exception
{
    public $status;
    public $extra;
    public function __construct($message, $status = 400, array $extra = [])
    {
        parent::__construct($message);
        $this->status = $status;
        $this->extra = $extra;
    }
}

/* ---------- Config ---------- */
function config($key = null)
{
    static $cfg = null;
    if ($cfg === null) {
        $file = __DIR__ . '/../config.php';
        if (!is_file($file)) {
            throw new UserError('The website is not configured yet (api/config.php is missing).', 503);
        }
        $cfg = require $file;
    }
    return $key === null ? $cfg : (isset($cfg[$key]) ? $cfg[$key] : null);
}

/* ---------- Database ---------- */
function db()
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = config('db');
    $dsn = 'mysql:host=' . $c['host'] . ';port=' . (int)$c['port'] . ';dbname=' . $c['name'] . ';charset=utf8mb4';
    try {
        $pdo = new PDO($dsn, $c['user'], $c['password'], [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
            PDO::ATTR_STRINGIFY_FETCHES  => false,
        ]);
        $pdo->exec("SET time_zone = '+05:30'");
    } catch (PDOException $e) {
        error_log('HATC DB connect failed: ' . $e->getMessage());
        throw new UserError('Could not connect to the database. Check api/config.php.', 503);
    }
    return $pdo;
}

/** Run a query with parameters and return the statement. */
function q($sql, array $params = [])
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}
function q_all($sql, array $params = []) { return q($sql, $params)->fetchAll(); }
function q_one($sql, array $params = []) { $r = q($sql, $params)->fetch(); return $r === false ? null : $r; }
function q_val($sql, array $params = []) { return q($sql, $params)->fetchColumn(); }

/* ---------- Request / response ---------- */
function json_out($data, $status = 200)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

/** JSON body for POST/PATCH requests, or form fields for multipart. */
function body()
{
    static $b = null;
    if ($b !== null) return $b;
    $type = isset($_SERVER['CONTENT_TYPE']) ? $_SERVER['CONTENT_TYPE'] : '';
    if (stripos($type, 'application/json') !== false) {
        $raw = file_get_contents('php://input', false, null, 0, 200000);
        $b = json_decode($raw, true);
        if (!is_array($b)) $b = [];
    } else {
        $b = $_POST;
    }
    return $b;
}
function input($key, $default = '')
{
    $b = body();
    if (!isset($b[$key]) || is_array($b[$key])) return $default;
    return is_string($b[$key]) ? $b[$key] : (string)$b[$key];
}
function qs($key, $default = '')
{
    return isset($_GET[$key]) && !is_array($_GET[$key]) ? (string)$_GET[$key] : $default;
}

function client_ip()
{
    return isset($_SERVER['REMOTE_ADDR']) ? substr($_SERVER['REMOTE_ADDR'], 0, 45) : '';
}

function now() { return date('Y-m-d H:i:s'); }

/* ---------- Small string helpers (no mbstring needed) ---------- */
function str_len($s) { return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen(utf8_decode_safe($s)); }
function str_cut($s, $n) { return function_exists('mb_substr') ? mb_substr($s, 0, $n, 'UTF-8') : substr($s, 0, $n); }
function utf8_decode_safe($s) { return preg_replace('/[\x80-\xBF]/', '', $s); }
function starts_with($h, $n) { return substr($h, 0, strlen($n)) === $n; }

function slugify($text)
{
    $s = (string)$text;
    if (function_exists('iconv')) {
        $t = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s);
        if ($t !== false) $s = $t;
    }
    $s = strtolower($s);
    $s = preg_replace('/[^a-z0-9]+/', '-', $s);
    $s = trim($s, '-');
    $s = substr($s, 0, 200);
    return $s !== '' ? $s : 'post';
}

/* ---------- Sessions (admin login) ---------- */
function start_session()
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');
    session_name('hatc_admin');
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => $secure,
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', '28800');
    // Keep login sessions in a private folder next to public_html (works with open_basedir)
    $dir = dirname(__DIR__, 3) . '/hatc_sessions';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    if (is_dir($dir) && is_writable($dir)) {
        session_save_path($dir);
        ini_set('session.gc_probability', '1');
        ini_set('session.gc_divisor', '100');
    }
    session_start();
}

/* ---------- Data ---------- */
const COURSES = [
    'preparing-meo-class-1'   => 'MEO Class 1 Preparation',
    'preparing-meo-class-2'   => 'MEO Class 2 Preparation',
    'preparing-meo-class-4'   => 'MEO Class 4 Preparation',
    'eto-coaching-classes'    => 'ETO Coaching Classes',
    'uk-preparatory-coaching' => 'UK Preparatory Coaching',
];
const MMD_CENTRES = ['Mumbai', 'Noida', 'Chennai', 'Kochi', 'Kolkata', 'Delhi'];

function course_name($slug) { return isset(COURSES[$slug]) ? COURSES[$slug] : (string)$slug; }

/* ---------- URLs for stored images ---------- */
function file_url($file, $folder)
{
    if (!$file) return null;
    if (preg_match('#^https://#', $file)) return $file;
    return '/uploads/' . $folder . '/' . rawurlencode($file);
}
function student_dto(array $s)
{
    $out = [
        'id'        => (int)$s['id'],
        'name'      => $s['name'],
        'course'    => $s['course'],
        'centre'    => $s['centre'],
        'passed_on' => $s['passed_on'],
        'photo'     => file_url($s['photo'], 'students'),
        'quote'     => $s['quote'],
    ];
    if (array_key_exists('show_home', $s)) $out['show_home'] = (bool)$s['show_home'];
    if (array_key_exists('created_at', $s)) $out['created_at'] = $s['created_at'];
    return $out;
}
