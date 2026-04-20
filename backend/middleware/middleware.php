<?php

require_once __DIR__ . "/cors.php";


header("Content-Type: application/json");

// Configure session cookie for cross-site usage (SameSite=None, Secure)
// This is required when backend and frontend are on different domains
$session_options = [
    'lifetime' => 86400 * 30, // 30 days
    'path' => '/',
    'domain' => '',
    'secure' => true, // Required for SameSite=None
    'httponly' => true,
    'samesite' => 'None'
];

// If not on HTTPS (development), Secure should be false, and SameSite Lax
// However, if frontend is localhost and backend is HTTPS remote, Secure must be true.
if (empty($_SERVER['HTTPS']) || $_SERVER['HTTPS'] === 'off') {
    // If backend is on plain HTTP (e.g., local dev environment), secure=true and samesite=None will fail.
    $session_options['secure'] = false;
    $session_options['samesite'] = 'Lax';
}

if (PHP_VERSION_ID >= 70300) {
    session_set_cookie_params($session_options);
} else {
    // Fallback for older PHP versions (does not support SameSite in array)
    session_set_cookie_params(
        $session_options['lifetime'],
        $session_options['path'] . '; samesite=' . $session_options['samesite'],
        $session_options['domain'],
        $session_options['secure'],
        $session_options['httponly']
    );
}

session_start();

/* JSON RESPONSE HELPER */
function jsonResponse($status, $message, $data = null, $code = 200) {
    http_response_code($code);
    echo json_encode([
        "status"  => $status,
        "message" => $message,
        "data"    => $data
    ]);
    exit;
}

/* AUTH CHECK */
function authRequired() {
    if (!isset($_SESSION['user_id']) || !isset($_SESSION['logged_in'])) {
        jsonResponse(false, "Unauthorized access", null, 401);
    }
}

/* SITE ACCESS CHECK */
function siteRequired() {
    if (!isset($_SESSION['site_id']) && !in_array($_SESSION['role'], ['super_admin', 'admin'])) {
        jsonResponse(false, "Site access not allowed", null, 403);
    }
}

/* ROLE CHECK (OPTIONAL) */
function roleRequired($roles = []) {
    if (!isset($_SESSION['role'])) {
        jsonResponse(false, "Role not assigned", null, 403);
    }

    if (!in_array($_SESSION['role'], $roles)) {
        jsonResponse(false, "Permission denied. Required: " . implode(',', $roles) . ", Current: " . $_SESSION['role'], null, 403);
    }
}

/* METHOD CHECK */
function allowMethods($methods = ['POST']) {
    if (!in_array($_SERVER['REQUEST_METHOD'], $methods)) {
        jsonResponse(false, "Invalid request method", null, 405);
    }
}
