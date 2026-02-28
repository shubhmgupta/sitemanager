<?php
// Define allowed origins
$allowed_origins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://sitemanager.digitalyaan.com',
    'https://sitemanager.balajisoftware.org',
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

// Allow the origin if it's in the allowed list OR it's a localhost/127.0.0.1 origin
if (in_array($origin, $allowed_origins) || strpos($origin, 'localhost') !== false || strpos($origin, '127.0.0.1') !== false) {
    header("Access-Control-Allow-Origin: " . ($origin ?: 'https://sitemanager.balajisoftware.org'));
    header("Access-Control-Allow-Credentials: true");
    header("Access-Control-Allow-Methods: POST, GET, OPTIONS, DELETE, PUT");
    header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Auth-Token");
    header("Access-Control-Max-Age: 86400");
}

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}
