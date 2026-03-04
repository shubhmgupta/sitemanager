<?php
require_once "../config/db.php";

/* CREATE ACCOUNT */
function createAccount($db, $site_id, $name, $type, $user_id = null) {
    try {
        $stmt = $db->prepare("
            INSERT INTO accounts (site_id, user_id, name, type)
            VALUES (:site_id, :user_id, :name, :type)
        ");

        $stmt->execute([
            ":site_id" => $site_id,
            ":user_id" => $user_id,
            ":name"    => $name,
            ":type"    => $type
        ]);

        return [
            "status"  => true,
            "message" => "Account created successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Account already exists or invalid data"
        ];
    }
}

/* UPDATE ACCOUNT */
function updateAccount($db, $id, $name, $type, $check_user_id = null) {
    try {
        $sql = "UPDATE accounts SET name = :name, type = :type WHERE id = :id";
        $params = [
            ":id"   => $id,
            ":name" => $name,
            ":type" => $type
        ];

        if ($check_user_id !== null) {
            $sql .= " AND user_id = :user_id";
            $params[':user_id'] = $check_user_id;
        }

        $stmt = $db->prepare($sql);
        $stmt->execute($params);

        if ($stmt->rowCount() === 0 && $check_user_id !== null) {
             // Check if it failed because of ownership or just no changes
             // For simplicity, we might just return success or check further. 
             // But if ownership fails, we ideally want to know.
             // Let's verify if the account exists for this user.
             $check = $db->prepare("SELECT id FROM accounts WHERE id = :id AND user_id = :user_id");
             $check->execute([':id' => $id, ':user_id' => $check_user_id]);
             if (!$check->fetch()) {
                 return [
                     "status"  => false,
                     "message" => "Unauthorized or account not found"
                 ];
             }
        }

        return [
            "status"  => true,
            "message" => "Account updated successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to update account"
        ];
    }
}

/* DELETE ACCOUNT */
function deleteAccount($db, $id) {
    try {
        $stmt = $db->prepare("DELETE FROM accounts WHERE id = :id");
        $stmt->execute([":id" => $id]);

        return [
            "status"  => true,
            "message" => "Account deleted successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Account is in use and cannot be deleted"
        ];
    }
}

/* FETCH ACCOUNTS (SITE-WISE) */
function getAccounts($db, $site_id, $type = null, $user_id = null) {
    try {
        $sql = "
            SELECT 
                a.*, 
                u.name AS user_name,
                (
                    SELECT COALESCE(SUM(amount), 0) 
                    FROM transactions 
                    WHERE to_account_id = a.id
                ) - (
                    SELECT COALESCE(SUM(amount), 0) 
                    FROM transactions 
                    WHERE from_account_id = a.id
                ) AS balance
            FROM accounts a
            LEFT JOIN users u ON a.user_id = u.id
            WHERE a.site_id = :site_id
        ";

        $params = [":site_id" => $site_id];

        if ($type) {
            $sql .= " AND a.type = :type";
            $params[":type"] = $type;
        }

        if ($user_id) {
            $sql .= " AND a.user_id = :user_id";
            $params[":user_id"] = $user_id;
        }

        $sql .= " ORDER BY a.id DESC";

        $stmt = $db->prepare($sql);
        $stmt->execute($params);

        return [
            "status" => true,
            "data"   => $stmt->fetchAll()
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to fetch accounts"
        ];
    }
}

function getAccountBalance($account_id, $db) {
    try {
        $sql = "
            SELECT 
                SUM(CASE WHEN to_account_id = :acc1 THEN amount ELSE 0 END) AS credit,
                SUM(CASE WHEN from_account_id = :acc2 THEN amount ELSE 0 END) AS debit
            FROM transactions
            WHERE from_account_id = :acc3 OR to_account_id = :acc4
        ";
    
        $stmt = $db->prepare($sql);
        $stmt->execute([
            ":acc1" => $account_id,
            ":acc2" => $account_id,
            ":acc3" => $account_id,
            ":acc4" => $account_id
        ]);
        $result = $stmt->fetch();
    
        $credit = $result['credit'] ?? 0;
        $debit  = $result['debit'] ?? 0;
    
        return $credit - $debit;
    } catch (PDOException $e) {
        return 0;
    }
}

/* FETCH ACCOUNT LIST (FOR SELECTION) */
function getAccountList($db, $site_id) {
    try {
        $stmt = $db->prepare("SELECT id, name, type FROM accounts WHERE site_id = :site_id ORDER BY name ASC");
        $stmt->execute([":site_id" => $site_id]);
        return [
            "status" => true,
            "data"   => $stmt->fetchAll()
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to fetch account list"
        ];
    }
}

