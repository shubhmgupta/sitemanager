<?php
require_once "../middleware/middleware.php";
require_once "functions.php";

allowMethods(['POST']);
authRequired();

$site_id = $_POST['site_id'] ?? '';

if (empty($site_id) || $site_id === 'null') {
    $_SESSION['site_id'] = null;
    $_SESSION['site_name'] = 'All Sites';
    
    jsonResponse(true, "Switched to All Sites", [
        "site_id" => null,
        "site_name" => "All Sites"
    ]);
    exit;
}

try {
    // Verify site exists and get its name
    $stmt = $db->prepare("SELECT id, site_name FROM sites WHERE id = :id");
    $stmt->execute([':id' => $site_id]);
    $site = $stmt->fetch();

    if (!$site) {
        jsonResponse(false, "Invalid Site ID");
    }

    // Update session
    $_SESSION['site_id'] = $site['id'];
    $_SESSION['site_name'] = $site['site_name'];

    jsonResponse(true, "Site switched successfully", [
        "site_id" => $site['id'],
        "site_name" => $site['site_name']
    ]);

} catch (PDOException $e) {
    jsonResponse(false, "Failed to switch site");
}
?>
