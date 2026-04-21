<?php
require_once "../middleware/middleware.php";
require_once "functions.php";

allowMethods(['POST']);
authRequired();
// siteRequired() moved to specific actions since fetch_global_admin works across sites

$action = $_POST['action'] ?? '';

switch ($action) {

    case "create":
        // siteRequired();
        
        // Use provided site_id if global admin, otherwise use session site_id
        $site_id = (isset($_POST['site_id']) && $_POST['site_id'] !== '') 
                    ? $_POST['site_id'] 
                    : $_SESSION['site_id'];
                    
        echo json_encode(
            createTransaction(
                $db,
                $site_id,
                $_POST['from_account_id'] ?? '',
                $_POST['to_account_id'] ?? '',
                $_POST['amount'] ?? 0,
                $_POST['payment_mode_id'] ?? '',
                $_POST['narration'] ?? null,
                $_SESSION['user_id'],
                $_FILES['bill'] ?? null,
                $_POST['transaction_date'] ?? null
            )
        );
        break;

    case "update":
        $site_id = (isset($_POST['site_id']) && $_POST['site_id'] !== '') 
                    ? $_POST['site_id'] 
                    : $_SESSION['site_id'];
                    
        echo json_encode(
            updateTransaction(
                $db,
                $_POST['id'],
                $site_id,
                $_POST['from_account_id'] ?? '',
                $_POST['to_account_id'] ?? '',
                $_POST['amount'] ?? 0,
                $_POST['payment_mode_id'] ?? '',
                $_POST['narration'] ?? null,
                $_FILES['bill'] ?? null,
                $_POST['transaction_date'] ?? null
            )
        );
        break;

    case "fetch":
        // siteRequired();
        
        $site_id = (isset($_POST['site_id']) && $_POST['site_id'] !== '') ? $_POST['site_id'] : $_SESSION['site_id'];
        
        echo json_encode(
            getTransactions(
                $db, 
                $site_id,
                $_POST['from_date'] ?? null,
                $_POST['to_date'] ?? null,
                $_POST['account_id'] ?? null,
                null, // creator_role
                $_POST['from_account_filter'] ?? null,
                $_POST['to_account_filter'] ?? null
            )
        );
        break;

    case "fetch_global_admin":
        roleRequired(['super_admin', 'admin']);
        echo json_encode(
            getAllAdminTransactions(
                $db, 
                $_POST['from_date'] ?? null,
                $_POST['to_date'] ?? null,
                $_POST['account_id'] ?? null,
                $_POST['site_id'] ?? null
            )
        );
        break;

    case "ledger":
        // siteRequired();
        $site_id = (isset($_POST['site_id']) && $_POST['site_id'] !== '') 
                    ? $_POST['site_id'] 
                    : $_SESSION['site_id'];
                    
        echo json_encode(
            getAccountLedger(
                $db,
                $site_id,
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

    case "delete":
        roleRequired(['super_admin']);
        echo json_encode(
            deleteTransaction($db, $_POST['id'] ?? '')
        );
        break;

    default:
        jsonResponse(false, "Invalid action");
}
