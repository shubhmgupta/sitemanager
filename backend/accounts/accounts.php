<?php
require_once "../middleware/middleware.php";
require_once "functions.php";

allowMethods(['POST']);
authRequired();
siteRequired();

$action = $_POST['action'] ?? '';

switch ($action) {

    case "create":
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
        roleRequired(['admin']);
        echo json_encode(
            deleteAccount($db, $_POST['id'] ?? '')
        );
        break;

    case "fetch_list":
        echo json_encode(
            getAccountList(
                $db,
                $_SESSION['site_id']
            )
        );
        break;

    case "fetch":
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
