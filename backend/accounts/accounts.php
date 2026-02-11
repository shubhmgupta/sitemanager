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
            createAccount(
                $db,
                $_SESSION['site_id'],
                $_POST['name'] ?? '',
                $_POST['type'] ?? '',
                $_POST['user_id'] ?? null
            )
        );
        break;

    case "update":
        echo json_encode(
            updateAccount(
                $db,
                $_POST['id'] ?? '',
                $_POST['name'] ?? '',
                $_POST['type'] ?? ''
            )
        );
        break;

    case "delete":
        echo json_encode(
            deleteAccount($db, $_POST['id'] ?? '')
        );
        break;

    case "fetch":
        echo json_encode(
            getAccounts(
                $db,
                $_SESSION['site_id'],
                $_POST['type'] ?? null
            )
        );
        break;

    default:
        jsonResponse(false, "Invalid action");
}
