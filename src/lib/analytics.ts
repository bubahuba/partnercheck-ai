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

/** GA4 event parameter values are capped in reports; keep a generous slice for explorations / BigQuery. */
const SHARE_READING_TEXT_MAX = 500;

/** After a reading share card is prepared (upload + preview). */
export function trackShareReading(params: {
	persona: string;
	readingText: string;
	svgUrl: string | null;
}): void {
	const trimmed = params.readingText.trim();
	trackEvent('ai-share', {
		persona: params.persona,
		reading_text: trimmed.slice(0, SHARE_READING_TEXT_MAX),
		reading_length: trimmed.length,
		svg_url: params.svgUrl ?? '',
		svg_uploaded: Boolean(params.svgUrl)
	});
}

/** SPA / base-path page view (initial load is also covered by gtag config in `app.html`). */
export function trackPageView(pagePath?: string): void {
	if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
	const path = pagePath ?? `${window.location.pathname}${window.location.search}`;
	window.gtag('config', GA_MEASUREMENT_ID, { page_path: path });
}