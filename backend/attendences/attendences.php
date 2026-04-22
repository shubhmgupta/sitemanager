<?php
header("Content-Type: application/json");

require_once "../middleware/middleware.php";
require_once "function.php";

allowMethods(['POST']);
authRequired();

$action = $_POST['action'] ?? '';

switch ($action) {
    case 'fetch':
        $date = $_POST['date'] ?? date('Y-m-d');
        $site_id = $_POST['site_id'] ?? 'all';

        if ($_SESSION['role'] === 'user' && $_SESSION['site_id'] != $site_id && $site_id !== 'all') {
             echo json_encode(["status" => false, "message" => "Unauthorized access to site"]);
             exit;
        }

        echo json_encode(getAttendances($db, $date, $site_id));
        break;

    case 'mark':
        roleRequired(['super_admin', 'admin']);
        $site_id = $_POST['site_id'] ?? 'all';
        $date = $_POST['date'] ?? date('Y-m-d');
        $attendancesRaw = $_POST['attendances'] ?? '[]';
        $attendances = json_decode($attendancesRaw, true);

        if (empty($attendances)) {
            echo json_encode(["status" => false, "message" => "Attendances are required"]);
            exit;
        }

        if ($_SESSION['role'] === 'admin' && $_SESSION['site_id'] && $_SESSION['site_id'] != $site_id && $site_id !== 'all') {
            echo json_encode(["status" => false, "message" => "Unauthorized to mark attendance for this site"]);
            exit;
        }

        echo json_encode(markAttendance($db, $attendances, $date, $site_id));
        break;

    case 'register':
        $month = $_POST['month'] ?? date('m');
        $year = $_POST['year'] ?? date('Y');
        $site_id = $_POST['site_id'] ?? 'all';

        if ($_SESSION['role'] === 'user' && $_SESSION['site_id'] != $site_id && $site_id !== 'all') {
             echo json_encode(["status" => false, "message" => "Unauthorized access to site"]);
             exit;
        }

        echo json_encode(getAttendanceRegister($db, $month, $year, $site_id));
        break;

    default:
        echo json_encode(["status" => false, "message" => "Invalid action"]);
        break;
}
