<?php
require_once "../config/db.php";

/* CREATE VEHICLE */
function createVehicle($db, $site_id, $name, $number) {
    try {
        $stmt = $db->prepare("
            INSERT INTO vehicles (site_id, name, number)
            VALUES (:site_id, :name, :number)
        ");

        $stmt->execute([
            ":site_id" => $site_id,
            ":name"    => $name,
            ":number"  => $number
        ]);

        return [
            "status"  => true,
            "message" => "Vehicle added successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Vehicle already exists or invalid data"
        ];
    }
}

/* UPDATE VEHICLE */
function updateVehicle($db, $id, $site_id, $name, $number) {
    try {
        $stmt = $db->prepare("
            UPDATE vehicles 
            SET name = :name, number = :number
            WHERE id = :id AND site_id = :site_id
        ");

        $stmt->execute([
            ":id"      => $id,
            ":site_id" => $site_id,
            ":name"    => $name,
            ":number"  => $number
        ]);

        return [
            "status"  => true,
            "message" => "Vehicle updated successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to update vehicle"
        ];
    }
}

/* DELETE VEHICLE */
function deleteVehicle($db, $id, $site_id) {
    try {
        $stmt = $db->prepare("
            DELETE FROM vehicles 
            WHERE id = :id AND site_id = :site_id
        ");

        $stmt->execute([
            ":id"      => $id,
            ":site_id" => $site_id
        ]);

        return [
            "status"  => true,
            "message" => "Vehicle deleted successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Vehicle is in use and cannot be deleted"
        ];
    }
}

/* FETCH VEHICLES */
function getVehicles($db, $site_id) {
    try {
        $stmt = $db->prepare("
            SELECT id, name, number, created_at
            FROM vehicles
            WHERE site_id = :site_id
            ORDER BY id DESC
        ");
        $stmt->execute([":site_id" => $site_id]);

        return [
            "status" => true,
            "data"   => $stmt->fetchAll()
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to fetch vehicles"
        ];
    }
}

/* FETCH VEHICLE RECORDS */
function getVehicleRecords($db, $vehicle_id) {
    try {
        $stmt = $db->prepare("
            SELECT id, opening_meter, closing_meter, screenshot_url, record_date, created_at
            FROM vehicle_records
            WHERE vehicle_id = :v_id
            ORDER BY record_date DESC, id DESC
        ");
        $stmt->execute([":v_id" => $vehicle_id]);

        return [
            "status" => true,
            "data"   => $stmt->fetchAll()
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to fetch records"
        ];
    }
}

/* ADD VEHICLE RECORD */
function addVehicleRecord($db, $vehicle_id, $opening, $closing, $date, $file = null) {
    try {
        $screenshot_url = null;

        if ($file && $file['error'] === UPLOAD_ERR_OK) {
            $uploadDir = '../uploads/screenshots/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
            $filename = uniqid('meter_') . '.' . $extension;
            $targetPath = $uploadDir . $filename;

            if (move_uploaded_file($file['tmp_name'], $targetPath)) {
                $screenshot_url = 'uploads/screenshots/' . $filename;
            }
        }

        $stmt = $db->prepare("
            INSERT INTO vehicle_records 
            (vehicle_id, opening_meter, closing_meter, screenshot_url, record_date)
            VALUES (:v_id, :opening, :closing, :url, :r_date)
            ON DUPLICATE KEY UPDATE 
            opening_meter = VALUES(opening_meter),
            closing_meter = VALUES(closing_meter),
            screenshot_url = COALESCE(VALUES(screenshot_url), screenshot_url)
        ");

        $stmt->execute([
            ":v_id"    => $vehicle_id,
            ":opening" => $opening,
            ":closing" => $closing,
            ":url"     => $screenshot_url,
            ":r_date"  => $date
        ]);

        return [
            "status"  => true,
            "message" => "Record saved successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to save record: " . $e->getMessage()
        ];
    }
}
