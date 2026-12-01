<?php
declare(strict_types=1);

require_once __DIR__ . DIRECTORY_SEPARATOR . 'svg_normalize.php';

$name = basename((string) ($_GET['f'] ?? ''));
if ($name === '' || !preg_match('/^\d+\.svg$/', $name)) {
	http_response_code(400);
	header('Content-Type: text/plain; charset=utf-8');
	echo 'Bad filename';
	exit;
}

$path = __DIR__ . DIRECTORY_SEPARATOR . $name;
if (!is_readable($path)) {
	http_response_code(404);
	header('Content-Type: text/plain; charset=utf-8');
	echo 'Not found';
	exit;
}

$svg = normalize_partnercheck_reading_svg((string) file_get_contents($path));

header('Content-Type: image/svg+xml; charset=utf-8');
header('X-Content-Type-Options: nosniff');
// Short cache: normalization (viewBox / scroll CSS) can evolve without stale serves.
header('Cache-Control: public, max-age=300');
echo $svg;