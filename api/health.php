<?php
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_response.php';

try {
    $pdo->query("SELECT 1");

    jsonResponse(200, [
        "success" => true,
        "message" => "KapitbahayHOA API is running.",
        "database" => "Connected",
        "status" => "OK"
    ]);

} catch (PDOException $e) {
    jsonResponse(500, [
        "success" => false,
        "message" => "API is running, but database connection failed.",
        "database" => "Disconnected",
        "status" => "ERROR"
    ]);
}

