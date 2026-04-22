<?php
require_once "../config/db.php";

function createUser($db, $name, $username, $password, $site_id, $role = 'user') {
    try {
        $hash = password_hash($password, PASSWORD_BCRYPT);
        $site_id = ($site_id === '') ? null : $site_id;

        $stmt = $db->prepare("
            INSERT INTO users (name, username, password, site_id, role)
            VALUES (:name, :username, :password, :site_id, :role)
        ");

        $stmt->execute([
            ":name"     => $name,
            ":username" => $username,
            ":password" => $hash,
            ":site_id"  => $site_id,
            ":role"     => $role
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

function updateUser($db, $id, $name, $username, $site_id, $role = 'user') {
    try {
        $site_id = ($site_id === '') ? null : $site_id;

        $stmt = $db->prepare("
            UPDATE users 
            SET name = :name,
                username = :username,
                site_id = :site_id,
                role = :role
            WHERE id = :id
        ");

        $stmt->execute([
            ":id"       => $id,
            ":name"     => $name,
            ":username" => $username,
            ":site_id"  => $site_id,
            ":role"     => $role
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

function getUsers($db) {
    try {
        $sql = "
            SELECT 
                u.id, u.name, u.username, u.role, u.site_id, s.site_name AS site_name
            FROM users u
            LEFT JOIN sites s ON u.site_id = s.id
        ";

        $params = [];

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

function generateUniqueUsername($db, $name) {
    try {
        $baseUsername = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $name));
        $username = $baseUsername;
        
        if (empty($baseUsername)) {
            return ["status" => true, "username" => ""];
        }

        $counter = 1;
        while (true) {
            $stmt = $db->prepare("SELECT COUNT(*) FROM users WHERE username = :username");
            $stmt->execute([":username" => $username]);
            $count = $stmt->fetchColumn();

            if ($count == 0) {
                break;
            }
            $username = $baseUsername . $counter;
            $counter++;
        }

        return [
            "status"   => true,
            "username" => $username
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Database error checking username"
        ];
    }
}
