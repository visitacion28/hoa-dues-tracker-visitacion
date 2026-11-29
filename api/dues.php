<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, OPTIONS");
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

require __DIR__ . '/db.php';

$pdo = db();

try {
  $stmt = $pdo->query("SELECT id, month, monthly_amount, description FROM dues ORDER BY month DESC");
  $dues = $stmt->fetchAll();
  json_out(['dues' => $dues]);
} catch (Throwable $e) {
  json_out(['error' => $e->getMessage()], 500);
}