<?php
/**
 * Copy this file to config.php and fill in the values.
 * On the professor's hosting: create a MySQL database in cPanel/phpMyAdmin,
 * import database.sql, then edit this file.
 */
return [
    // MySQL (MariaDB also works)
    'db_host' => 'localhost',
    'db_name' => 'labtrack',
    'db_user' => 'root',
    'db_pass' => '',
    'db_charset' => 'utf8mb4',

    // Public URL of the site, no trailing slash.
    // Example: https://profesoresha.uni-pr.edu/labtrack
    'app_url' => 'http://localhost:5173',

    // Path where the API lives, relative to the domain root.
    // If the ZIP is extracted so that /api is next to index.html, leave as '/api'.
    'api_base' => '/api',

    // Google OAuth (optional until you create credentials at console.cloud.google.com)
    // Authorized redirect URI must be: {app_url}{api_base}/auth/google/callback
    // Example: http://localhost:5173/api/auth/google/callback
    'google_client_id' => '',
    'google_client_secret' => '',

    // Session cookie
    'session_name' => 'labtrack_sess',
];
