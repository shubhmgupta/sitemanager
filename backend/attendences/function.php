<?php
require_once "../config/db.php";

function getAttendances($db, $date, $site_id) {
    try {
        $is_all = (empty($site_id) || $site_id === 'all') ? 1 : 0;
        
        $sql = "
            SELECT u.id as user_id, u.name, u.username, u.role, u.site_id as user_site_id, 
                   COALESCE(s.site_name, 'No Site Assigned') as site_name, 
                   a.status, a.id as attendance_id
            FROM users u
            LEFT JOIN sites s ON u.site_id = s.id
            LEFT JOIN attendences a ON u.id = a.user_id AND a.date = :date
            WHERE (u.site_id = :site_id OR :site_id_all = 1)
              AND u.role = 'user'
            ORDER BY s.site_name ASC, u.name ASC
        ";
        
        $stmt = $db->prepare($sql);
        $stmt->execute([
            ':date' => $date,
            ':site_id' => $site_id,
            ':site_id_all' => $is_all
        ]);

        return [
            "status" => true,
            "data" => $stmt->fetchAll(PDO::FETCH_ASSOC)
        ];
    } catch (PDOException $e) {
        return [
            "status" => false,
            "message" => "Failed to fetch attendances: " . $e->getMessage()
        ];
    }
}

function markAttendance($db, $attendances, $date, $site_id) {
    try {
        $db->beginTransaction();

        $stmt = $db->prepare("
            INSERT INTO attendences (user_id, site_id, date, status)
            VALUES (:user_id, :site_id, :date, :status)
            ON DUPLICATE KEY UPDATE status = VALUES(status)
        ");

        foreach ($attendances as $att) {
            $u_site = !empty($att['user_site_id']) ? $att['user_site_id'] : null;
            if (!$u_site) continue; // Must have a site_id to record attendance

            $stmt->execute([
                ':user_id' => $att['user_id'],
                ':site_id' => $u_site,
                ':date' => $date,
                ':status' => $att['status']
            ]);
        }

        $db->commit();
        return [
            "status" => true,
            "message" => "Attendance saved successfully"
        ];
    } catch (PDOException $e) {
        $db->rollBack();
        return [
            "status" => false,
            "message" => "Failed to save attendance: " . $e->getMessage()
        ];
    }
}

function getAttendanceRegister($db, $month, $year, $site_id) {
    try {
        $is_all = (empty($site_id) || $site_id === 'all') ? 1 : 0;
        
        $sql = "
            SELECT u.id as user_id, u.name, u.username, u.site_id as user_site_id, 
                   COALESCE(s.site_name, 'No Site Assigned') as site_name, 
                   a.date, a.status
            FROM users u
            LEFT JOIN sites s ON u.site_id = s.id
            LEFT JOIN attendences a ON u.id = a.user_id 
                 AND MONTH(a.date) = :month AND YEAR(a.date) = :year
            WHERE (u.site_id = :site_id OR :site_id_all = 1)
              AND u.role = 'user'
            ORDER BY s.site_name ASC, u.name ASC, a.date ASC
        ";
        
        $stmt = $db->prepare($sql);
        $stmt->execute([
            ':month' => $month,
            ':year' => $year,
            ':site_id' => $site_id,
            ':site_id_all' => $is_all
        ]);

        return [
            "status" => true,
            "data" => $stmt->fetchAll(PDO::FETCH_ASSOC)
        ];
    } catch (PDOException $e) {
        return [
            "status" => false,
            "message" => "Failed to fetch attendance register: " . $e->getMessage()
        ];
    }
}
