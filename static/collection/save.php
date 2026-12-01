<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
	http_response_code(405);
	echo json_encode(['error' => 'Method not allowed']);
	exit;
}

$body = file_get_contents('php://input');
if ($body === false || $body === '') {
	http_response_code(400);
	echo json_encode(['error' => 'Empty body']);
	exit;
}

$maxBytes = 2 * 1024 * 1024;
if (strlen($body) > $maxBytes) {
	http_response_code(413);
	echo json_encode(['error' => 'Payload too large']);
	exit;
}

$trim = ltrim($body, "\xEF\xBB\xBF \t\r\n");
if (!preg_match('/^<\?xml\s|<svg[\s>]/i', $trim)) {
	http_response_code(400);
	echo json_encode(['error' => 'Body is not SVG']);
	exit;
}

require_once __DIR__ . DIRECTORY_SEPARATOR . 'svg_normalize.php';
$body = normalize_partnercheck_reading_svg($body);

$timestamp = (string) (int) round(microtime(true) * 1000);
$filename = $timestamp . '.svg';
$target = __DIR__ . DIRECTORY_SEPARATOR . $filename;

if (file_put_contents($target, $body) === false) {
	http_response_code(500);
	echo json_encode(['error' => 'Could not write file']);
	exit;
}

echo json_encode([
	'url' => '/ai/collection/' . $filename,
	'filename' => $filename
]);