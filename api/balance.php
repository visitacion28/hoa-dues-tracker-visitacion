<?php
session_start();
// balance.php - KEY FEATURE, endpoint ni, tawgon sa Postman / React
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';
require_once __DIR__ . '/db.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;
header('Content-Type: application/json');

$user = requireLogin();
$pdo = db();

$type = $_GET['type'] ?? 'balance';

// 1. BALANCE PER LOT - pwede si Treasurer ug Homeowner
// Homeowner: iyang own lot ra
// Treasurer: tanan lots
if ($type === 'balance') {
    if ($user['role'] === 'homeowner') {
        $stmt = $pdo->prepare("SELECT * FROM lots WHERE user_id = ?");
        $stmt->execute([$user['id']]);
    } else {
        $stmt = $pdo->query("SELECT * FROM lots ORDER BY block, lot");
    }
    $lots = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $result = [];
    foreach ($lots as $lot) {
        $bal = getBalanceForLot($lot['id']);
        $result[] = array_merge([
            "lot_id" => $lot['id'],
            "block" => $lot['block'],
            "lot" => $lot['lot'],
            "owner" => $lot['owner']
        ], $bal);
    }
    echo json_encode($result);
    exit;
}

// 2. DELINQUENT 3+ MONTHS - TREASURER ONLY
if ($type === 'delinquent') {
    requireRole($user, 'treasurer');

    $stmt = $pdo->query("SELECT * FROM lots ORDER BY block, lot");
    $lots = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $result = [];
    foreach ($lots as $lot) {
        $bal = getBalanceForLot($lot['id']);
        // Rule: 3 months or more unpaid = delinquent
        if ($bal['months_unpaid'] >= 3) {
            $result[] = array_merge([
                "lot_id" => $lot['id'],
                "block" => $lot['block'],
                "lot" => $lot['lot'],
                "owner" => $lot['owner']
            ], $bal);
        }
    }
    echo json_encode($result);
    exit;
}

http_response_code(400);
echo json_encode(["error" => "Invalid type. Use ?type=balance or ?type=delinquent"]);
?>