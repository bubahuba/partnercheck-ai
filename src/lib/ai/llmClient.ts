import { getActiveModel } from '#lib/ai/apiSettings';
import { handleLlmChat, handleLlmModels } from '#lib/ai/llmUpstream';
import type { ApiSettings } from '#lib/types/api';

function useDevLlmProxy(settings: ApiSettings): boolean {
	return import.meta.env.DEV && settings.useLocalProxy;
}

function buildLlmPayload(
	settings: ApiSettings,
	systemPrompt: string,
	userPrompt: string,
	options?: { temperature?: number; maxTokens?: number }
) {
	const provider = settings.activeProvider;
	const profile = settings.profiles[provider];
	return {
		provider,
		apiKey: profile.apiKey,
		model: getActiveModel(settings),
		baseUrl: profile.baseUrl,
		systemPrompt,
		userPrompt,
		temperature: options?.temperature ?? 0.75,
		maxTokens: options?.maxTokens ?? 1200
	};
}

async function callLlmViaDevProxy(
	settings: ApiSettings,
	systemPrompt: string,
	userPrompt: string,
	options?: { temperature?: number; maxTokens?: number }
): Promise<string> {
	const response = await fetch('/api/llm', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(buildLlmPayload(settings, systemPrompt, userPrompt, options))
	});

	const data = (await response.json()) as { ok?: boolean; text?: string; error?: string };
	if (!response.ok || !data.ok || !data.text) {
		throw new Error(data.error || `HTTP ${response.status}`);
	}
	return data.text.trim();
}

async function callLlmDirect(
	settings: ApiSettings,
	systemPrompt: string,
	userPrompt: string,
	options?: { temperature?: number; maxTokens?: number }
): Promise<string> {
	const payload = buildLlmPayload(settings, systemPrompt, userPrompt, options);
	const result = await handleLlmChat(payload);
	if (!result.ok || !result.text) {
		throw new Error(result.error || `HTTP ${result.status || 502}`);
	}
	return result.text.trim();
}

export async function callLlm(
	settings: ApiSettings,
	systemPrompt: string,
	userPrompt: string,
	options?: { temperature?: number; maxTokens?: number }
): Promise<string> {
	if (useDevLlmProxy(settings)) {
		return callLlmViaDevProxy(settings, systemPrompt, userPrompt, options);
	}
	return callLlmDirect(settings, systemPrompt, userPrompt, options);
}

export async function fetchProviderModels(
	settings: ApiSettings
): Promise<Array<{ id: string; label: string }>> {
	const provider = settings.activeProvider;
	const profile = settings.profiles[provider];

	if (useDevLlmProxy(settings)) {
		const response = await fetch('/api/llm/models', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				provider,
				apiKey: profile.apiKey,
				baseUrl: profile.baseUrl
			})
		});

		const data = (await response.json()) as {
			ok?: boolean;
			models?: Array<{ id: string; label: string }>;
			error?: string;
		};
		if (!response.ok || !data.ok || !data.models) {
			throw new Error(data.error || `HTTP ${response.status}`);
		}
		return data.models;
	}

	const result = await handleLlmModels({
		provider,
		apiKey: profile.apiKey,
		baseUrl: profile.baseUrl
	});
	if (!result.ok) {
		throw new Error(result.error || `HTTP ${result.status || 502}`);
	}
	return (result.models ?? []).map((m) => ({ id: m.id, label: m.label }));
}

export async function testApiConnection(
	settings: ApiSettings
): Promise<{ ok: true } | { ok: false; error: string }> {
	try {
		await callLlm(
			settings,
			'You are a brief assistant.',
			'Reply with exactly one word: ready.',
			{ temperature: 0, maxTokens: 16 }
		);
		return { ok: true };
	} catch (err) {
		return { ok: false, error: err instanceof Error ? err.message : String(err) };
	}
}