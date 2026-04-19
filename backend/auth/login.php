<?php
require_once "../middleware/middleware.php";
require_once "../config/db.php";

$response = [
    "status"  => false,
    "message" => "Invalid request"
];

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode($response);
    exit;
}

$username = trim($_POST['username'] ?? '');
$password = trim($_POST['password'] ?? '');

if ($username === '' || $password === '') {
    $response['message'] = "Username and password are required";
    echo json_encode($response);
    exit;
}

$stmt = $db->prepare("
    SELECT 
        u.id,
        u.name,
        u.username,
        u.password,
        u.site_id,
        u.role,
        s.site_name AS site_name
    FROM users u
    LEFT JOIN sites s ON s.id = u.site_id
    WHERE u.username = ?
    LIMIT 1
");
$stmt->execute([$username]);
$user = $stmt->fetch();

if (!$user) {
    $response['message'] = "Username not found";
    echo json_encode($response);
    exit;
}

if (!password_verify($password, $user['password'])) {
    $response['message'] = "Incorrect password";
    echo json_encode($response);
    exit;
}


session_regenerate_id(true);

$_SESSION['logged_in'] = true;
$_SESSION['user_id']   = $user['id'];
$_SESSION['site_id']   = $user['site_id'];
$_SESSION['role']      = $user['role'];

$response = [
    "status"  => true,
    "message" => "Login successful",
    "data"    => [
        "user_id"   => $user['id'],
        "name"      => $user['name'],
        "username"  => $user['username'],
        "site_id"   => $user['site_id'],
        "role"      => $user['role'],
        "site_name" => $user['site_name']
    ]
];

echo json_encode($response);
