<?php
require_once "../config/db.php";

function createSite($db, $name, $url) {
    try {
        $stmt = $db->prepare(
            "INSERT INTO sites (site_name, site_url) VALUES (:name, :url)"
        );
        $stmt->execute([
            ":name" => $name,
            ":url"  => $url
        ]);

        return [
            "status"  => true,
            "message" => "Site created successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to create site"
        ];
    }
}

function updateSite($db, $id, $name, $url) {
    try {
        $stmt = $db->prepare(
            "UPDATE sites 
             SET site_name = :name, site_url = :url 
             WHERE id = :id"
        );
        $stmt->execute([
            ":id"   => $id,
            ":name" => $name,
            ":url"  => $url
        ]);

        return [
            "status"  => true,
            "message" => "Site updated successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to update site"
        ];
    }
}

function deleteSite($db, $id) {
    try {
        $stmt = $db->prepare(
            "DELETE FROM sites WHERE id = :id"
        );
        $stmt->execute([
            ":id" => $id
        ]);

        return [
            "status"  => true,
            "message" => "Site deleted successfully"
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to delete site"
        ];
    }
}

function getSites($db, $role = 'admin', $assigned_id = null) {
    try {
        if (in_array($role, ['super_admin', 'admin'])) {
            $stmt = $db->query("SELECT * FROM sites ORDER BY id DESC");
            $sites = $stmt->fetchAll();
        } else {
            $stmt = $db->prepare("SELECT * FROM sites WHERE id = :id");
            $stmt->execute([':id' => $assigned_id]);
            $sites = $stmt->fetchAll();
        }

        return [
            "status" => true,
            "data"   => $sites
        ];
    } catch (PDOException $e) {
        return [
            "status"  => false,
            "message" => "Failed to fetch sites"
        ];
    }
}
