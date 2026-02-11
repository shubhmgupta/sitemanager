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

    case "create":
        echo json_encode(
            addVehicleRecord(
                $db,
                $_POST['vehicle_id'] ?? '',
                $_POST['opening_meter'] ?? 0,
                $_POST['closing_meter'] ?? 0,
                $_POST['record_date'] ?? date('Y-m-d'),
                $_FILES['screenshot'] ?? null
            )
        );
        break;

    default:
        jsonResponse(false, "Invalid action");
}
