import { filterSelectableModels, isSelectableChatModel } from '#lib/ai/modelFilter';
import type { ApiProvider, ApiSettings, FetchedModelOption, ProviderProfile } from '#lib/types/api';

export const API_STORAGE_KEY = 'partnercheck_api_settings_v1';
export const OUTPUT_LANGUAGE_STORAGE_KEY = 'partnercheck_output_language_v1';

export interface ProviderPresetMeta {
	id: ApiProvider;
	label: string;
	keyPlaceholder: string;
	defaultModel: string;
	supportsBaseUrl?: boolean;
	defaultBaseUrl?: string;
}

export const PROVIDER_META: Record<ApiProvider, ProviderPresetMeta> = {
	gemini: {
		id: 'gemini',
		label: 'Google Gemini',
		keyPlaceholder: 'AIza...',
		defaultModel: 'gemini-2.5-flash'
	},
	openai: {
		id: 'openai',
		label: 'OpenAI',
		keyPlaceholder: 'sk-...',
		defaultModel: 'gpt-4o-mini'
	},
	anthropic: {
		id: 'anthropic',
		label: 'Anthropic Claude',
		keyPlaceholder: 'sk-ant-...',
		defaultModel: 'claude-3-5-haiku-latest'
	},
	openrouter: {
		id: 'openrouter',
		label: 'OpenRouter / Custom',
		keyPlaceholder: 'sk-or-v1-... (optional for localhost)',
		defaultModel: 'google/gemini-2.5-flash',
		supportsBaseUrl: true,
		defaultBaseUrl: 'https://openrouter.ai/api/v1/chat/completions'
	},
	cursor: {
		id: 'cursor',
		label: 'Cursor',
		keyPlaceholder: 'crsr_... or proxy Bearer token',
		defaultModel: 'default',
		supportsBaseUrl: true,
		defaultBaseUrl: 'http://127.0.0.1:32123/v1'
	}
};

/** Same locale codes as website PartnerCheck `lib/languages.js`. */
export const OUTPUT_LANGUAGES = [
	{ code: 'en', label: 'English' },
	{ code: 'cz', label: 'Čeština' },
	{ code: 'sk', label: 'Slovenčina' },
	{ code: 'pl', label: 'Polski' },
	{ code: 'hu', label: 'Magyar' },
	{ code: 'fr', label: 'Français' },
	{ code: 'it', label: 'Italiano' },
	{ code: 'es', label: 'Español' },
	{ code: 'ja', label: '日本語' },
	{ code: 'zh', label: '中文' },
	{ code: 'hi', label: 'हिन्दी' },
	{ code: 'nl', label: 'Nederlands' },
	{ code: 'de', label: 'Deutsch' },
	{ code: 'pt', label: 'Português' },
	{ code: 'ru', label: 'Русский' },
	{ code: 'ua', label: 'Українська' },
	{ code: 'ar', label: 'العربية' },
	{ code: 'he', label: 'עברית' }
] as const;

export type OutputLanguageCode = (typeof OUTPUT_LANGUAGES)[number]['code'];

const RTL_OUTPUT_LANGUAGE_CODES = new Set<OutputLanguageCode>(['ar', 'he']);

export function isRtlOutputLanguage(code: OutputLanguageCode): boolean {
	return RTL_OUTPUT_LANGUAGE_CODES.has(code);
}

function emptyProfile(provider: ApiProvider): ProviderProfile {
	const meta = PROVIDER_META[provider];
	return {
		apiKey: '',
		model: meta.defaultModel,
		baseUrl: meta.defaultBaseUrl
	};
}

export function createDefaultApiSettings(): ApiSettings {
	return {
		activeProvider: 'gemini',
		useLocalProxy: false,
		profiles: {
			gemini: emptyProfile('gemini'),
			openai: emptyProfile('openai'),
			anthropic: emptyProfile('anthropic'),
			openrouter: emptyProfile('openrouter'),
			cursor: emptyProfile('cursor')
		}
	};
}

function sanitizeFetchedModels(
	provider: ApiProvider,
	raw: unknown
): FetchedModelOption[] | undefined {
	if (!Array.isArray(raw)) return undefined;
	const out: FetchedModelOption[] = [];
	for (const item of raw) {
		if (!item || typeof item !== 'object') continue;
		const rec = item as Record<string, unknown>;
		if (typeof rec.id !== 'string' || !rec.id.trim()) continue;
		const id = rec.id.trim();
		const label = typeof rec.label === 'string' && rec.label.trim() ? rec.label.trim() : id;
		if (!isSelectableChatModel(provider, id)) continue;
		out.push({ id, label });
	}
	const filtered = filterSelectableModels(provider, out);
	return filtered.length > 0 ? filtered : undefined;
}

export function loadApiSettings(): ApiSettings {
	const defaults = createDefaultApiSettings();
	if (typeof localStorage === 'undefined') return defaults;
	try {
		const raw = localStorage.getItem(API_STORAGE_KEY);
		if (!raw) return defaults;
		const parsed = JSON.parse(raw) as Record<string, unknown>;
		const activeProvider: ApiProvider =
			typeof parsed.activeProvider === 'string' && parsed.activeProvider in PROVIDER_META
				? (parsed.activeProvider as ApiProvider)
				: defaults.activeProvider;
		const savedUseLocalProxy = parsed.useLocalProxy === true;

		const profiles = { ...defaults.profiles };
		const savedProfiles = parsed.profiles as Record<string, Record<string, unknown>> | undefined;
		for (const provider of Object.keys(PROVIDER_META) as ApiProvider[]) {
			const saved = savedProfiles?.[provider];
			if (!saved) continue;
			const savedModel =
				typeof saved.model === 'string' && saved.model.trim() ? saved.model.trim() : profiles[provider].model;
			const fetchedModels = sanitizeFetchedModels(provider, saved.fetchedModels);
			let model = isSelectableChatModel(provider, savedModel) ? savedModel : PROVIDER_META[provider].defaultModel;
			if (fetchedModels?.length && !fetchedModels.some((m) => m.id === model)) {
				model = fetchedModels[0]?.id ?? model;
			}
			profiles[provider] = {
				apiKey: typeof saved.apiKey === 'string' ? saved.apiKey : '',
				model,
				baseUrl:
					typeof saved.baseUrl === 'string' && saved.baseUrl.trim()
						? saved.baseUrl.trim()
						: profiles[provider].baseUrl,
				fetchedModels,
				fetchedAt: typeof saved.fetchedAt === 'number' ? saved.fetchedAt : undefined
			};
		}
		const useLocalProxy = import.meta.env.DEV && savedUseLocalProxy;
		return { activeProvider, useLocalProxy, profiles };
	} catch {
		return defaults;
	}
}

export function saveApiSettings(settings: ApiSettings): void {
	const toSave: ApiSettings = import.meta.env.DEV
		? settings
		: { ...settings, useLocalProxy: false };
	localStorage.setItem(API_STORAGE_KEY, JSON.stringify(toSave));
}

export function getActiveModel(settings: ApiSettings): string {
	return settings.profiles[settings.activeProvider].model;
}

export function hasUsableApiKey(settings: ApiSettings): boolean {
	const profile = settings.profiles[settings.activeProvider];
	if (profile.apiKey.trim().length > 0) return true;
	if (
		(settings.activeProvider === 'openrouter' || settings.activeProvider === 'cursor') &&
		profile.baseUrl
	) {
		return /localhost|127\.0\.0\.1|\[::1\]/i.test(profile.baseUrl);
	}
	return false;
}

export interface ProviderApiKeyHelp {
	text: string;
	linkLabel: string;
	linkUrl: string;
	ariaLabel: string;
}

/** Shown in the API key tooltip for every provider. */
export const API_KEY_LOCAL_STORAGE_DISCLAIMER =
	'Your key is saved only in this browser’s localStorage (not on our server). Anyone with access to this device or profile can read it—use a restricted key and avoid shared computers.';

/** Short API key tooltip copy per provider (API settings modal). */
export const PROVIDER_API_KEY_HELP: Record<ApiProvider, ProviderApiKeyHelp> = {
	gemini: {
		text: 'Sign in with Google, open “Get API key”, and create a key for the Gemini API.',
		linkLabel: 'Get API key in Google AI Studio',
		linkUrl: 'https://aistudio.google.com/apikey',
		ariaLabel: 'How to get a Gemini API key'
	},
	openai: {
		text: 'Sign in to OpenAI Platform, open API keys, and create a new secret key.',
		linkLabel: 'Open OpenAI API keys',
		linkUrl: 'https://platform.openai.com/api-keys',
		ariaLabel: 'How to get an OpenAI API key'
	},
	anthropic: {
		text: 'Sign in to Anthropic Console, open API keys, and create a key for Claude.',
		linkLabel: 'Open Anthropic API keys',
		linkUrl: 'https://console.anthropic.com/settings/keys',
		ariaLabel: 'How to get an Anthropic API key'
	},
	openrouter: {
		text: 'Create an OpenRouter account, open Keys, and generate a key. Optional if you only call a local OpenAI-compatible endpoint.',
		linkLabel: 'Get key on OpenRouter',
		linkUrl: 'https://openrouter.ai/keys',
		ariaLabel: 'How to get an OpenRouter API key'
	},
	cursor: {
		text: 'Optional crsr_ key from Cursor for model list only. For chat, point Base URL at a local OpenAI-compatible proxy and use its Bearer token.',
		linkLabel: 'Cursor dashboard',
		linkUrl: 'https://cursor.com/dashboard',
		ariaLabel: 'How to configure Cursor / proxy API access'
	}
};

export const CURSOR_PROVIDER_HINT =
	'Use an OpenAI-compatible proxy (e.g. pi-cursor-provider) at Base URL …/v1 — Cursor IDE does not expose chat/completions on api.cursor.com. Optional: https://api.cursor.com/v1 with a crsr_ key to fetch models only.';

const LEGACY_OUTPUT_LANGUAGE: Record<string, OutputLanguageCode> = {
	cs: 'cz'
};

export function loadOutputLanguage(): OutputLanguageCode {
	if (typeof localStorage === 'undefined') return 'en';
	const raw = localStorage.getItem(OUTPUT_LANGUAGE_STORAGE_KEY);
	if (!raw) return 'en';
	const normalized = (LEGACY_OUTPUT_LANGUAGE[raw] ?? raw) as OutputLanguageCode;
	const found = OUTPUT_LANGUAGES.find((l) => l.code === normalized);
	return found?.code ?? 'en';
}

export function saveOutputLanguage(code: OutputLanguageCode): void {
	localStorage.setItem(OUTPUT_LANGUAGE_STORAGE_KEY, code);
}