<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

$configPath = dirname(__DIR__) . '/config.php';
if (!is_file($configPath)) {
    http_response_code(500);
    echo json_encode([
        'error' => 'not_configured',
        'message' => 'Copy api/config.example.php to api/config.php and set database credentials.',
    ]);
    exit;
}

/** @var array<string,mixed> $CONFIG */
$CONFIG = require $configPath;

// Empty api_base / app_url mean "work it out": the same files then run at the root
// of a domain, on a subdomain, or in any subfolder (e.g. /arduino-sensor-lab/api).
$scriptDir = rtrim(str_replace('\\', '/', dirname((string)($_SERVER['SCRIPT_NAME'] ?? '/index.php'))), '/');
if (trim((string)($CONFIG['api_base'] ?? '')) === '') {
    $CONFIG['api_base'] = $scriptDir;
}
if (trim((string)($CONFIG['app_url'] ?? '')) === '') {
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
    $siteDir = rtrim(str_replace('\\', '/', dirname((string)$CONFIG['api_base'])), '/');
    $CONFIG['app_url'] = ($https ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . $siteDir;
}

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';

start_app_session($CONFIG);
send_cors($CONFIG);
