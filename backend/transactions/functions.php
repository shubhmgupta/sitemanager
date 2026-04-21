<?php
require_once __DIR__ . "/../config/db.php";

/* CREATE TRANSACTION (DOUBLE ENTRY) */
function createTransaction($db, $site_id, $from_account, $to_account, $amount, $payment_mode_id, $narration = null, $created_by = null, $bill_file = null, $transaction_date = null) {

    if ($from_account == $to_account) {
        return [
            "status" => false,
            "message" => "From and To accounts cannot be same"
        ];
    }

    $bill_url = null;
    if ($bill_file && $bill_file['error'] === UPLOAD_ERR_OK) {
        $uploadDir = '../uploads/bills/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }

        $extension = pathinfo($bill_file['name'], PATHINFO_EXTENSION);
        $filename = uniqid('bill_') . '.' . $extension;
        $targetPath = $uploadDir . $filename;

        if (move_uploaded_file($bill_file['tmp_name'], $targetPath)) {
            $bill_url = 'uploads/bills/' . $filename;
        }
    }

    try {
        $db->beginTransaction();

        if ($transaction_date) {
            $stmt = $db->prepare("
                INSERT INTO transactions 
                (site_id, from_account_id, to_account_id, amount, payment_mode_id, narration, created_by, bill_url, created_at)
                VALUES (:site_id, :from_acc, :to_acc, :amount, :pmode, :narration, :created_by, :bill_url, :created_at)
            ");
            $params = [
                ":site_id"    => $site_id,
                ":from_acc"   => $from_account,
                ":to_acc"     => $to_account,
                ":amount"     => $amount,
                ":pmode"      => $payment_mode_id,
                ":narration"  => $narration,
                ":created_by" => $created_by,
                ":bill_url"   => $bill_url,
                ":created_at" => $transaction_date . ' ' . date('H:i:s')
            ];
        } else {
            $stmt = $db->prepare("
                INSERT INTO transactions 
                (site_id, from_account_id, to_account_id, amount, payment_mode_id, narration, created_by, bill_url)
                VALUES (:site_id, :from_acc, :to_acc, :amount, :pmode, :narration, :created_by, :bill_url)
            ");
            $params = [
                ":site_id"    => $site_id,
                ":from_acc"   => $from_account,
                ":to_acc"     => $to_account,
                ":amount"     => $amount,
                ":pmode"      => $payment_mode_id,
                ":narration"  => $narration,
                ":created_by" => $created_by,
                ":bill_url"   => $bill_url
            ];
        }

        $stmt->execute($params);

        $db->commit();

        return [
            "status"  => true,
            "message" => "Transaction recorded successfully"
        ];

    } catch (PDOException $e) {
        $db->rollBack();
        return [
            "status"  => false,
            "message" => "Failed to record transaction: " . $e->getMessage()
        ];
    }
}

/* FETCH TRANSACTIONS (SITE-WISE) */
function getTransactions($db, $site_id, $from_date = null, $to_date = null, $account_id = null, $creator_role = null, $filter_from_account = null, $filter_to_account = null) {
    try {
        $sql = "
            SELECT 
                t.id,
                t.site_id,
                t.amount,
                t.narration,
                t.bill_url,
                t.created_at,
                fa.name AS from_account,
                fa.type AS from_account_type,
                ta.name AS to_account,
                ta.type AS to_account_type,
                pm.name AS payment_mode,
                t.from_account_id,
                t.to_account_id,
                t.payment_mode_id,
                s.site_name,
                u.name AS created_by_name,
                u.role AS created_by_role
            FROM transactions t
            LEFT JOIN accounts fa ON t.from_account_id = fa.id
            LEFT JOIN accounts ta ON t.to_account_id = ta.id
            LEFT JOIN payment_modes pm ON t.payment_mode_id = pm.id
            LEFT JOIN sites s ON t.site_id = s.id
            LEFT JOIN users u ON t.created_by = u.id
            WHERE 1=1
        ";

        $params = [];

        if ($site_id && $site_id !== 'all') {
            $sql .= " AND t.site_id = :site_id";
            $params[":site_id"] = $site_id;
        }

        if ($from_date && $from_date !== '') {
            $sql .= " AND DATE(t.created_at) >= :from_date";
            $params[":from_date"] = $from_date;
        }

        if ($to_date && $to_date !== '') {
            $sql .= " AND DATE(t.created_at) <= :to_date";
            $params[":to_date"] = $to_date;
        }

        if ($account_id !== null && $account_id !== '' && $account_id !== 'all') {
            $sql .= " AND (t.from_account_id = :acc_id1 OR t.to_account_id = :acc_id2)";
            $params[":acc_id1"] = $account_id;
            $params[":acc_id2"] = $account_id;
        }

        if ($filter_from_account !== null && $filter_from_account !== '') {
            $sql .= " AND t.from_account_id = :filter_from";
            $params[":filter_from"] = $filter_from_account;
        }

        if ($filter_to_account !== null && $filter_to_account !== '') {
            $sql .= " AND t.to_account_id = :filter_to";
            $params[":filter_to"] = $filter_to_account;
        }

        if ($creator_role) {
            $sql .= " AND u.role = :creator_role";
            $params[":creator_role"] = $creator_role;
        }

        $sql .= " ORDER BY t.created_at DESC, t.id DESC";

        $stmt = $db->prepare($sql);
        $stmt->execute($params);

        return [
            "status" => true,
            "data"   => $stmt->fetchAll()
        ];

    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to fetch transactions: " . $e->getMessage()
        ];
    }
}
/* FETCH ALL TRANSACTIONS ACROSS ANY SITE (ADMIN GLOBAL VIEW) */
function getAllAdminTransactions($db, $from_date = null, $to_date = null, $account_id = null, $site_id = null) {
    try {
        $sql = "
            SELECT 
                t.id,
                t.site_id,
                t.amount,
                t.narration,
                t.bill_url,
                t.created_at,
                fa.name AS from_account,
                fa.type AS from_account_type,
                ta.name AS to_account,
                ta.type AS to_account_type,
                pm.name AS payment_mode,
                t.from_account_id,
                t.to_account_id,
                t.payment_mode_id,
                s.site_name,
                u.name AS created_by_name,
                u.role AS created_by_role
            FROM transactions t
            INNER JOIN sites s ON t.site_id = s.id
            INNER JOIN accounts fa ON t.from_account_id = fa.id
            INNER JOIN accounts ta ON t.to_account_id = ta.id
            INNER JOIN users u ON fa.user_id = u.id
            LEFT JOIN payment_modes pm ON t.payment_mode_id = pm.id
            WHERE u.role IN ('super_admin', 'admin')
        ";

        $params = [];

        if ($from_date && $from_date !== '') {
            $sql .= " AND DATE(t.created_at) >= :from_date";
            $params[":from_date"] = $from_date;
        }

        if ($to_date && $to_date !== '') {
            $sql .= " AND DATE(t.created_at) <= :to_date";
            $params[":to_date"] = $to_date;
        }

        if ($site_id && $site_id !== '' && $site_id !== 'all') {
            $sql .= " AND t.site_id = :site_id";
            $params[":site_id"] = $site_id;
        }

        if ($account_id !== null && $account_id !== '' && $account_id !== 'all') {
            $sql .= " AND (t.from_account_id = :acc_id1 OR t.to_account_id = :acc_id2)";
            $params[":acc_id1"] = $account_id;
            $params[":acc_id2"] = $account_id;
        }

        $sql .= " ORDER BY t.created_at DESC, t.id DESC";

        $stmt = $db->prepare($sql);
        $stmt->execute($params);

        return [
            "status" => true,
            "data"   => $stmt->fetchAll()
        ];

    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to fetch all admin transactions: " . $e->getMessage()
        ];
    }
}
/* FETCH ACCOUNT LEDGER */
function getAccountLedger($db, $site_id, $account_id, $from_date = null, $to_date = null) {
    try {
        // 1. Calculate Opening Balance (Sum before from_date)
        $openingBalance = 0;
        if ($from_date) {
            $sqlOp = "
                SELECT 
                    SUM(CASE WHEN to_account_id = :acc_c THEN amount ELSE 0 END) AS credit,
                    SUM(CASE WHEN from_account_id = :acc_d THEN amount ELSE 0 END) AS debit
                FROM transactions
                WHERE (from_account_id = :f_acc OR to_account_id = :t_acc)
                AND DATE(created_at) < :from_date
            ";
            $paramsOp = [
                ":acc_c"     => $account_id,
                ":acc_d"     => $account_id,
                ":f_acc"     => $account_id,
                ":t_acc"     => $account_id,
                ":from_date" => $from_date
            ];
            if ($site_id) {
                $sqlOp .= " AND site_id = :site_id";
                $paramsOp[":site_id"] = $site_id;
            }
            $stmtOp = $db->prepare($sqlOp);
            $stmtOp->execute($paramsOp);
            $resOp = $stmtOp->fetch();
            $openingBalance = ($resOp['credit'] ?? 0) - ($resOp['debit'] ?? 0);
        }

        // 2. Fetch Transactions in range
        $sql = "
            SELECT 
                t.id,
                t.amount,
                t.narration,
                t.bill_url,
                t.created_at,
                CASE 
                    WHEN t.to_account_id = :t_acc1 THEN 'credit'
                    ELSE 'debit'
                END AS entry_type
            FROM transactions t
            WHERE (t.from_account_id = :f_acc1 OR t.to_account_id = :t_acc2)
        ";

        $params = [
            ":f_acc1"     => $account_id,
            ":t_acc1"     => $account_id,
            ":t_acc2"     => $account_id
        ];

        if ($site_id) {
            $sql .= " AND t.site_id = :site_id";
            $params[":site_id"] = $site_id;
        }

        if ($from_date) {
            $sql .= " AND DATE(t.created_at) >= :from_date";
            $params[":from_date"] = $from_date;
        }

        if ($to_date) {
            $sql .= " AND DATE(t.created_at) <= :to_date";
            $params[":to_date"] = $to_date;
        }

        $sql .= " ORDER BY t.created_at DESC, t.id DESC";

        $stmt = $db->prepare($sql);
        $stmt->execute($params);

        return [
            "status" => true,
            "opening_balance" => (float)$openingBalance,
            "data"   => $stmt->fetchAll()
        ];

    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to fetch ledger"
        ];
    }
}

/* FETCH PAYMENT MODES */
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

/* DELETE TRANSACTION */
function deleteTransaction($db, $id) {
    try {
        // Optionally, check if the transaction exists and fetch bill URL to delete it
        // For now, let's keep it simple and just delete from DB.
        
        $stmt = $db->prepare("DELETE FROM transactions WHERE id = :id");
        $stmt->execute([':id' => $id]);
        
        if ($stmt->rowCount() > 0) {
            return [
                "status"  => true,
                "message" => "Transaction deleted successfully"
            ];
        } else {
             return [
                "status"  => false,
                "message" => "Transaction not found"
            ];
        }

    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to delete transaction"
        ];
    }
}

/* UPDATE TRANSACTION */
function updateTransaction($db, $id, $site_id, $from_account, $to_account, $amount, $payment_mode_id, $narration = null, $bill_file = null, $transaction_date = null) {
    if ($from_account == $to_account) {
        return [
            "status" => false,
            "message" => "From and To accounts cannot be same"
        ];
    }

    $bill_url_update = "";
    $bill_url = null;
    if ($bill_file && $bill_file['error'] === UPLOAD_ERR_OK) {
        $uploadDir = '../uploads/bills/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }

        $extension = pathinfo($bill_file['name'], PATHINFO_EXTENSION);
        $filename = uniqid('bill_') . '.' . $extension;
        $targetPath = $uploadDir . $filename;

        if (move_uploaded_file($bill_file['tmp_name'], $targetPath)) {
            $bill_url = 'uploads/bills/' . $filename;
            $bill_url_update = ", bill_url = :bill_url";
        }
    }

    try {
        $db->beginTransaction();

        $sql = "UPDATE transactions SET
                site_id = :site_id,
                from_account_id = :from_acc,
                to_account_id = :to_acc,
                amount = :amount,
                payment_mode_id = :pmode,
                narration = :narration" . $bill_url_update;

        $params = [
            ":id"         => $id,
            ":site_id"    => $site_id,
            ":from_acc"   => $from_account,
            ":to_acc"     => $to_account,
            ":amount"     => $amount,
            ":pmode"      => $payment_mode_id,
            ":narration"  => $narration
        ];

        if ($transaction_date) {
            $sql .= ", created_at = :created_at";
            $params[":created_at"] = $transaction_date . ' ' . date('H:i:s');
        }

        if ($bill_url) {
            $params[":bill_url"] = $bill_url;
        }

        $sql .= " WHERE id = :id";

        $stmt = $db->prepare($sql);
        $stmt->execute($params);

        $db->commit();

        return [
            "status"  => true,
            "message" => "Transaction updated successfully"
        ];

    } catch (PDOException $e) {
        $db->rollBack();
        return [
            "status"  => false,
            "message" => "Failed to update transaction: " . $e->getMessage()
        ];
    }
}
