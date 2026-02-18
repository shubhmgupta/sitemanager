<?php
require_once "backend/config/db.php";

try {
    // Check if any sites exist
    $sites = $db->query("SELECT * FROM sites")->fetchAll();
    if (!$sites) {
        echo "No sites found. Creating a default site 'Demo Site'...\n";
        $db->exec("INSERT INTO sites (site_name, site_url) VALUES ('Demo Site', 'http://localhost')");
        $site_id = $db->lastInsertId();
    } else {
        $site_id = $sites[0]['id'];
    }

    // Check if any users exist
    $users = $db->query("SELECT * FROM users")->fetchAll();
    if (!$users) {
        echo "No users found. Creating a default admin 'admin' with password 'admin123'...\n";
        $hashed = password_hash('admin123', PASSWORD_DEFAULT);
        $stmt = $db->prepare("INSERT INTO users (name, username, password, site_id, role) VALUES ('Admin', 'admin', ?, ?, 'admin')");
        $stmt->execute([$hashed, $site_id]);
        echo "Default admin created successfully.\n";
    } else {
        echo "Users found:\n";
        foreach ($users as $u) {
            echo "- " . $u['username'] . " (" . $u['role'] . ")\n";
        }
    }
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>
