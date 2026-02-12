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
            SELECT id, opening_meter, closing_meter, meter_opening_img_url, meter_closing_img_url, record_date, created_at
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

/* FETCH ALL VEHICLE RECORDS WITH FILTERS */
function getAllVehicleRecords($db, $site_id, $vehicle_id = null, $from_date = null, $to_date = null) {
    try {
        $query = "
            SELECT 
                vr.id, 
                vr.vehicle_id,
                v.name as vehicle_name,
                v.number as vehicle_number,
                vr.opening_meter, 
                vr.closing_meter, 
                vr.meter_opening_img_url, 
                vr.meter_closing_img_url, 
                vr.record_date, 
                vr.created_at
            FROM vehicle_records vr
            INNER JOIN vehicles v ON vr.vehicle_id = v.id
            WHERE v.site_id = :site_id
        ";

        $params = [":site_id" => $site_id];

        if ($vehicle_id) {
            $query .= " AND vr.vehicle_id = :vehicle_id";
            $params[":vehicle_id"] = $vehicle_id;
        }

        if ($from_date) {
            $query .= " AND vr.record_date >= :from_date";
            $params[":from_date"] = $from_date;
        }

        if ($to_date) {
            $query .= " AND vr.record_date <= :to_date";
            $params[":to_date"] = $to_date;
        }

        $query .= " ORDER BY vr.record_date DESC, vr.id DESC";

        $stmt = $db->prepare($query);
        $stmt->execute($params);

        return [
            "status" => true,
            "data"   => $stmt->fetchAll()
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to fetch records: " . $e->getMessage()
        ];
    }
}

/* ADD VEHICLE RECORD */
function addVehicleRecord($db, $vehicle_id, $opening, $closing, $date, $opening_img = null, $closing_img = null) {
    try {
        $opening_img_url = null;
        $closing_img_url = null;

        // Handle opening meter image upload
        if ($opening_img && $opening_img['error'] === UPLOAD_ERR_OK) {
            $uploadDir = '../uploads/meter_images/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            $extension = pathinfo($opening_img['name'], PATHINFO_EXTENSION);
            $filename = uniqid('opening_') . '.' . $extension;
            $targetPath = $uploadDir . $filename;

            if (move_uploaded_file($opening_img['tmp_name'], $targetPath)) {
                $opening_img_url = 'uploads/meter_images/' . $filename;
            }
        }

        // Handle closing meter image upload
        if ($closing_img && $closing_img['error'] === UPLOAD_ERR_OK) {
            $uploadDir = '../uploads/meter_images/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            $extension = pathinfo($closing_img['name'], PATHINFO_EXTENSION);
            $filename = uniqid('closing_') . '.' . $extension;
            $targetPath = $uploadDir . $filename;

            if (move_uploaded_file($closing_img['tmp_name'], $targetPath)) {
                $closing_img_url = 'uploads/meter_images/' . $filename;
            }
        }

        $stmt = $db->prepare("
            INSERT INTO vehicle_records 
            (vehicle_id, opening_meter, closing_meter, meter_opening_img_url, meter_closing_img_url, record_date)
            VALUES (:v_id, :opening, :closing, :opening_url, :closing_url, :r_date)
            ON DUPLICATE KEY UPDATE 
            opening_meter = VALUES(opening_meter),
            closing_meter = VALUES(closing_meter),
            meter_opening_img_url = COALESCE(VALUES(meter_opening_img_url), meter_opening_img_url),
            meter_closing_img_url = COALESCE(VALUES(meter_closing_img_url), meter_closing_img_url)
        ");

        $stmt->execute([
            ":v_id"        => $vehicle_id,
            ":opening"     => $opening,
            ":closing"     => $closing,
            ":opening_url" => $opening_img_url,
            ":closing_url" => $closing_img_url,
            ":r_date"      => $date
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
