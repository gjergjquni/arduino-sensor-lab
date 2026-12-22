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

    // Leave both empty: they are worked out from where the folder is installed.
    // Fill them only if something does not work, e.g.
    //   'app_url'  => 'https://her-site.uni-pr.edu/arduino-sensor-lab'   (no / at the end)
    //   'api_base' => '/arduino-sensor-lab/api'
    'app_url' => '',
    'api_base' => '',

    // Google OAuth (optional until you create credentials at console.cloud.google.com)
    // Authorized redirect URI must be: {app_url}{api_base}/auth/google/callback
    // Example: https://her-site.uni-pr.edu/arduino-sensor-lab/api/auth/google/callback
    'google_client_id' => '',
    'google_client_secret' => '',

    // Session cookie
    'session_name' => 'labtrack_sess',
];
