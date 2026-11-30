import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { handleLlmChat, handleLlmModels, isLocalEndpoint } from '../src/lib/ai/llmUpstream.ts';
import type { ApiProvider, LlmProxyRequest, ModelsProxyRequest } from '../src/lib/types/api.ts';

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
	res.statusCode = status;
	res.setHeader('Content-Type', 'application/json; charset=utf-8');
	res.end(JSON.stringify(payload));
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
	const chunks: Buffer[] = [];
	for await (const chunk of req) {
		chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
	}
	const raw = Buffer.concat(chunks).toString('utf-8').trim();
	if (!raw) return {};
	return JSON.parse(raw);
}

const PROVIDERS = new Set<ApiProvider>(['gemini', 'openai', 'anthropic', 'openrouter', 'cursor']);

/** Dev-only `/api/llm` proxy (same role as Teutoburg's Vite plugin). */
export function llmDevProxyPlugin(): Plugin {
	return {
		name: 'partnercheck-llm-dev-proxy',
		configureServer(server) {
			server.middlewares.use('/api/llm/models', async (req, res, next) => {
				if (req.method !== 'POST') {
					if (req.method === 'OPTIONS') {
						res.statusCode = 204;
						res.end();
						return;
					}
					next();
					return;
				}

				try {
					const payload = (await readJsonBody(req)) as Partial<ModelsProxyRequest>;
					const provider = payload.provider;
					const apiKey = payload.apiKey?.trim() ?? '';

					if (!provider || !PROVIDERS.has(provider)) {
						sendJson(res, 400, { ok: false, error: 'Invalid LLM provider.' });
						return;
					}
					if (
						!apiKey &&
						!((provider === 'openrouter' || provider === 'cursor') &&
							isLocalEndpoint(payload.baseUrl))
					) {
						sendJson(res, 400, { ok: false, error: 'Enter an API key to fetch models.' });
						return;
					}

					const result = await handleLlmModels({
						provider,
						apiKey,
						baseUrl: payload.baseUrl
					});
					if (!result.ok) {
						sendJson(res, result.status || 502, {
							ok: false,
							error: result.error ?? 'Could not fetch models.'
						});
						return;
					}

					const models = (result.models ?? []).map((m) => ({ id: m.id, label: m.label }));
					sendJson(res, 200, { ok: true, models });
				} catch (err) {
					sendJson(res, 500, {
						ok: false,
						error: err instanceof Error ? err.message : String(err)
					});
				}
			});

			server.middlewares.use('/api/llm', async (req, res, next) => {
				if (req.method !== 'POST') {
					if (req.method === 'OPTIONS') {
						res.statusCode = 204;
						res.end();
						return;
					}
					next();
					return;
				}

				try {
					const payload = (await readJsonBody(req)) as Partial<LlmProxyRequest>;
					const provider = payload.provider;
					const model = payload.model?.trim() ?? '';
					const apiKey = payload.apiKey?.trim() ?? '';

					if (!provider || !PROVIDERS.has(provider)) {
						sendJson(res, 400, { ok: false, error: 'Invalid LLM provider.' });
						return;
					}
					if (!model) {
						sendJson(res, 400, { ok: false, error: 'Model ID is required.' });
						return;
					}
					if (
						!apiKey &&
						!((provider === 'openrouter' || provider === 'cursor') &&
							isLocalEndpoint(payload.baseUrl))
					) {
						sendJson(res, 400, { ok: false, error: 'API key is required for this provider.' });
						return;
					}

					const reqData: LlmProxyRequest = {
						provider,
						apiKey,
						model,
						baseUrl: payload.baseUrl,
						systemPrompt: payload.systemPrompt ?? '',
						userPrompt: payload.userPrompt ?? '',
						temperature: typeof payload.temperature === 'number' ? payload.temperature : 0.7,
						maxTokens: typeof payload.maxTokens === 'number' ? payload.maxTokens : 2048
					};

					const result = await handleLlmChat(reqData);
					if (!result.ok) {
						sendJson(res, result.status || 502, {
							ok: false,
							status: result.status,
							error: result.error ?? 'Unknown API error.'
						});
						return;
					}

					sendJson(res, 200, { ok: true, text: result.text });
				} catch (err) {
					sendJson(res, 500, {
						ok: false,
						error: err instanceof Error ? err.message : String(err)
					});
				}
			});
		}
	};
}