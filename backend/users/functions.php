<?php
require_once "../config/db.php";

function createUser($db, $name, $username, $password, $site_id) {
    try {
        $hash = password_hash($password, PASSWORD_BCRYPT);

        $stmt = $db->prepare("
            INSERT INTO users (name, username, password, site_id)
            VALUES (:name, :username, :password, :site_id)
        ");

        $stmt->execute([
            ":name"     => $name,
            ":username" => $username,
            ":password" => $hash,
            ":site_id"  => $site_id
        ]);

        return [
            "status"  => true,
            "message" => "User created successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Username already exists or invalid data"
        ];
    }
}

function updateUser($db, $id, $name, $username, $site_id) {
    try {
        $stmt = $db->prepare("
            UPDATE users 
            SET name = :name,
                username = :username,
                site_id = :site_id
            WHERE id = :id
        ");

        $stmt->execute([
            ":id"       => $id,
            ":name"     => $name,
            ":username" => $username,
            ":site_id"  => $site_id
        ]);

        return [
            "status"  => true,
            "message" => "User updated successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to update user"
        ];
    }
}

function deleteUser($db, $id) {
    try {
        $stmt = $db->prepare("DELETE FROM users WHERE id = :id");
        $stmt->execute([":id" => $id]);

        return [
            "status"  => true,
            "message" => "User deleted successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to delete user"
        ];
    }
}

function getUsers($db, $site_id = null) {
    try {
        $sql = "
            SELECT 
                u.id, u.name, u.username, s.site_name AS site_name,
                (
                    SELECT COALESCE(SUM(t.amount), 0)
                    FROM transactions t
                    JOIN accounts a ON t.to_account_id = a.id
                    WHERE a.user_id = u.id AND a.type = 'user'
                ) - (
                    SELECT COALESCE(SUM(t.amount), 0)
                    FROM transactions t
                    JOIN accounts a ON t.from_account_id = a.id
                    WHERE a.user_id = u.id AND a.type = 'user'
                ) AS balance
            FROM users u
            JOIN sites s ON u.site_id = s.id
        ";

        $params = [];
        if ($site_id) {
            $sql .= " WHERE u.site_id = :site_id";
            $params[":site_id"] = $site_id;
        }

        $sql .= " ORDER BY u.id DESC";

        $stmt = $db->prepare($sql);
        $stmt->execute($params);

        return [
            "status" => true,
            "data"   => $stmt->fetchAll()
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to fetch users"
        ];
    }
}
