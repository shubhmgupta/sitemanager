<?php
header("Content-Type: application/json");

require_once "../middleware/middleware.php";
require_once "functions.php";

allowMethods(['POST']);
authRequired();
$action = $_POST['action'] ?? '';

switch ($action) {

    case "create":
        roleRequired(['super_admin', 'admin']);
        echo json_encode(
            createSite(
                $db,
                $_POST['site_name'] ?? '',
                $_POST['site_url'] ?? ''
            )
        );
        break;

    case "update":
        roleRequired(['super_admin']);
        echo json_encode(
            updateSite(
                $db,
                $_POST['id'] ?? '',
                $_POST['site_name'] ?? '',
                $_POST['site_url'] ?? ''
            )
        );
        break;

    case "delete":
        roleRequired(['super_admin']);
        echo json_encode(
            deleteSite(
                $db,
                $_POST['id'] ?? ''
            )
        );
        break;

    case "fetch":
        echo json_encode(
            getSites($db, $_SESSION['role'] ?? 'user', $_SESSION['site_id'] ?? null)
        );
        break;

    default:
        echo json_encode([
            "status"  => false,
            "message" => "Invalid action"
        ]);
}
