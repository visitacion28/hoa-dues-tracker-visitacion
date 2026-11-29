<?php
// _auth.php - HELPER ONLY, never called directly by React or Postman
// Gi-tawag ra ni sa sulod sa lots.php, dues.php, payments.php, login.php
require_once __DIR__ . '/db.php';

function getCurrentUser() {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
    // 1. Kung naka-session login (gikan sa test-login.html / React)
    if (!empty($_SESSION['user'])) {
        return $_SESSION['user'];
    }
    // 2. Kung naay Authorization: Bearer <user_id> gikan sa Postman
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    $auth = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    $token = str_replace('Bearer ', '', $auth);
    if ($token) {
        $pdo = db();
        $stmt = $pdo->prepare("SELECT id, name, email, role FROM users WHERE id = ?");
        $stmt->execute([$token]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($user) return $user;
    }
    return null;
}

function requireLogin() {
    $user = getCurrentUser();
    if (!$user) {
        http_response_code(401);
        echo json_encode(["error" => "Login required"]);
        exit;
    }
    return $user;
}

function requireRole($user, $role) {
    // Rule: Only treasurer can add/edit/delete lots, dues, payments
    if ($user['role'] !== $role) {
        http_response_code(403);
        echo json_encode(["error" => "Forbidden: treasurer only"]);
        exit;
    }
}
?>