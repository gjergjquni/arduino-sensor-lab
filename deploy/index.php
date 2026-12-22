<?php
// Serves the React app (app.html) from wherever this folder is installed:
// the root of a domain, a subdomain, or a subfolder such as /arduino-sensor-lab/.
// It adds <base href="/folder/"> so photos, scripts and page links find their way.
declare(strict_types=1);

$dir = rtrim(str_replace('\\', '/', dirname((string)($_SERVER['SCRIPT_NAME'] ?? '/index.php'))), '/') . '/';
$html = (string)file_get_contents(__DIR__ . '/app.html');
$base = '<base href="' . htmlspecialchars($dir, ENT_QUOTES) . '" />';

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
echo preg_replace('/<head>/i', "<head>\n    " . $base, $html, 1);
