<?php
require_once "../middleware/middleware.php";
require_once "functions.php";

allowMethods(['POST']);
authRequired();
siteRequired();

$action = $_POST['action'] ?? '';

switch ($action) {

    case "create":
        echo json_encode(
            createVehicle(
                $db,
                $_SESSION['site_id'],
                $_POST['name'] ?? '',
                $_POST['number'] ?? ''
            )
        );
        break;

    case "update":
        roleRequired(['super_admin']);
        echo json_encode(
            updateVehicle(
                $db,
                $_POST['id'] ?? '',
                $_SESSION['site_id'],
                $_POST['name'] ?? '',
                $_POST['number'] ?? ''
            )
        );
        break;

    case "delete":
        roleRequired(['super_admin']);
        echo json_encode(
            deleteVehicle(
                $db,
                $_POST['id'] ?? '',
                $_SESSION['site_id']
            )
        );
        break;

    case "fetch":
        echo json_encode(
            getVehicles($db, $_SESSION['site_id'])
        );
        break;

    default:
        jsonResponse(false, "Invalid action");
}
