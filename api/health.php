<?php
require __DIR__ . '/_db.php';

try {
  $pdo = get_db();
  $pdo->query("SELECT 1");
  echo json_encode(['ok' => true, 'db' => 'connected']);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok' => false, 'error' => 'Database connection failed. Check your database settings.']);
}