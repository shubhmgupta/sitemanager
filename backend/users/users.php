<?php
header("Content-Type: application/json");

require_once "../middleware/middleware.php";
require_once "functions.php";
allowMethods(['POST']);
authRequired();
$action = $_POST['action'] ?? '';

switch ($action) {

    case "create":
        roleRequired(['super_admin', 'admin']);
        $new_role = $_POST['role'] ?? 'user';
        if ($_SESSION['role'] !== 'super_admin' && $new_role === 'super_admin') {
            jsonResponse(false, "Only super administrators can create super administrator accounts", null, 403);
        }
        echo json_encode(
            createUser(
                $db,
                $_POST['name'] ?? '',
                $_POST['username'] ?? '',
                $_POST['password'] ?? '',
                $_POST['site_id'] ?? '',
                $new_role
            )
        );
        break;

    case "update":
        roleRequired(['super_admin']);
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
        roleRequired(['super_admin']);
        echo json_encode(
            deleteUser(
                $db,
                $_POST['id'] ?? ''
            )
        );
        break;

    case "fetch":
        echo json_encode(
            getUsers($db)
        );
        break;

    case "generate_username":
        echo json_encode(
            generateUniqueUsername(
                $db,
                $_POST['name'] ?? ''
            )
        );
        break;

    default:
        echo json_encode([
            "status"  => false,
            "message" => "Invalid action"
        ]);
}
