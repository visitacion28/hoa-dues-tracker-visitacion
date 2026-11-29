<?php
// _rules.php - HELPER ONLY, never called directly
// Tanan rules sa README, gi-check diri sa PHP, dili sa React lang
require_once __DIR__ . '/db.php';

function canViewLot($user, $lot) {
    // Rule: Homeowner can only view OWN lot
    if ($user['role'] === 'homeowner' && (int)$lot['user_id'] !== (int)$user['id']) {
        http_response_code(403);
        echo json_encode(["error" => "You can only view your own lot"]);
        exit;
    }
}

function checkDoublePayment($lot_id, $due_id) {
    // Rule: Dili pwede mag double-pay sa same month - 409
    $pdo = db();
    $stmt = $pdo->prepare("SELECT id FROM payments WHERE lot_id = ? AND due_id = ?");
    $stmt->execute([$lot_id, $due_id]);
    if ($stmt->fetch()) {
        http_response_code(409);
        echo json_encode(["error" => "Already paid for this month"]);
        exit;
    }
}

function getBalanceForLot($lot_id) {
    // Key Feature: Balance = Total Dues - Total Paid
    $pdo = db();
    $totalDues = $pdo->query("SELECT COALESCE(SUM(monthly_amount),0) FROM dues")->fetchColumn();
    $stmt = $pdo->prepare("SELECT COALESCE(SUM(amount),0) FROM payments WHERE lot_id = ?");
    $stmt->execute([$lot_id]);
    $totalPaid = $stmt->fetchColumn();
    $totalMonths = $pdo->query("SELECT COUNT(*) FROM dues")->fetchColumn();
    $stmt2 = $pdo->prepare("SELECT COUNT(*) FROM payments WHERE lot_id = ?");
    $stmt2->execute([$lot_id]);
    $paidMonths = $stmt2->fetchColumn();

    return [
        "total_dues" => (float)$totalDues,
        "total_paid" => (float)$totalPaid,
        "balance" => (float)$totalDues - (float)$totalPaid,
        "total_months" => (int)$totalMonths,
        "paid_months" => (int)$paidMonths,
        "months_unpaid" => (int)$totalMonths - (int)$paidMonths
    ];
}
?>