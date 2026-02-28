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
            createTransaction(
                $db,
                $_SESSION['site_id'],
                $_POST['from_account_id'] ?? '',
                $_POST['to_account_id'] ?? '',
                $_POST['amount'] ?? 0,
                $_POST['payment_mode_id'] ?? '',
                $_POST['narration'] ?? null,
                $_SESSION['user_id'],
                $_FILES['bill'] ?? null
            )
        );
        break;

    case "fetch":
        echo json_encode(
            getTransactions(
                $db, 
                $_SESSION['site_id'],
                $_POST['from_date'] ?? null,
                $_POST['to_date'] ?? null,
                $_POST['account_id'] ?? null
            )
        );
        break;

    case "fetch_global_admin":
        roleRequired(['admin']);
        echo json_encode(
            getTransactions(
                $db, 
                null, // All sites
                $_POST['from_date'] ?? null,
                $_POST['to_date'] ?? null,
                $_POST['account_id'] ?? null,
                'admin' // Filter by admin role
            )
        );
        break;

    case "ledger":
        echo json_encode(
            getAccountLedger(
                $db,
                $_SESSION['site_id'],
                $_POST['account_id'] ?? '',
                $_POST['from_date'] ?? null,
                $_POST['to_date'] ?? null
            )
        );
        break;

    case "fetch_modes":
        echo json_encode(
            getPaymentModes($db)
        );
        break;

    default:
        jsonResponse(false, "Invalid action");
}
