export type ApiProvider = 'gemini' | 'openai' | 'anthropic' | 'openrouter' | 'cursor';

export interface FetchedModelOption {
	id: string;
	label: string;
}

export interface ProviderProfile {
	apiKey: string;
	model: string;
	baseUrl?: string;
	fetchedModels?: FetchedModelOption[];
	fetchedAt?: number;
}

export interface ApiSettings {
	activeProvider: ApiProvider;
	/** When true, `npm run dev` can use Vite `/api/llm` middleware (CORS bypass). Static build uses direct calls. */
	useLocalProxy: boolean;
	profiles: Record<ApiProvider, ProviderProfile>;
}

export type PersonaId = 'psychology' | 'haiku' | 'fortune';

export interface LlmProxyRequest {
	provider: ApiProvider;
	apiKey?: string;
	model: string;
	baseUrl?: string;
	systemPrompt: string;
	userPrompt: string;
	temperature?: number;
	maxTokens?: number;
}

export interface ModelsProxyRequest {
	provider: ApiProvider;
	apiKey?: string;
	baseUrl?: string;
}