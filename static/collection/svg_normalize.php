<?php
declare(strict_types=1);

function partnercheck_extract_view_box(string $body): ?string
{
	if (!preg_match('/viewBox\s*=\s*["\']([^"\']+)["\']/i', $body, $m)) {
		return null;
	}
	return trim($m[1]);
}

/** Square responsive root only; reading text scroll is inline on the foreignObject HTML group. */
function normalize_partnercheck_reading_svg(string $body): string
{
	if (!preg_match('/<svg\b/i', $body)) {
		return $body;
	}

	$viewBox = partnercheck_extract_view_box($body) ?? '1080 1080 1080 1080';
	if (preg_match('/^0\s+0\s+1080\s+1440$/i', $viewBox)) {
		$viewBox = '0 180 1080 1080';
	} elseif (preg_match('/^0\s+0\s+3240\s+3240$/i', $viewBox)) {
		$viewBox = '1080 1080 1080 1080';
	}

	$root = sprintf(
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s" width="1080" height="1080" preserveAspectRatio="xMidYMid meet" style="width:100%%;height:100%%;display:block">',
		$viewBox
	);

	return (string) preg_replace('/<svg\b[^>]*>/i', $root, $body, 1);
}