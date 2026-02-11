<?php

function addPayment($conn, $data) {
    $sql = "INSERT INTO transactions 
            (account_id, user_id, site_id, amount, type, remark, created_at)
            VALUES (?, ?, ?, ?, ?, ?, NOW())";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        return false;
    }

    $stmt->bind_param(
        "iiidss",
        $data['account_id'],
        $data['user_id'],
        $data['site_id'],
        $data['amount'],
        $data['type'],   // credit | debit
        $data['remark']
    );

    return $stmt->execute();
}

function getPaymentsByAccount($conn, $account_id) {
    $sql = "SELECT * FROM transactions 
            WHERE account_id = ?
            ORDER BY created_at DESC";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $account_id);
    $stmt->execute();

    return $stmt->get_result();
}

function deletePayment($conn, $transaction_id) {
    $sql = "DELETE FROM transactions WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $transaction_id);

    return $stmt->execute();
}
