<?php
require_once "../middleware/middleware.php";
require_once "functions.php";

allowMethods(['POST']);
authRequired();
siteRequired();

$action = $_POST['action'] ?? '';

switch ($action) {
    case "fetch":
        echo json_encode(
            getVehicleRecords($db, $_POST['vehicle_id'] ?? '')
        );
        break;

    case "fetch_all":
        echo json_encode(
            getAllVehicleRecords(
                $db,
                $_SESSION['site_id'],
                $_POST['vehicle_id'] ?? null,
                $_POST['from_date'] ?? null,
                $_POST['to_date'] ?? null
            )
        );
        break;

    case "create":
        echo json_encode(
            addVehicleRecord(
                $db,
                $_POST['vehicle_id'] ?? '',
                $_POST['opening_meter'] ?? 0,
                $_POST['closing_meter'] ?? 0,
                $_POST['record_date'] ?? date('Y-m-d'),
                $_FILES['opening_img'] ?? null,
                $_FILES['closing_img'] ?? null
            )
        );
        break;

    default:
        jsonResponse(false, "Invalid action");
}
