<?php require '../backend/config/db.php'; print_r($db->query('SELECT MIN(created_at), MAX(created_at) FROM transactions')->fetch(PDO::FETCH_ASSOC));
