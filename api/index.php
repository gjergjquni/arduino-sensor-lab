<?php
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';

/** @var array<string,mixed> $CONFIG */
$pdo = db($CONFIG);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Route from query (?r=) or PATH_INFO / rewritten URI
$route = $_GET['r'] ?? '';
if ($route === '') {
    $uri = $_SERVER['REQUEST_URI'] ?? '/';
    $path = parse_url($uri, PHP_URL_PATH) ?: '/';
    $base = rtrim((string)($CONFIG['api_base'] ?? '/api'), '/');
    if ($base !== '' && str_starts_with($path, $base)) {
        $path = substr($path, strlen($base)) ?: '/';
    }
    $route = trim($path, '/');
}
$route = trim((string)$route, '/');
$parts = $route === '' ? [] : explode('/', $route);
$head = $parts[0] ?? '';

try {
    match (true) {
        $head === '' && $method === 'GET' => respond([
            'ok' => true,
            'name' => 'LabTrack PHP API',
            'mode' => 'php',
        ]),

        $head === 'me' && $method === 'GET' => handle_me($pdo),
        $head === 'auth' && ($parts[1] ?? '') === 'sign-in' && $method === 'POST' => handle_sign_in($pdo),
        $head === 'auth' && ($parts[1] ?? '') === 'sign-up' && $method === 'POST' => handle_sign_up($pdo),
        $head === 'auth' && ($parts[1] ?? '') === 'sign-out' && $method === 'POST' => handle_sign_out(),
        $head === 'auth' && ($parts[1] ?? '') === 'google' && ($parts[2] ?? '') === 'start' && $method === 'GET'
            => handle_google_start($CONFIG, $pdo),
        $head === 'auth' && ($parts[1] ?? '') === 'google' && ($parts[2] ?? '') === 'callback' && $method === 'GET'
            => handle_google_callback($CONFIG, $pdo),

        $head === 'profiles' && $method === 'GET' => handle_profiles($pdo),
        $head === 'events' && $method === 'GET' => handle_events_list($pdo),
        $head === 'events' && $method === 'POST' => handle_events_append($pdo),

        $head === 'admin' && ($parts[1] ?? '') === 'users' && $method === 'POST' => match ($parts[2] ?? '') {
            'create' => handle_admin_create_user($pdo),
            'update' => handle_admin_update_user($pdo),
            'password' => handle_admin_set_password($pdo),
            'delete' => handle_admin_delete_user($pdo),
            default => fail('not_found', 404),
        },
        $head === 'admin' && ($parts[1] ?? '') === 'settings' && $method === 'GET' => handle_admin_get_settings($pdo),
        $head === 'admin' && ($parts[1] ?? '') === 'settings' && $method === 'POST' => handle_admin_update_settings($pdo),

        default => fail('not_found', 404),
    };
} catch (Throwable $e) {
    fail('unknown', 500, $e->getMessage());
}

function handle_me(PDO $pdo): never
{
    $id = current_user_id();
    if (!$id) {
        respond(['profile' => null]);
    }
    $stmt = $pdo->prepare('SELECT id, email, first_name, last_name, role FROM profiles WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        logout_user();
        respond(['profile' => null]);
    }
    if ($row['role'] !== 'admin' && !email_allowed($pdo, $row['email'])) {
        logout_user();
        fail('domain_not_allowed', 403);
    }
    respond(['profile' => profile_row_to_api($row)]);
}

function handle_sign_in(PDO $pdo): never
{
    $body = json_body();
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $password = (string)($body['password'] ?? '');
    if ($email === '' || $password === '') {
        fail('bad_credentials', 401);
    }
    $user = find_profile_by_email($pdo, $email);
    if (!$user || empty($user['password_hash']) || !password_verify($password, $user['password_hash'])) {
        fail('bad_credentials', 401);
    }
    // Admins are exempt so a domain setting can never lock them out.
    if ($user['role'] !== 'admin' && !email_allowed($pdo, $email)) {
        fail('domain_not_allowed', 403);
    }
    login_user($user['id']);
    respond(['profile' => profile_row_to_api($user)]);
}

function handle_sign_up(PDO $pdo): never
{
    $body = json_body();
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $password = (string)($body['password'] ?? '');
    $first = trim((string)($body['firstName'] ?? ''));
    $last = trim((string)($body['lastName'] ?? ''));
    $role = (string)($body['role'] ?? 'student');
    $code = trim((string)($body['professorCode'] ?? ''));

    if ($first === '' || $last === '') {
        fail('missing_name', 422);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        fail('bad_credentials', 422);
    }
    if (!email_allowed($pdo, $email)) {
        fail('domain_not_allowed', 403);
    }
    if (strlen($password) < 6) {
        fail('weak_password', 422);
    }
    if ($role !== 'student' && $role !== 'professor') {
        $role = 'student';
    }
    if ($role === 'professor') {
        $expected = setting($pdo, 'professor_code', 'PROF-2026');
        if ($code === '' || !hash_equals($expected, $code)) {
            fail('bad_professor_code', 403);
        }
    } else {
        $role = 'student';
    }
    if (find_profile_by_email($pdo, $email)) {
        fail('email_taken', 409);
    }

    $id = uuid_v4();
    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare(
        'INSERT INTO profiles (id, email, password_hash, first_name, last_name, role) VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([$id, $email, $hash, $first, $last, $role]);
    login_user($id);
    respond([
        'profile' => [
            'id' => $id,
            'email' => $email,
            'firstName' => $first,
            'lastName' => $last,
            'role' => $role,
        ],
        'needsConfirmation' => false,
    ], 201);
}

function handle_sign_out(): never
{
    logout_user();
    respond(['ok' => true]);
}

function handle_profiles(PDO $pdo): never
{
    $me = require_user($pdo);
    if (is_staff($me['role'])) {
        $rows = $pdo->query('SELECT id, email, first_name, last_name, role FROM profiles ORDER BY last_name, first_name')->fetchAll();
    } else {
        $stmt = $pdo->prepare(
            "SELECT id, email, first_name, last_name, role FROM profiles
             WHERE id = ? OR role IN ('professor', 'admin')
             ORDER BY last_name, first_name"
        );
        $stmt->execute([$me['id']]);
        $rows = $stmt->fetchAll();
    }
    respond(['profiles' => array_map('profile_row_to_api', $rows)]);
}

function handle_events_list(PDO $pdo): never
{
    require_user($pdo);
    $since = $_GET['since'] ?? null;
    if (is_string($since) && $since !== '') {
        $stmt = $pdo->prepare('SELECT data_json FROM events WHERE at_time > ? ORDER BY at_time ASC, id ASC');
        // Accept ISO strings; MySQL compares DATETIME
        $stmt->execute([str_replace('T', ' ', substr($since, 0, 23))]);
    } else {
        $stmt = $pdo->query('SELECT data_json FROM events ORDER BY at_time ASC, id ASC');
    }
    $events = [];
    foreach ($stmt->fetchAll() as $row) {
        $decoded = json_decode((string)$row['data_json'], true);
        if (is_array($decoded)) {
            $events[] = $decoded;
        }
    }
    respond(['events' => $events]);
}

/**
 * What a student may write without the professor: requests, and taking or
 * returning an item in their own name by scanning its tag (same rule as
 * studentMayAppend in src/lib/labtrack.ts).
 */
function student_may_append(PDO $pdo, string $meId, array $events): bool
{
    $myLoans = [];
    foreach ($events as $ev) {
        if (($ev['type'] ?? '') === 'loan_created' && ($ev['studentId'] ?? '') === $meId) {
            $myLoans[(string) ($ev['loanId'] ?? '')] = true;
        }
    }
    $ownsLoan = static function (string $loanId) use ($pdo, $meId, &$myLoans): bool {
        if ($loanId === '') {
            return false;
        }
        if (isset($myLoans[$loanId])) {
            return true;
        }
        $stmt = $pdo->prepare(
            "SELECT 1 FROM events WHERE type = 'loan_created' AND student_id = ? AND JSON_UNQUOTE(JSON_EXTRACT(data_json, '$.loanId')) = ? LIMIT 1"
        );
        $stmt->execute([$meId, $loanId]);
        return $myLoans[$loanId] = (bool) $stmt->fetchColumn();
    };

    foreach ($events as $ev) {
        if (($ev['by'] ?? '') !== $meId) {
            return false;
        }
        $type = $ev['type'] ?? '';
        if ($type === 'loan_requested' || $type === 'loan_created') {
            if (($ev['studentId'] ?? '') !== $meId) {
                return false;
            }
        } elseif ($type === 'checkout_scan' || $type === 'return_scan') {
            if (!$ownsLoan((string) ($ev['loanId'] ?? ''))) {
                return false;
            }
        } elseif ($type === 'zone_scan') {
            $withReturn = false;
            foreach ($events as $r) {
                if (($r['type'] ?? '') === 'return_scan' && ($r['equipmentId'] ?? '') === ($ev['equipmentId'] ?? '')) {
                    $withReturn = true;
                }
            }
            if (!$withReturn) {
                return false;
            }
        } else {
            return false;
        }
    }
    return true;
}

function handle_events_append(PDO $pdo): never
{
    $me = require_user($pdo);
    $body = json_body();
    $events = $body['events'] ?? null;
    if (!is_array($events) || $events === []) {
        fail('invalid_events', 422);
    }

    $isStaff = is_staff($me['role']);
    foreach ($events as $ev) {
        if (!is_array($ev) || empty($ev['id']) || empty($ev['type']) || empty($ev['at'])) {
            fail('invalid_events', 422);
        }
    }
    if (!$isStaff && !student_may_append($pdo, $me['id'], $events)) {
        fail('forbidden', 403);
    }

    $insert = $pdo->prepare(
        'INSERT INTO events (id, type, at_time, student_id, created_by, data_json) VALUES (?, ?, ?, ?, ?, ?)'
    );
    $pdo->beginTransaction();
    try {
        foreach ($events as $ev) {
            $at = (string)$ev['at'];
            $atMysql = str_replace('T', ' ', substr($at, 0, 23));
            $atMysql = rtrim($atMysql, 'Z');
            $studentId = isset($ev['studentId']) && is_string($ev['studentId']) ? $ev['studentId'] : null;
            // Ensure creator id matches session for server-side integrity
            $ev['by'] = $me['id'];
            $insert->execute([
                (string)$ev['id'],
                (string)$ev['type'],
                $atMysql,
                $studentId,
                $me['id'],
                json_encode($ev, JSON_UNESCAPED_UNICODE),
            ]);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        fail('save_failed', 500, $e->getMessage());
    }
    respond(['ok' => true, 'count' => count($events)], 201);
}

function handle_google_start(array $CONFIG, PDO $pdo): never
{
    $clientId = trim((string)($CONFIG['google_client_id'] ?? ''));
    if ($clientId === '') {
        fail('google_unavailable', 503, 'Google Client ID is not configured in api/config.php');
    }

    $role = ($_GET['role'] ?? 'student') === 'professor' ? 'professor' : 'student';
    $code = trim((string)($_GET['professorCode'] ?? ''));
    if ($role === 'professor') {
        $expected = setting($pdo, 'professor_code', 'PROF-2026');
        if ($code === '' || !hash_equals($expected, $code)) {
            fail('bad_professor_code', 403);
        }
    }

    $state = bin2hex(random_bytes(16));
    $_SESSION['google_oauth'] = [
        'state' => $state,
        'role' => $role,
        'professorCode' => $code,
    ];

    $redirectUri = rtrim((string)$CONFIG['app_url'], '/') . rtrim((string)$CONFIG['api_base'], '/') . '/auth/google/callback';
    $params = http_build_query([
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'scope' => 'openid email profile',
        'state' => $state,
        'access_type' => 'online',
        'prompt' => 'select_account',
    ]);
    // Browser navigation (not XHR)
    header('Content-Type: text/html; charset=utf-8');
    header('Location: https://accounts.google.com/o/oauth2/v2/auth?' . $params);
    exit;
}

function handle_google_callback(array $CONFIG, PDO $pdo): never
{
    $appUrl = rtrim((string)$CONFIG['app_url'], '/');
    $frontError = static function (string $code) use ($appUrl): never {
        header('Location: ' . $appUrl . '/?auth_error=' . urlencode($code));
        exit;
    };

    $clientId = trim((string)($CONFIG['google_client_id'] ?? ''));
    $clientSecret = trim((string)($CONFIG['google_client_secret'] ?? ''));
    if ($clientId === '' || $clientSecret === '') {
        $frontError('google_unavailable');
    }

    $intent = $_SESSION['google_oauth'] ?? null;
    unset($_SESSION['google_oauth']);
    if (!is_array($intent) || ($_GET['state'] ?? '') !== ($intent['state'] ?? null)) {
        $frontError('unknown');
    }
    if (!empty($_GET['error'])) {
        $frontError('google_unavailable');
    }
    $code = (string)($_GET['code'] ?? '');
    if ($code === '') {
        $frontError('google_unavailable');
    }

    $redirectUri = $appUrl . rtrim((string)$CONFIG['api_base'], '/') . '/auth/google/callback';
    $token = google_post('https://oauth2.googleapis.com/token', [
        'code' => $code,
        'client_id' => $clientId,
        'client_secret' => $clientSecret,
        'redirect_uri' => $redirectUri,
        'grant_type' => 'authorization_code',
    ]);
    $access = $token['access_token'] ?? null;
    if (!$access) {
        $frontError('google_unavailable');
    }

    $info = google_get('https://openidconnect.googleapis.com/v1/userinfo', (string)$access);
    $email = strtolower(trim((string)($info['email'] ?? '')));
    $googleId = (string)($info['sub'] ?? '');
    $first = trim((string)($info['given_name'] ?? ''));
    $last = trim((string)($info['family_name'] ?? ''));
    if ($first === '' && !empty($info['name'])) {
        $bits = preg_split('/\s+/', trim((string)$info['name']), 2) ?: [];
        $first = $bits[0] ?? 'User';
        $last = $bits[1] ?? '';
    }
    if ($email === '' || $googleId === '') {
        $frontError('google_unavailable');
    }
    if (!email_allowed($pdo, $email)) {
        $frontError('domain_not_allowed');
    }

    $role = ($intent['role'] ?? 'student') === 'professor' ? 'professor' : 'student';
    if ($role === 'professor') {
        $expected = setting($pdo, 'professor_code', 'PROF-2026');
        if (!hash_equals($expected, (string)($intent['professorCode'] ?? ''))) {
            $frontError('bad_professor_code');
        }
    }

    $stmt = $pdo->prepare('SELECT * FROM profiles WHERE google_id = ? OR email = ? LIMIT 1');
    $stmt->execute([$googleId, $email]);
    $user = $stmt->fetch();

    if ($user) {
        $pdo->prepare('UPDATE profiles SET google_id = COALESCE(google_id, ?), first_name = IF(first_name="",?,first_name), last_name = IF(last_name="",?,last_name) WHERE id = ?')
            ->execute([$googleId, $first, $last, $user['id']]);
        // Upgrade students to professor only when they asked and the code was valid
        if ($role === 'professor' && $user['role'] === 'student') {
            $pdo->prepare("UPDATE profiles SET role = 'professor' WHERE id = ?")->execute([$user['id']]);
            $user['role'] = 'professor';
        }
        login_user($user['id']);
    } else {
        $id = uuid_v4();
        $pdo->prepare(
            'INSERT INTO profiles (id, email, password_hash, first_name, last_name, role, google_id) VALUES (?, ?, NULL, ?, ?, ?, ?)'
        )->execute([$id, $email, $first !== '' ? $first : 'User', $last, $role, $googleId]);
        login_user($id);
    }

    header('Location: ' . $appUrl . '/');
    exit;
}

function google_post(string $url, array $fields): array
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query($fields),
        CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
        CURLOPT_TIMEOUT => 20,
    ]);
    $raw = curl_exec($ch);
    curl_close($ch);
    $data = json_decode((string)$raw, true);
    return is_array($data) ? $data : [];
}

// ---------- Admin ----------

function valid_role(mixed $role): ?string
{
    return in_array($role, ['student', 'professor', 'admin'], true) ? $role : null;
}

function load_profile(PDO $pdo, string $id): array
{
    $stmt = $pdo->prepare('SELECT id, email, first_name, last_name, role FROM profiles WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        fail('not_found', 404);
    }
    return $row;
}

function handle_admin_create_user(PDO $pdo): never
{
    require_admin($pdo);
    $body = json_body();
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $password = (string)($body['password'] ?? '');
    $first = trim((string)($body['firstName'] ?? ''));
    $last = trim((string)($body['lastName'] ?? ''));
    $role = valid_role($body['role'] ?? 'student') ?? 'student';

    if ($first === '' || $last === '') {
        fail('missing_name', 422);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        fail('bad_credentials', 422);
    }
    if (strlen($password) < 6) {
        fail('weak_password', 422);
    }
    if (find_profile_by_email($pdo, $email)) {
        fail('email_taken', 409);
    }

    $id = uuid_v4();
    $pdo->prepare(
        'INSERT INTO profiles (id, email, password_hash, first_name, last_name, role) VALUES (?, ?, ?, ?, ?, ?)'
    )->execute([$id, $email, password_hash($password, PASSWORD_DEFAULT), $first, $last, $role]);
    respond(['profile' => profile_row_to_api(load_profile($pdo, $id))], 201);
}

function handle_admin_update_user(PDO $pdo): never
{
    $me = require_admin($pdo);
    $body = json_body();
    $target = load_profile($pdo, (string)($body['id'] ?? ''));

    $first = array_key_exists('firstName', $body) ? trim((string)$body['firstName']) : $target['first_name'];
    $last = array_key_exists('lastName', $body) ? trim((string)$body['lastName']) : $target['last_name'];
    if ($first === '' || $last === '') {
        fail('missing_name', 422);
    }

    $role = $target['role'];
    if (array_key_exists('role', $body)) {
        $role = valid_role($body['role']) ?? fail('invalid_role', 422);
    }
    if ($role !== $target['role']) {
        // Admins cannot demote themselves, and the system always keeps one admin.
        if ($target['id'] === $me['id'] || ($target['role'] === 'admin' && count_admins($pdo) <= 1)) {
            fail('last_admin', 409);
        }
    }

    $pdo->prepare('UPDATE profiles SET first_name = ?, last_name = ?, role = ? WHERE id = ?')
        ->execute([$first, $last, $role, $target['id']]);
    respond(['profile' => profile_row_to_api(load_profile($pdo, $target['id']))]);
}

function handle_admin_set_password(PDO $pdo): never
{
    require_admin($pdo);
    $body = json_body();
    $target = load_profile($pdo, (string)($body['id'] ?? ''));
    $password = (string)($body['password'] ?? '');
    if (strlen($password) < 6) {
        fail('weak_password', 422);
    }
    $pdo->prepare('UPDATE profiles SET password_hash = ? WHERE id = ?')
        ->execute([password_hash($password, PASSWORD_DEFAULT), $target['id']]);
    respond(['ok' => true]);
}

function handle_admin_delete_user(PDO $pdo): never
{
    $me = require_admin($pdo);
    $body = json_body();
    $target = load_profile($pdo, (string)($body['id'] ?? ''));
    if ($target['id'] === $me['id'] || ($target['role'] === 'admin' && count_admins($pdo) <= 1)) {
        fail('last_admin', 409);
    }
    // Events keep their history; the foreign keys set the person to NULL.
    $pdo->prepare('DELETE FROM profiles WHERE id = ?')->execute([$target['id']]);
    respond(['ok' => true]);
}

function handle_admin_get_settings(PDO $pdo): never
{
    require_admin($pdo);
    respond([
        'settings' => [
            'professorCode' => setting($pdo, 'professor_code', 'PROF-2026'),
            'allowedEmailDomain' => setting($pdo, 'allowed_email_domain', ''),
        ],
    ]);
}

function handle_admin_update_settings(PDO $pdo): never
{
    require_admin($pdo);
    $body = json_body();
    $code = trim((string)($body['professorCode'] ?? ''));
    $domain = ltrim(strtolower(trim((string)($body['allowedEmailDomain'] ?? ''))), '@');
    if (strlen($code) < 4) {
        fail('code_too_short', 422);
    }
    if ($domain !== '' && !preg_match('/^[a-z0-9.-]+\.[a-z]{2,}$/', $domain)) {
        fail('invalid_domain', 422);
    }
    set_setting($pdo, 'professor_code', $code);
    set_setting($pdo, 'allowed_email_domain', $domain);
    respond(['ok' => true]);
}

function google_get(string $url, string $accessToken): array
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $accessToken],
        CURLOPT_TIMEOUT => 20,
    ]);
    $raw = curl_exec($ch);
    curl_close($ch);
    $data = json_decode((string)$raw, true);
    return is_array($data) ? $data : [];
}
