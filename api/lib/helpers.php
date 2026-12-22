<?php
declare(strict_types=1);

function send_cors(array $CONFIG): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $app = rtrim((string)$CONFIG['app_url'], '/');
    $allowed = [$app];
    // Local Vite defaults during development
    $allowed[] = 'http://localhost:5173';
    $allowed[] = 'http://localhost:5180';
    $allowed[] = 'http://127.0.0.1:5173';

    if ($origin !== '' && in_array($origin, $allowed, true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
    }

    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');

    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function json_body(): array
{
    $raw = file_get_contents('php://input') ?: '';
    if ($raw === '') {
        return [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function respond(mixed $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(string $code, int $status = 400, ?string $message = null): never
{
    respond(['error' => $code, 'message' => $message ?? $code], $status);
}

function uuid_v4(): string
{
    $bytes = random_bytes(16);
    $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
    $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
    $hex = bin2hex($bytes);
    return sprintf(
        '%s-%s-%s-%s-%s',
        substr($hex, 0, 8),
        substr($hex, 8, 4),
        substr($hex, 12, 4),
        substr($hex, 16, 4),
        substr($hex, 20, 12)
    );
}

function setting(PDO $pdo, string $key, string $default = ''): string
{
    $stmt = $pdo->prepare('SELECT setting_value FROM app_settings WHERE setting_key = ? LIMIT 1');
    $stmt->execute([$key]);
    $row = $stmt->fetch();
    return $row ? (string)$row['setting_value'] : $default;
}

function set_setting(PDO $pdo, string $key, string $value): void
{
    $pdo->prepare(
        'INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)'
    )->execute([$key, $value]);
}

function email_allowed(PDO $pdo, string $email): bool
{
    $domain = strtolower(trim(setting($pdo, 'allowed_email_domain', '')));
    if ($domain === '') {
        return true;
    }
    return str_ends_with(strtolower(trim($email)), '@' . $domain);
}

function profile_row_to_api(array $row): array
{
    return [
        'id' => $row['id'],
        'email' => $row['email'],
        'firstName' => $row['first_name'],
        'lastName' => $row['last_name'],
        'role' => $row['role'],
    ];
}

/**
 * Google's return address: the site's origin plus the API path. app_url may already
 * hold the subfolder (https://site.edu/arduino-sensor-lab) and api_base holds it too
 * (/arduino-sensor-lab/api), so only the scheme and host of app_url are used.
 */
function google_redirect_uri(array $CONFIG): string
{
    $u = parse_url((string)$CONFIG['app_url']);
    $origin = ($u['scheme'] ?? 'https') . '://' . ($u['host'] ?? 'localhost') . (isset($u['port']) ? ':' . $u['port'] : '');
    return $origin . rtrim((string)$CONFIG['api_base'], '/') . '/auth/google/callback';
}
