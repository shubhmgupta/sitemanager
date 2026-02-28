<?php
require_once "../middleware/middleware.php";
require_once "../config/db.php";

allowMethods(['POST']);
authRequired();
siteRequired();

$site_id = $_SESSION['site_id'];

try {
    // Total Users in this site
    $stmtUsers = $db->prepare("SELECT COUNT(*) as count FROM users WHERE site_id = ?");
    $stmtUsers->execute([$site_id]);
    $totalUsers = $stmtUsers->fetch()['count'];

    // Total Vehicles in this site
    $stmtVehicles = $db->prepare("SELECT COUNT(*) as count FROM vehicles WHERE site_id = ?");
    $stmtVehicles->execute([$site_id]);
    $totalVehicles = $stmtVehicles->fetch()['count'];

    // Total Accounts in this site
    $stmtAccounts = $db->prepare("SELECT COUNT(*) as count FROM accounts WHERE site_id = ?");
    $stmtAccounts->execute([$site_id]);
    $totalAccounts = $stmtAccounts->fetch()['count'];

    // Recent Transactions
    $stmtTrans = $db->prepare("
        SELECT 
            t.id, t.amount, t.narration, t.bill_url, t.created_at,
            fa.name AS from_account, fa.type AS from_account_type,
            ta.name AS to_account, ta.type AS to_account_type
        FROM transactions t
        JOIN accounts fa ON t.from_account_id = fa.id
        JOIN accounts ta ON t.to_account_id = ta.id
        WHERE t.site_id = ?
        ORDER BY t.id DESC LIMIT 5
    ");
    $stmtTrans->execute([$site_id]);
    $recentTransactions = $stmtTrans->fetchAll();

    jsonResponse(true, "Dashboard stats fetched", [
        "stats" => [
            ["label" => "Total Users", "value" => $totalUsers, "color" => "bg-gray-700", "trend" => "Active"],
            ["label" => "Total Vehicles", "value" => $totalVehicles, "color" => "bg-gray-700", "trend" => "In use"],
            ["label" => "Total Accounts", "value" => $totalAccounts, "color" => "bg-gray-700", "trend" => "Linked"],
            ["label" => "Recent Transactions", "value" => count($recentTransactions), "color" => "bg-gray-700", "trend" => "Lately"]
        ],
        "recent_transactions" => $recentTransactions
    ]);

} catch (PDOException $e) {
    jsonResponse(false, "Failed to fetch dashboard stats: " . $e->getMessage());
}
