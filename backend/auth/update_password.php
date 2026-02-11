<?php
require_once "../config/db.php";
require_once "../middleware/middleware.php";

authRequired();
allowMethods(['POST']);

$userId          = $_SESSION['user_id'];
$currentPassword = trim($_POST['current_password'] ?? '');
$newPassword     = trim($_POST['new_password'] ?? '');
$confirmPassword = trim($_POST['confirm_password'] ?? '');


if ($currentPassword === '' || $newPassword === '' || $confirmPassword === '') {
    $response['message'] = "All fields are required";
    echo json_encode($response);
    exit;
}

if ($newPassword !== $confirmPassword) {
    $response['message'] = "New password and confirm password do not match";
    echo json_encode($response);
    exit;
}

if (strlen($newPassword) < 6) {
    $response['message'] = "Password must be at least 6 characters";
    echo json_encode($response);
    exit;
}


$stmt = $db->prepare("SELECT password FROM users WHERE id = ? LIMIT 1");
$stmt->execute([$userId]);
$user = $stmt->fetch();

if (!$user || !password_verify($currentPassword, $user['password'])) {
    $response['message'] = "Current password is incorrect";
    echo json_encode($response);
    exit;
}

$newHash = password_hash($newPassword, PASSWORD_BCRYPT);

$update = $db->prepare("
    UPDATE users 
    SET password = ?, updated_at = NOW()
    WHERE id = ?
");
$update->execute([$newHash, $userId]);

$response = [
    "status"  => true,
    "message" => "Password updated successfully"
];

echo json_encode($response);
