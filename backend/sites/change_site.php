<?php
require_once "../middleware/middleware.php";
require_once "../config/db.php";

allowMethods(['POST']);
authRequired();

// ONLY ADMIN CAN CHANGE SITES
if (!in_array($_SESSION['role'] ?? 'user', ['super_admin', 'admin'])) {
    jsonResponse(false, "Only admin can change sites");
}

$site_id = $_POST['site_id'] ?? null;

if ($site_id === 'null' || $site_id === '') {
    $site_id = null;
}

// If site_id is empty/null, it means "All Sites" (Admin only)
if (!$site_id) {
    $_SESSION['site_id'] = null;
    jsonResponse(true, "Switched to All Sites", ["site_id" => null, "site_name" => "All Sites"]);
}

// Check if site exists
$stmt = $db->prepare("SELECT site_name FROM sites WHERE id = ?");
$stmt->execute([$site_id]);
$site = $stmt->fetch();

if (!$site) {
    jsonResponse(false, "Site not found");
}

$_SESSION['site_id'] = $site_id;

jsonResponse(true, "Site changed successfully", [
    "site_id" => $site_id,
    "site_name" => $site['site_name']
]);
