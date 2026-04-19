<?php
require_once "../middleware/middleware.php";
require_once "../config/db.php";

allowMethods(['POST']);
authRequired();

$data = json_decode(file_get_contents("php://input"), true);
$site_id = $data['site_id'] ?? null;
if ($site_id === 'null' || $site_id === '') $site_id = null;

$role = $_SESSION['role'] ?? 'user';

try {
    $whereSite = "1=1";
    $paramsSite = [];

    $session_site = $_SESSION['site_id'] ?? null;
    if ($session_site === 'null' || $session_site === '') $session_site = null;

    $actual_site = $site_id ? $site_id : $session_site;

    if ($actual_site) {
        $whereSite = "site_id = ?";
        $paramsSite = [$actual_site];
    } else {
        // No site specified (meaning "All Sites").
        // Only allow super_admin and admin to see all sites globally.
        if (!in_array($role, ['super_admin', 'admin'])) {
            // Normal users MUST be bound to their session site.
            $whereSite = "site_id = ?";
            // If they somehow have no session site, they'll query `site_id = NULL` yielding 0 records.
            $paramsSite = [$_SESSION['site_id']];
        } else {
            // Admin / Super Admin viewing all sites
            $whereSite = "1=1";
            $paramsSite = [];
        }
    }

    // Total Users in this site (or all)
    $stmtUsers = $db->prepare("SELECT COUNT(*) as count FROM users WHERE $whereSite OR site_id IS NULL");
    $stmtUsers->execute($paramsSite);
    $totalUsers = $stmtUsers->fetch()['count'];

    // Total Transactions
    $stmtTransactions = $db->prepare("SELECT COUNT(*) as count FROM transactions WHERE $whereSite");
    $stmtTransactions->execute($paramsSite);
    $totalTransactions = $stmtTransactions->fetch()['count'];

    // Total Accounts in this site (they have no site_id in new schema, but we can just count all or link by transaction in future, let's keep all for now since accounts are shared)
    $stmtAccounts = $db->prepare("SELECT COUNT(*) as count FROM accounts");
    $stmtAccounts->execute();
    $totalAccounts = $stmtAccounts->fetch()['count'];

    $transWhereSite = str_replace("site_id", "t.site_id", $whereSite);

    // Recent Transactions
    $stmtTrans = $db->prepare("
        SELECT 
            t.id, t.amount, t.narration, t.bill_url, t.created_at,
            fa.name AS from_account, fa.type AS from_account_type,
            ta.name AS to_account, ta.type AS to_account_type
        FROM transactions t
        JOIN accounts fa ON t.from_account_id = fa.id
        JOIN accounts ta ON t.to_account_id = ta.id
        WHERE $transWhereSite
        ORDER BY t.id DESC LIMIT 5
    ");
    $stmtTrans->execute($paramsSite);
    $recentTransactions = $stmtTrans->fetchAll();

    // Chart Data (Transactions count & amount over time)
    // Today's Transactions (Grouped by Site)
    $stmtToday = $db->prepare("
        SELECT IFNULL(s.site_name, 'Unknown Site') as label, COUNT(t.id) as count, SUM(t.amount) as total_amount
        FROM transactions t
        LEFT JOIN sites s ON t.site_id = s.id
        WHERE $transWhereSite AND DATE(t.created_at) = CURDATE()
        GROUP BY label, s.id
        ORDER BY total_amount DESC
    ");
    $stmtToday->execute($paramsSite);
    $todayStats = $stmtToday->fetchAll(PDO::FETCH_ASSOC);

    // Weekly Transactions (Last 7 Days)
    $stmtWeekly = $db->prepare("
        SELECT IFNULL(s.site_name, 'Unknown Site') as label, COUNT(t.id) as count, SUM(t.amount) as total_amount
        FROM transactions t
        LEFT JOIN sites s ON t.site_id = s.id
        WHERE $transWhereSite AND t.created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
        GROUP BY label, s.id
        ORDER BY total_amount DESC
    ");
    $stmtWeekly->execute($paramsSite);
    $weeklyStats = $stmtWeekly->fetchAll(PDO::FETCH_ASSOC);

    // Monthly Transactions (Last 30 Days)
    $stmtMonthly = $db->prepare("
        SELECT IFNULL(s.site_name, 'Unknown Site') as label, COUNT(t.id) as count, SUM(t.amount) as total_amount
        FROM transactions t
        LEFT JOIN sites s ON t.site_id = s.id
        WHERE $transWhereSite AND t.created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY label, s.id
        ORDER BY total_amount DESC
    ");
    $stmtMonthly->execute($paramsSite);
    $monthlyStats = $stmtMonthly->fetchAll(PDO::FETCH_ASSOC);

    // All Time Transactions (Grouped by Site)
    $stmtAllTime = $db->prepare("
        SELECT IFNULL(s.site_name, 'Unknown Site') as label, COUNT(t.id) as count, SUM(t.amount) as total_amount
        FROM transactions t
        LEFT JOIN sites s ON t.site_id = s.id
        WHERE $transWhereSite
        GROUP BY label, s.id
        ORDER BY total_amount DESC
    ");
    $stmtAllTime->execute($paramsSite);
    $allTimeStats = $stmtAllTime->fetchAll(PDO::FETCH_ASSOC);

    // Site Comparison (All time, or current year)
    $stmtSiteCompare = $db->prepare("
        SELECT s.site_name as name, COUNT(t.id) as count, SUM(t.amount) as total_amount
        FROM sites s
        LEFT JOIN transactions t ON s.id = t.site_id
        WHERE $transWhereSite
        GROUP BY s.id, s.site_name
        ORDER BY total_amount DESC
    ");
    $stmtSiteCompare->execute($paramsSite);
    $siteCompare = $stmtSiteCompare->fetchAll(PDO::FETCH_ASSOC);

    jsonResponse(true, "Dashboard stats fetched", [
        "stats" => [
            ["label" => "Total Users", "value" => $totalUsers, "color" => "bg-gray-700", "trend" => "Active"],
            ["label" => "Total Transactions", "value" => $totalTransactions, "color" => "bg-gray-700", "trend" => "Processed"],
            ["label" => "Total Accounts", "value" => $totalAccounts, "color" => "bg-gray-700", "trend" => "Linked"],
            ["label" => "Recent Transactions", "value" => count($recentTransactions), "color" => "bg-gray-700", "trend" => "Lately"]
        ],
        "recent_transactions" => $recentTransactions,
        "charts" => [
            "all_time" => $allTimeStats,
            "today" => $todayStats,
            "weekly" => $weeklyStats,
            "monthly" => $monthlyStats,
            "siteCompare" => $siteCompare
        ]
    ]);

} catch (PDOException $e) {
    jsonResponse(false, "Failed to fetch dashboard stats: " . $e->getMessage());
}
