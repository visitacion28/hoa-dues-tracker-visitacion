<?php
// ---------------------------------------------------------------
// In api/_db.php, REPLACE the whole block that starts with
//     $localConfig = DIR . '/config.local.php';
// and ends with the closing } of  if (file_exists($localConfig)) { ... }
// with this block. Everything else in the file stays the same.
// ---------------------------------------------------------------

// Load the database settings from the FIRST file found:
//   1. ../../config.php  -> created by the DeployHost server (staging + production)
//   2. config.local.php  -> your laptop only (never pushed to GitHub)
$serverConfig = _DIR_ . '/../../config.php';
$localConfig  = _DIR_ . '/config.local.php';
$configFile   = is_file($serverConfig) ? $serverConfig : (is_file($localConfig) ? $localConfig : null);

if ($configFile !== null) {
  $cfg = include $configFile;
  if (is_array($cfg)) {
    $map = ['host' => 'DB_HOST', 'name' => 'DB_NAME', 'user' => 'DB_USER', 'pass' => 'DB_PASS', 'port' => 'DB_PORT'];
    foreach ($map as $key => $env) {
      $value = $cfg['db_' . $key] ?? $cfg[$key] ?? null;   // accepts db_host or host
      if ($value !== null && $value !== '') {
        $_ENV[$env] = (string)$value;
        $_SERVER[$env] = (string)$value;
      }
    }
  }
}