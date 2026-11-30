import type { OutputLanguageCode } from '#lib/ai/apiSettings';

/** App locale codes → BCP-47 for Chrome Translator API */
const TO_BCP47: Record<OutputLanguageCode, string> = {
	en: 'en',
	cz: 'cs',
	sk: 'sk',
	pl: 'pl',
	hu: 'hu',
	fr: 'fr',
	it: 'it',
	es: 'es',
	ja: 'ja',
	zh: 'zh',
	hi: 'hi',
	nl: 'nl',
	de: 'de',
	pt: 'pt',
	ru: 'ru',
	ua: 'uk',
	ar: 'ar',
	he: 'he'
};

type TranslatorAvailability = 'available' | 'downloadable' | 'unavailable' | 'no' | string;

interface TranslatorInstance {
	translate(input: string): Promise<string>;
}

interface TranslatorStatic {
	availability(opts: {
		sourceLanguage: string;
		targetLanguage: string;
	}): Promise<TranslatorAvailability>;
	create(opts: {
		sourceLanguage: string;
		targetLanguage: string;
	}): Promise<TranslatorInstance>;
}

interface LegacyTranslation {
	canTranslate(pair: {
		sourceLanguage: string;
		targetLanguage: string;
	}): Promise<'readily' | 'after-download' | 'no'>;
	createTranslator(pair: {
		sourceLanguage: string;
		targetLanguage: string;
	}): Promise<TranslatorInstance>;
}

type GlobalWithChromeAi = typeof globalThis & {
	Translator?: TranslatorStatic;
	translation?: LegacyTranslation;
};

function chromeAiGlobals(): GlobalWithChromeAi {
	return globalThis as GlobalWithChromeAi;
}

export function chromeTranslatorSupported(): boolean {
	if (typeof globalThis === 'undefined') return false;
	const g = chromeAiGlobals();
	if (g.Translator) return true;
	return Boolean(g.translation?.canTranslate);
}

export function outputLanguageToBcp47(code: OutputLanguageCode): string {
	return TO_BCP47[code] ?? code;
}

let cachedTranslator: { target: string; translator: TranslatorInstance } | null = null;

function clearTranslatorCache(): void {
	cachedTranslator = null;
}

async function openTranslator(
	sourceLanguage: string,
	targetLanguage: string
): Promise<TranslatorInstance | null> {
	if (sourceLanguage === targetLanguage) return null;

	const Translator = chromeAiGlobals().Translator;
	if (Translator) {
		const availability = await Translator.availability({ sourceLanguage, targetLanguage });
		if (availability === 'unavailable' || availability === 'no') return null;
		return Translator.create({ sourceLanguage, targetLanguage });
	}

	const legacy = chromeAiGlobals().translation;
	if (legacy?.canTranslate) {
		const can = await legacy.canTranslate({ sourceLanguage, targetLanguage });
		if (can === 'no') return null;
		return legacy.createTranslator({ sourceLanguage, targetLanguage });
	}

	return null;
}

async function getTranslator(targetLanguage: string): Promise<TranslatorInstance | null> {
	if (cachedTranslator?.target === targetLanguage) return cachedTranslator.translator;
	clearTranslatorCache();
	const translator = await openTranslator('en', targetLanguage);
	if (!translator) return null;
	cachedTranslator = { target: targetLanguage, translator };
	return translator;
}

function stashEnglishText(el: Element): string {
	const stored = el.getAttribute('data-pc-en');
	const current = el.textContent?.trim() ?? '';
	if (stored == null) {
		if (current) el.setAttribute('data-pc-en', current);
		return current;
	}
	if (el.hasAttribute('data-pc-translated') && current !== stored) {
		return stored;
	}
	if (current && current !== stored) {
		el.setAttribute('data-pc-en', current);
		el.removeAttribute('data-pc-translated');
		return current;
	}
	return stored;
}

function stashEnglishAria(el: Element): string {
	const stored = el.getAttribute('data-pc-en-aria');
	if (stored != null) return stored;
	const label = el.getAttribute('aria-label')?.trim() ?? '';
	if (label) el.setAttribute('data-pc-en-aria', label);
	return label;
}

function restoreEnglishUi(): void {
	clearTranslatorCache();
	for (const el of document.querySelectorAll('[data-translate-ui]')) {
		const en = el.getAttribute('data-pc-en');
		if (en != null) el.textContent = en;
		el.removeAttribute('data-pc-translated');
	}
	for (const el of document.querySelectorAll('[data-translate-ui-aria]')) {
		const en = el.getAttribute('data-pc-en-aria');
		if (en != null) el.setAttribute('aria-label', en);
		el.removeAttribute('data-pc-translated-aria');
	}
	document.documentElement.lang = 'en';
	document.documentElement.removeAttribute('data-chrome-translate-target');
}

/**
 * Translate marked UI strings with Chrome's on-device Translator API when available.
 * Requires a recent user gesture for the first `create()` call.
 */
export async function applyChromeUiTranslation(
	code: OutputLanguageCode,
	options?: { allowCreate?: boolean }
): Promise<boolean> {
	const allowCreate = options?.allowCreate !== false;
	if (typeof document === 'undefined') return false;

	const target = outputLanguageToBcp47(code);
	document.documentElement.setAttribute('data-chrome-translate-target', target);

	if (cachedTranslator && cachedTranslator.target !== target) {
		if (!allowCreate) {
			document.documentElement.lang = target;
			return false;
		}
		clearTranslatorCache();
	}

	if (code === 'en') {
		restoreEnglishUi();
		return true;
	}

	const textEls = [...document.querySelectorAll('[data-translate-ui]')];
	const ariaEls = [...document.querySelectorAll('[data-translate-ui-aria]')];
	if (textEls.length === 0 && ariaEls.length === 0) {
		document.documentElement.lang = target;
		return false;
	}

	if (!chromeTranslatorSupported()) {
		document.documentElement.lang = target;
		return false;
	}

	try {
		const translator = allowCreate
			? await getTranslator(target)
			: cachedTranslator?.target === target
				? cachedTranslator.translator
				: null;
		if (!translator) {
			if (import.meta.env.DEV && !chromeTranslatorSupported()) {
				console.info(
					'[PartnerCheck] Chrome Translator API not found — UI stays in English. Use Chrome 138+ with on-device translation (Gemini) enabled.'
				);
			}
			document.documentElement.lang = target;
			return false;
		}

		await Promise.all([
			...textEls.map(async (el) => {
				const source = stashEnglishText(el);
				if (!source) return;
				try {
					el.textContent = await translator.translate(source);
					el.setAttribute('data-pc-translated', '1');
				} catch {
					/* keep English */
				}
			}),
			...ariaEls.map(async (el) => {
				const source = stashEnglishAria(el);
				if (!source) return;
				try {
					el.setAttribute('aria-label', await translator.translate(source));
					el.setAttribute('data-pc-translated-aria', '1');
				} catch {
					/* keep English */
				}
			})
		]);

		document.documentElement.lang = target;
		return true;
	} catch (err) {
		if (import.meta.env.DEV) {
			console.warn('[PartnerCheck] UI translation failed', err);
		}
		document.documentElement.lang = target;
		return false;
	}
}

/** After async model load / DOM update, re-run without creating a new translator. */
export function refreshChromeUiTranslation(lang: OutputLanguageCode): void {
	queueMicrotask(() => {
		void applyChromeUiTranslation(lang, { allowCreate: false });
	});
}