<?php declare(strict_types=1);

// FIX: Sa localhost, gamita ang localhost. Sa DeployHost, gamita ang Env nga gihatag sa DeployHost.
// Walay password nga naka-hardcode diri, gikan sa Env tanan sa staging.

function envOr($keys, $fallback) {
  foreach ((array)$keys as $k) {
    $v = getenv($k);
    if ($v !== false && $v !== '') return $v;
    if (isset($_ENV[$k]) && $_ENV[$k] !== '') return $_ENV[$k];
    if (isset($_SERVER[$k]) && $_SERVER[$k] !== '') return $_SERVER[$k];
  }
  return $fallback;
}

$localConfig = _DIR_ . '/config.local.php';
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

$DB_HOST = envOr(['DB_HOST','MYSQLHOST','MYSQL_HOST'], '127.0.0.1');
$DB_NAME = envOr(['DB_NAME','DB_DATABASE','MYSQLDATABASE','MYSQL_DATABASE'], 'kapitbahayhoa');
$DB_USER = envOr(['DB_USER','DB_USERNAME','MYSQLUSER','MYSQL_USER'], 'root');
$DB_PASS = envOr(['DB_PASS','DB_PASSWORD','MYSQLPASSWORD','MYSQL_PASSWORD'], '');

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
try {
  $pdo = new PDO(
    'mysql:host=' . $DB_HOST . ';dbname=' . $DB_NAME . ';charset=utf8mb4',
    $DB_USER,
    $DB_PASS,
    [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
      PDO::ATTR_EMULATE_PREPARES => false
    ]
  );
} catch (PDOException $e) {
  http_response_code(500);
  echo json_encode([
    'success' => false,
    'message' => 'Database connection failed. Check your database settings.'
  ]);
  exit;
}