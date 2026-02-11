<?php

require_once "../config/db.php";
require_once "../middleware/middleware.php";
require_once "functions.php";

header("Content-Type: application/json");

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // ➕ ADD PAYMENT
    case "POST":
        $data = json_decode(file_get_contents("php://input"), true);

        if (
            empty($data['account_id']) ||
            empty($data['user_id']) ||
            empty($data['site_id']) ||
            empty($data['amount']) ||
            empty($data['type'])
        ) {
            echo json_encode([
                "status" => false,
                "message" => "Required fields missing"
            ]);
            exit;
        }

        if (!in_array($data['type'], ['credit', 'debit'])) {
            echo json_encode([
                "status" => false,
                "message" => "Invalid payment type"
            ]);
            exit;
        }

        $data['remark'] = $data['remark'] ?? '';

        if (addPayment($conn, $data)) {
            echo json_encode([
                "status" => true,
                "message" => "Payment added successfully"
            ]);
        } else {
            echo json_encode([
                "status" => false,
                "message" => "Failed to add payment"
            ]);
        }
        break;

    // 📄 LIST PAYMENTS (by account)
    case "GET":
        if (empty($_GET['account_id'])) {
            echo json_encode([
                "status" => false,
                "message" => "Account ID required"
            ]);
            exit;
        }

        $result = getPaymentsByAccount($conn, $_GET['account_id']);
        $payments = [];

        while ($row = $result->fetch_assoc()) {
            $payments[] = $row;
        }

        echo json_encode([
            "status" => true,
            "data" => $payments
        ]);
        break;

    // ❌ DELETE PAYMENT (OPTIONAL – still within scope)
    case "DELETE":
        parse_str(file_get_contents("php://input"), $data);

        if (empty($data['transaction_id'])) {
            echo json_encode([
                "status" => false,
                "message" => "Transaction ID required"
            ]);
            exit;
        }

        if (deletePayment($conn, $data['transaction_id'])) {
            echo json_encode([
                "status" => true,
                "message" => "Payment deleted"
            ]);
        } else {
            echo json_encode([
                "status" => false,
                "message" => "Failed to delete payment"
            ]);
        }
        break;

    default:
        echo json_encode([
            "status" => false,
            "message" => "Invalid request method"
        ]);
}
