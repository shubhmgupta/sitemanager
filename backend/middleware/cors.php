<?php
// Define allowed origins
$allowed_origins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://sitemanager.digitalyaan.com',
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

// For local development, if origin matches localhost or is empty (same origin), allow it
if (in_array($origin, $allowed_origins) || strpos($origin, 'localhost') !== false || strpos($origin, '127.0.0.1') !== false) {
    header("Access-Control-Allow-Origin: " . ($origin ?: 'http://localhost:5173'));
    header("Access-Control-Allow-Credentials: true");
    header("Access-Control-Allow-Methods: POST, GET, OPTIONS, DELETE, PUT");
    header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Auth-Token");
    header("Access-Control-Max-Age: 86400");
}

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}
