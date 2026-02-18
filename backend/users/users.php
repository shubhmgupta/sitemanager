<?php
header("Content-Type: application/json");

require_once "functions.php";
require_once "../middleware/middleware.php";
allowMethods(['POST']);
authRequired();
$action = $_POST['action'] ?? '';

switch ($action) {

    case "create":
        echo json_encode(
            createUser(
                $db,
                $_POST['name'] ?? '',
                $_POST['username'] ?? '',
                $_POST['password'] ?? '',
                $_POST['site_id'] ?? '',
                $_POST['role'] ?? 'user'
            )
        );
        break;

    case "update":
        echo json_encode(
            updateUser(
                $db,
                $_POST['id'] ?? '',
                $_POST['name'] ?? '',
                $_POST['username'] ?? '',
                $_POST['site_id'] ?? '',
                $_POST['role'] ?? 'user'
            )
        );
        break;

    case "delete":
        echo json_encode(
            deleteUser(
                $db,
                $_POST['id'] ?? ''
            )
        );
        break;

    case "fetch":
        echo json_encode(
            getUsers(
                $db,
                $_SESSION['site_id'] ?? null
            )
        );
        break;

    default:
        echo json_encode([
            "status"  => false,
            "message" => "Invalid action"
        ]);
}
