/** Same GA4 property as PartnerCheck website and Flutter web (`G-QBHLEN5ZE2`). */
export const GA_MEASUREMENT_ID = 'G-QBHLEN5ZE2';

declare global {
	interface Window {
		dataLayer?: unknown[];
		gtag?: (...args: unknown[]) => void;
	}
}

/** Fire a custom GA4 event. No-ops when gtag is unavailable (SSR / blocked). */
export function trackEvent(name: string, params: Record<string, unknown> = {}): void {
	if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
	window.gtag('event', name, { app_surface: 'ai', ...params });
}

/** SPA / base-path page view (initial load is also covered by gtag config in `app.html`). */
export function trackPageView(pagePath?: string): void {
	if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
	const path = pagePath ?? `${window.location.pathname}${window.location.search}`;
	window.gtag('config', GA_MEASUREMENT_ID, { page_path: path });
}