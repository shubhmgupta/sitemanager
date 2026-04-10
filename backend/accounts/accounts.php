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
        // roleRequired(['admin']); // Allow users to create
        $user_id = ($_SESSION['role'] === 'user') ? $_SESSION['user_id'] : ($_POST['user_id'] ?? null);
        
        echo json_encode(
            createAccount(
                $db,
                $_SESSION['site_id'],
                $_POST['name'] ?? '',
                $_POST['type'] ?? '',
                $user_id
            )
        );
        break;

    case "update":
        siteRequired();
        roleRequired(['super_admin']); 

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
        roleRequired(['super_admin']);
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
        // Display all accounts by default (unless user_id param is specifically passed to filter)
        $fetch_user_id = $_POST['user_id'] ?? null;
        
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
