const SAVE_PATH = 'collection/save.php';

export interface UploadReadingSvgResult {
	/** Path on this site, e.g. /ai/collection/1733012345678.svg */
	url: string;
	filename: string;
}

/** POST raw UTF-8 SVG bytes to the PHP collector under /ai/collection/. */
export async function uploadReadingSvg(svg: string): Promise<UploadReadingSvgResult> {
	const saveUrl = new URL(SAVE_PATH, window.location.href).href;
	const response = await fetch(saveUrl, {
		method: 'POST',
		headers: {
			'Content-Type': 'image/svg+xml; charset=utf-8'
		},
		body: svg
	});

	let payload: { url?: string; filename?: string; error?: string } = {};
	try {
		payload = (await response.json()) as typeof payload;
	} catch {
		/* not JSON */
	}

	if (!response.ok) {
		throw new Error(payload.error ?? `Upload failed (${response.status})`);
	}
	if (!payload.url) {
		throw new Error('Upload response missing url');
	}

	return { url: payload.url, filename: payload.filename ?? '' };
}

export function absoluteShareUrl(path: string): string {
	if (/^https?:\/\//i.test(path)) return path;
	return new URL(path, window.location.origin).href;
}