<?php
require_once "../config/db.php";

/* FETCH ALL PAYMENT MODES */
function getPaymentModes($db) {
    try {
        $stmt = $db->query("SELECT id, name FROM payment_modes ORDER BY id ASC");
        return [
            "status" => true,
            "data"   => $stmt->fetchAll()
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to fetch payment modes"
        ];
    }
}

/* ADD PAYMENT MODE */
function addPaymentMode($db, $name) {
    try {
        $stmt = $db->prepare("INSERT INTO payment_modes (name) VALUES (:name)");
        $stmt->execute([":name" => trim($name)]);
        return [
            "status"  => true,
            "message" => "Payment mode added successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to add payment mode"
        ];
    }
}

/* UPDATE PAYMENT MODE */
function updatePaymentMode($db, $id, $name) {
    try {
        $stmt = $db->prepare("UPDATE payment_modes SET name = :name WHERE id = :id");
        $stmt->execute([
            ":name" => trim($name),
            ":id"   => $id
        ]);
        return [
            "status"  => true,
            "message" => "Payment mode updated successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to update payment mode"
        ];
    }
}

/* DELETE PAYMENT MODE */
function deletePaymentMode($db, $id) {
    try {
        // Check if payment mode is used in any transaction
        $check = $db->prepare("SELECT COUNT(*) as cnt FROM transactions WHERE payment_mode_id = :id");
        $check->execute([":id" => $id]);
        $row = $check->fetch();
        if ($row['cnt'] > 0) {
            return [
                "status"  => false,
                "message" => "Cannot delete: this payment mode is used in " . $row['cnt'] . " transaction(s)"
            ];
        }

        $stmt = $db->prepare("DELETE FROM payment_modes WHERE id = :id");
        $stmt->execute([":id" => $id]);
        return [
            "status"  => true,
            "message" => "Payment mode deleted successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to delete payment mode"
        ];
    }
}
