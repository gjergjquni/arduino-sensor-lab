<?php
declare(strict_types=1);

function db(array $CONFIG): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf(
        'mysql:host=%s;dbname=%s;charset=%s',
        $CONFIG['db_host'],
        $CONFIG['db_name'],
        $CONFIG['db_charset'] ?? 'utf8mb4'
    );

    try {
        $pdo = new PDO($dsn, (string)$CONFIG['db_user'], (string)$CONFIG['db_pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (PDOException $e) {
        fail('db_unavailable', 500, 'Cannot connect to MySQL. Check api/config.php.');
    }

    return $pdo;
}
