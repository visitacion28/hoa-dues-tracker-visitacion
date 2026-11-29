<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, OPTIONS");
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }
require __DIR__ . '/db.php';

$pdo = db();

try {
  $stmt = $pdo->query("SELECT p.id, p.lot_id, p.due_id, p.amount, p.payment_date, p.method, l.owner, l.block, l.lot, d.month FROM payments p LEFT JOIN lots l ON p.lot_id = l.id LEFT JOIN dues d ON p.due_id = d.id ORDER BY p.payment_date DESC");
  json_out(['payments' => $stmt->fetchAll()]);
} catch (Throwable $e) { json_out(['error' => $e->getMessage()], 500); }