<?php
declare(strict_types=1);

function partnercheck_extract_view_box(string $body): ?string
{
	if (!preg_match('/viewBox\s*=\s*["\']([^"\']+)["\']/i', $body, $m)) {
		return null;
	}
	return trim($m[1]);
}

/** Remove full-viewport dim layer (legacy exports). */
function partnercheck_strip_viewport_dim_overlay(string $body): string
{
	$pattern = '#<rect\b(?=[^>]*\bfill\s*=\s*["\']rgba\s*\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\.42\s*\)["\'])[^>]*/>#i';
	return (string) preg_replace($pattern, '', $body);
}

/** Drop redundant xmlns on child elements (some serializers add it on &lt;rect&gt;, etc.). */
function partnercheck_strip_redundant_child_xmlns(string $body): string
{
	return (string) preg_replace(
		'/(<(?!svg\b)[^>]+)\sxmlns="http:\/\/www\.w3\.org\/2000\/svg"/i',
		'$1',
		$body
	);
}

function partnercheck_resolve_view_box(string $body, ?string $extracted): string
{
	$viewBox = $extracted ?? '1080 1080 1080 1080';

	if (preg_match('/^0\s+0\s+1080\s+1440$/i', $viewBox)) {
		return '0 180 1080 1080';
	}
	if (preg_match('/^0\s+0\s+3240\s+3240$/i', $viewBox)) {
		return '1080 1080 1080 1080';
	}
	// Bleed layout: content uses origin 1080 but tight 0 0 1080 1080 crop.
	if (
		preg_match('/^0\s+0\s+1080\s+1080$/i', $viewBox)
		&& preg_match('/\b(?:x|y)=["\']1080["\']/i', $body)
	) {
		return '1080 1080 1080 1080';
	}

	return $viewBox;
}

/**
 * Migrate stored collection SVGs on read/write: square root, offset viewBox, no dim overlay.
 */
function normalize_partnercheck_reading_svg(string $body): string
{
	if (!preg_match('/<svg\b/i', $body)) {
		return $body;
	}

	$body = partnercheck_strip_viewport_dim_overlay($body);
	$body = partnercheck_strip_redundant_child_xmlns($body);

	$viewBox = partnercheck_resolve_view_box($body, partnercheck_extract_view_box($body));

	$root = sprintf(
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s" width="1080" height="1080" preserveAspectRatio="xMidYMid meet" style="width:100%%;height:100%%;display:block">',
		$viewBox
	);

	return (string) preg_replace('/<svg\b[^>]*>/i', $root, $body, 1);
}