<?php

// Permissive CORS for development (Echoes Origin to support Credentials)
if (isset($_SERVER['HTTP_ORIGIN'])) {
    header("Access-Control-Allow-Origin: " . $_SERVER['HTTP_ORIGIN']);
    header("Access-Control-Allow-Credentials: true");
}

header("Access-Control-Allow-Methods: POST, GET, OPTIONS, DELETE, PUT");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Auth-Token");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}

header("Content-Type: application/json");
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
    if (!isset($_SESSION['site_id'])) {
        jsonResponse(false, "Site access not allowed", null, 403);
    }
}

/* ROLE CHECK (OPTIONAL) */
function roleRequired($roles = []) {
    if (!isset($_SESSION['role'])) {
        jsonResponse(false, "Role not assigned", null, 403);
    }

    if (!in_array($_SESSION['role'], $roles)) {
        jsonResponse(false, "Permission denied", null, 403);
    }
}

/* METHOD CHECK */
function allowMethods($methods = ['POST']) {
    if (!in_array($_SERVER['REQUEST_METHOD'], $methods)) {
        jsonResponse(false, "Invalid request method", null, 405);
    }
}
