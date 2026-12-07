<?php declare(strict_types=1);

// FIX: Sa localhost, gamita ang config.local.php. Sa DeployHost, gamita ang config nga gihatag sa DeployHost.
// Walay password nga naka-hardcode diri.

function envOr($keys, $fallback) {
  foreach ((array)$keys as $k) {
    $v = getenv($k);
    if ($v !== false && $v !== '') return $v;
    if (isset($_ENV[$k]) && $_ENV[$k] !== '') return $_ENV[$k];
    if (isset($_SERVER[$k]) && $_SERVER[$k] !== '') return $_SERVER[$k];
  }
  return $fallback;
}

$localConfig = __DIR__ . '/config.local.php';
if (file_exists($localConfig)) {
  $cfg = include $localConfig;
  if (is_array($cfg)) {
    if (!empty($cfg['db_host'])) $_ENV['DB_HOST'] = $cfg['db_host'];
    if (!empty($cfg['db_name'])) $_ENV['DB_NAME'] = $cfg['db_name'];
    if (!empty($cfg['db_user'])) $_ENV['DB_USER'] = $cfg['db_user'];
    if (isset($cfg['db_pass'])) $_ENV['DB_PASS'] = $cfg['db_pass'];
    $_SERVER['DB_HOST'] = $_ENV['DB_HOST'];
    $_SERVER['DB_NAME'] = $_ENV['DB_NAME'];
    $_SERVER['DB_USER'] = $_ENV['DB_USER'];
    $_SERVER['DB_PASS'] = $_ENV['DB_PASS'];
  }
}

// Some hosts give ONE connection string instead of separate settings,
// e.g. mysql://user:pass@host:3306/dbname  (DATABASE_URL / MYSQL_URL)
$urlParts = [];
$dbUrl = envOr(['DATABASE_URL', 'MYSQL_URL', 'JAWSDB_URL', 'CLEARDB_DATABASE_URL'], '');
if ($dbUrl !== '') {
  $parsed = parse_url($dbUrl);
  if (is_array($parsed)) $urlParts = $parsed;
}

$DB_HOST = envOr(['DB_HOST','DB_SERVER','DATABASE_HOST','MYSQLHOST','MYSQL_HOST','MYSQL_ADDON_HOST'], $urlParts['host'] ?? '127.0.0.1');
$DB_PORT = envOr(['DB_PORT','DATABASE_PORT','MYSQLPORT','MYSQL_PORT','MYSQL_ADDON_PORT'], (string)($urlParts['port'] ?? '3306'));
$DB_NAME = envOr(['DB_NAME','DB_DATABASE','DATABASE_NAME','MYSQLDATABASE','MYSQL_DATABASE','MYSQL_ADDON_DB'], isset($urlParts['path']) ? ltrim($urlParts['path'], '/') : 'hoe_dues_tracker');
$DB_USER = envOr(['DB_USER','DB_USERNAME','DATABASE_USER','MYSQLUSER','MYSQL_USER','MYSQL_ADDON_USER'], isset($urlParts['user']) ? urldecode($urlParts['user']) : 'root');
$DB_PASS = envOr(['DB_PASS','DB_PASSWORD','DATABASE_PASSWORD','MYSQLPASSWORD','MYSQL_PASSWORD','MYSQL_ROOT_PASSWORD','MYSQL_ADDON_PASSWORD'], isset($urlParts['pass']) ? urldecode($urlParts['pass']) : '');

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://3c-visitacion-dev.aws-deployhost.online',
  'http://3c-visitacion-dev.aws-deployhost.online',
];
if (in_array($origin, $allowedOrigins, true)) {
  header("Access-Control-Allow-Origin: $origin");
  header('Access-Control-Allow-Credentials: true');
  header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
  http_response_code(204);
  exit;
}
$isHttps = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
session_set_cookie_params([
  'lifetime' => 0,
  'path' => '/',
  'secure' => $isHttps,
  'httponly' => true,
  'samesite' => 'Lax'
]);
if (session_status() !== PHP_SESSION_ACTIVE) {
  session_start();
}
// Try the configured host first. On some servers "localhost" (socket) works but
// "127.0.0.1" (TCP) does not, or the other way around, so we try both.
$hostsToTry = array_values(array_unique([$DB_HOST, $DB_HOST === '127.0.0.1' ? 'localhost' : '127.0.0.1']));
if ($DB_HOST !== '127.0.0.1' && $DB_HOST !== 'localhost') {
  $hostsToTry = [$DB_HOST]; // a real remote host: don't guess
}

$pdo = null;
$lastError = '';
foreach ($hostsToTry as $host) {
  try {
    $pdo = new PDO(
      'mysql:host=' . $host . ';port=' . $DB_PORT . ';dbname=' . $DB_NAME . ';charset=utf8mb4',
      $DB_USER,
      $DB_PASS,
      [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_TIMEOUT => 5
      ]
    );
    break;
  } catch (PDOException $e) {
    $lastError = $e->getMessage();
    error_log('[KapitbahayHOA] DB connect failed (host=' . $host . ', db=' . $DB_NAME . ', user=' . $DB_USER . '): ' . $lastError);
  }
}

if (!$pdo) {
  http_response_code(500);
  echo json_encode([
    'success' => false,
    'message' => 'Database connection failed. Check your database settings.'
  ]);
  exit;
}