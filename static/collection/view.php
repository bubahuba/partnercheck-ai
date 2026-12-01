<?php
declare(strict_types=1);

/**
 * Square, responsive viewer for collection SVGs (use when opening a share link in the browser).
 * Example: /ai/collection/view.php?f=1796082285880.svg
 */

require_once __DIR__ . DIRECTORY_SEPARATOR . 'svg_normalize.php';

$raw = isset($_GET['f']) ? (string) $_GET['f'] : '';
$name = basename($raw);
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

if (!preg_match('/^\s*<\?xml|<svg[\s>]/i', $svg)) {
	http_response_code(500);
	header('Content-Type: text/plain; charset=utf-8');
	echo 'Invalid SVG';
	exit;
}

header('Content-Type: text/html; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');

echo '<!DOCTYPE html><html lang="en"><head>';
echo '<meta charset="utf-8">';
echo '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">';
echo '<title>PartnerCheck reading</title>';
echo '<style>';
echo 'html,body{margin:0;height:100%;background:#0a0a0c;}';
echo 'main{display:flex;align-items:center;justify-content:center;min-height:100%;padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));box-sizing:border-box;}';
echo '.frame{width:min(100vw,100vh);height:min(100vw,100vh);max-width:100%;max-height:100%;pointer-events:auto;}';
echo '.frame svg{display:block;width:100%;height:100%;pointer-events:auto;}';
echo '</style></head><body><main><div class="frame" aria-hidden="false">';
// Inline SVG (not escaped) so foreignObject scroll works in the viewer.
echo $svg;
echo '</div></main></body></html>';