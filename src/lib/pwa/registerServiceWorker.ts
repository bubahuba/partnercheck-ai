const SW_PATH = 'sw.js';

export function registerServiceWorker(): void {
	if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
		return;
	}
	const base = import.meta.env.BASE_URL ?? '/';
	const scope = base.endsWith('/') ? base : `${base}/`;
	const url = `${scope}${SW_PATH}`.replace(/([^:]\/)\/+/g, '$1');
	void navigator.serviceWorker.register(url, { scope }).catch(() => {
		/* optional — install may still work from manifest where supported */
	});
}