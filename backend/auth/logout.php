<?php
require_once "../middleware/middleware.php";

session_unset();
echo json_encode([
    "status" => true,
    "message" => "Logged out successfully"
]);
