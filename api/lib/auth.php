<?php
declare(strict_types=1);

function start_app_session(array $CONFIG): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    session_name((string)($CONFIG['session_name'] ?? 'labtrack_sess'));
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function current_user_id(): ?string
{
    $id = $_SESSION['user_id'] ?? null;
    return is_string($id) && $id !== '' ? $id : null;
}

function login_user(string $userId): void
{
    session_regenerate_id(true);
    $_SESSION['user_id'] = $userId;
}

function logout_user(): void
{
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'] ?? '', (bool)$p['secure'], (bool)$p['httponly']);
    }
    session_destroy();
}

function require_user(PDO $pdo): array
{
    $id = current_user_id();
    if (!$id) {
        fail('unauthorized', 401);
    }
    $stmt = $pdo->prepare('SELECT id, email, first_name, last_name, role FROM profiles WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        logout_user();
        fail('unauthorized', 401);
    }
    return $row;
}

function require_admin(PDO $pdo): array
{
    $me = require_user($pdo);
    if ($me['role'] !== 'admin') {
        fail('forbidden', 403);
    }
    return $me;
}

function is_staff(string $role): bool
{
    return $role === 'professor' || $role === 'admin';
}

function count_admins(PDO $pdo): int
{
    return (int)$pdo->query("SELECT COUNT(*) FROM profiles WHERE role = 'admin'")->fetchColumn();
}

function find_profile_by_email(PDO $pdo, string $email): ?array
{
    $stmt = $pdo->prepare('SELECT * FROM profiles WHERE email = ? LIMIT 1');
    $stmt->execute([strtolower(trim($email))]);
    $row = $stmt->fetch();
    return $row ?: null;
}
