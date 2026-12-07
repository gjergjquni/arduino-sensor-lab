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

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';

start_app_session($CONFIG);
send_cors($CONFIG);
