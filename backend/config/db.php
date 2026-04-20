<?php
$DB_HOST = "127.0.0.1";
$DB_NAME = "site_management2";
$DB_USER = "root";
$DB_PASS = "";

date_default_timezone_set('Asia/Kolkata');

try {
    $db = new PDO(
        "mysql:host=$DB_HOST;dbname=$DB_NAME;charset=utf8mb4",
        $DB_USER,
        $DB_PASS,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );
    $db->exec("SET time_zone = '+05:30'");
} catch (PDOException $e) {
    header("Content-Type: application/json");
    echo json_encode([
        "status" => false, 
        "message" => "Database connection failed. Please check if MySQL is running."
    ]);
    exit;
}
