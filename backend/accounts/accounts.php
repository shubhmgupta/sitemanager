<?php
require_once "../middleware/middleware.php";
require_once "functions.php";

allowMethods(['POST']);
authRequired();
// siteRequired() moved to specific actions to allow global context for some fetches

$action = $_POST['action'] ?? '';

switch ($action) {

    case "create":
        siteRequired();
        roleRequired(['admin']);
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
        siteRequired();
        roleRequired(['admin']);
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
        siteRequired();
        roleRequired(['admin']);
        echo json_encode(
            deleteAccount($db, $_POST['id'] ?? '')
        );
        break;

    case "fetch_list":
        siteRequired();
        echo json_encode(
            getAccountList(
                $db,
                $_SESSION['site_id']
            )
        );
        break;

    case "fetch":
        siteRequired();
        $fetch_user_id = ($_SESSION['role'] === 'user') ? $_SESSION['user_id'] : null;
        echo json_encode(
            getAccounts(
                $db,
                $_SESSION['site_id'],
                $_POST['type'] ?? null,
                $fetch_user_id
            )
        );
        break;

    default:
        jsonResponse(false, "Invalid action");
}
