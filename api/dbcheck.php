<?php
// TEMPORARY DIAGNOSTIC. Open https://3c-visitacion-dev.aws-deployhost.online/api/dbcheck.php
// It shows WHICH settings the server provides (names only, never passwords)
// and the REAL database error. DELETE this file after the problem is fixed.
header('Content-Type: application/json; charset=utf-8');

$names = [
  'DB_HOST','DB_PORT','DB_NAME','DB_USER','DB_PASS','DB_PASSWORD','DB_DATABASE','DB_USERNAME',
  'DATABASE_URL','MYSQL_URL','MYSQLHOST','MYSQLPORT','MYSQLDATABASE','MYSQLUSER','MYSQLPASSWORD',
  'MYSQL_HOST','MYSQL_PORT','MYSQL_DATABASE','MYSQL_USER','MYSQL_PASSWORD'
];
$found = [];
foreach ($names as $n) {
  $v = getenv($n);
  if ($v === false || $v === '') $v = $_ENV[$n] ?? ($_SERVER[$n] ?? '');
  if ($v !== '') $found[] = $n;
}

$out = [
  'env_names_found' => $found,
  'config_local_php_exists' => file_exists(__DIR__ . '/config.local.php'),
  'pdo_mysql_loaded' => extension_loaded('pdo_mysql'),
];

// Load the same settings _db.php would use, but WITHOUT connecting/exiting
$code = file_get_contents(__DIR__ . '/_db.php');
$cut = strpos($code, '$origin = ');
$part = str_replace('declare(strict_types=1);', '', substr($code, 0, $cut));
eval('?>' . $part);

$out['using_host'] = $DB_HOST;
$out['using_port'] = $DB_PORT;
$out['using_db']   = $DB_NAME;
$out['using_user'] = $DB_USER;
$out['password_is_empty'] = ($DB_PASS === '');

try {
  new PDO("mysql:host=$DB_HOST;port=$DB_PORT;dbname=$DB_NAME;charset=utf8mb4", $DB_USER, $DB_PASS,
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 5]);
  $out['result'] = 'CONNECTED OK';
} catch (PDOException $e) {
  $out['result'] = 'FAILED';
  $out['real_error'] = $e->getMessage();
}
echo json_encode($out, JSON_PRETTY_PRINT);