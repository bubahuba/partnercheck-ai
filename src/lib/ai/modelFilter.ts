import type { ApiProvider } from '#lib/types/api';

export interface ModelFilterMeta {
	description?: string;
}

/** Strip `models/` prefix and OpenRouter-style `owner/` for deprecation checks. */
export function normalizeModelIdForFilter(modelId: string): string {
	let id = modelId.trim();
	if (id.startsWith('models/')) id = id.slice('models/'.length);
	const slash = id.lastIndexOf('/');
	if (slash >= 0) id = id.slice(slash + 1);
	return id.toLowerCase();
}

const GEMINI_SUNSET_EXACT = new Set([
	'gemini-2.5-flash-lite',
	'gemini-2.0-flash-lite'
]);

/** Models Google has retired for new API consumers (still sometimes listed). */
const GEMINI_SUNSET_PATTERNS = [/^gemini-2\.5-flash-lite(?:[-.]|$)/i, /^gemini-2\.0-flash-lite(?:[-.]|$)/i];

function geminiDescriptionBlocked(description: string): boolean {
	const d = description.toLowerCase();
	return (
		d.includes('deprecated') ||
		d.includes('no longer available') ||
		d.includes('no longer supported') ||
		d.includes('shut down') ||
		d.includes('sunset')
	);
}

function touchesGeminiDeprecation(modelId: string, meta?: ModelFilterMeta): boolean {
	const norm = normalizeModelIdForFilter(modelId);
	if (!norm.includes('gemini') && !modelId.toLowerCase().includes('gemini')) {
		return false;
	}
	if (GEMINI_SUNSET_EXACT.has(norm)) return true;
	for (const pattern of GEMINI_SUNSET_PATTERNS) {
		if (pattern.test(norm)) return true;
	}
	if (meta?.description && geminiDescriptionBlocked(meta.description)) return true;
	return false;
}

/** Whether a chat model should appear in the picker and be kept in saved settings. */
export function isSelectableChatModel(
	provider: ApiProvider,
	modelId: string,
	meta?: ModelFilterMeta
): boolean {
	if (!modelId.trim()) return false;
	if (provider === 'gemini' || modelId.toLowerCase().includes('gemini')) {
		if (touchesGeminiDeprecation(modelId, meta)) return false;
	}
	return true;
}

export function filterSelectableModels<T extends { id: string }>(
	provider: ApiProvider,
	models: T[],
	metaById?: Map<string, ModelFilterMeta>
): T[] {
	return models.filter((m) =>
		isSelectableChatModel(provider, m.id, metaById?.get(m.id))
	);
}