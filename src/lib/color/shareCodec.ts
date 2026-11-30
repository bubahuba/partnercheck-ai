/** Packs two 24-bit colors as 6 big-endian bytes, Base64url-encoded (Flutter tetris_share_codec). */

function base64UrlEncode(bytes: Uint8Array): string {
	let binary = '';
	for (const b of bytes) binary += String.fromCharCode(b);
	const b64 = btoa(binary);
	return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(encoded: string): Uint8Array | null {
	if (!encoded) return null;
	const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
	const padding = (4 - (normalized.length % 4)) % 4;
	const padded = normalized + '='.repeat(padding);
	try {
		const binary = atob(padded);
		const out = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
		return out;
	} catch {
		return null;
	}
}

export function encodeTetrisColors(color1: number, color2: number): string {
	const c1 = color1 & 0xffffff;
	const c2 = color2 & 0xffffff;
	const bytes = new Uint8Array([
		(c1 >> 16) & 0xff,
		(c1 >> 8) & 0xff,
		c1 & 0xff,
		(c2 >> 16) & 0xff,
		(c2 >> 8) & 0xff,
		c2 & 0xff
	]);
	return base64UrlEncode(bytes);
}

export function decodeTetrisColors(encoded: string): [number, number] | null {
	const bytes = base64UrlDecode(encoded);
	if (!bytes || bytes.length !== 6) return null;
	const color1 = (bytes[0] << 16) | (bytes[1] << 8) | bytes[2];
	const color2 = (bytes[3] << 16) | (bytes[4] << 8) | bytes[5];
	return [color1, color2];
}

export function parseColorsFromSearchParams(params: URLSearchParams): [number, number] | null {
	const encoded = params.get('colors');
	if (!encoded?.trim()) return null;
	return decodeTetrisColors(encoded.trim());
}

function searchParamsFromHash(hash: string): URLSearchParams {
	const raw = hash.replace(/^#/, '').trim();
	if (!raw) return new URLSearchParams();
	if (raw.startsWith('?')) return new URLSearchParams(raw.slice(1));
	if (raw.includes('=')) return new URLSearchParams(raw);
	return new URLSearchParams();
}

/** `?colors=`, `#colors=`, `#?colors=`, or `#<base64url-only>` (6-byte pair). */
export function parseColorsFromLocation(location: Pick<Location, 'search' | 'hash'>): [number, number] | null {
	const fromQuery = parseColorsFromSearchParams(new URLSearchParams(location.search));
	if (fromQuery) return fromQuery;

	const fromHashParams = parseColorsFromSearchParams(searchParamsFromHash(location.hash));
	if (fromHashParams) return fromHashParams;

	const bare = location.hash.replace(/^#/, '').trim();
	if (bare && !bare.includes('=')) {
		return decodeTetrisColors(bare);
	}
	return null;
}