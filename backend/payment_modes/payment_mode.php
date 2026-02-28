<?php
require_once "../middleware/middleware.php";
require_once "functions.php";

allowMethods(['POST']);
authRequired();
roleRequired(['admin']);

$action = $_POST['action'] ?? '';

switch ($action) {

    case "fetch":
        echo json_encode(getPaymentModes($db));
        break;

    case "create":
        $name = trim($_POST['name'] ?? '');
        if (empty($name)) {
            jsonResponse(false, "Payment mode name is required");
        }
        echo json_encode(addPaymentMode($db, $name));
        break;

    case "update":
        $id   = $_POST['id'] ?? '';
        $name = trim($_POST['name'] ?? '');
        if (empty($id) || empty($name)) {
            jsonResponse(false, "ID and name are required");
        }
        echo json_encode(updatePaymentMode($db, $id, $name));
        break;

    case "delete":
        $id = $_POST['id'] ?? '';
        if (empty($id)) {
            jsonResponse(false, "Payment mode ID is required");
        }
        echo json_encode(deletePaymentMode($db, $id));
        break;

    default:
        jsonResponse(false, "Invalid action");
}
