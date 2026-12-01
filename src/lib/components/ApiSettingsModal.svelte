<script lang="ts">
	import {
		API_KEY_LOCAL_STORAGE_DISCLAIMER,
		CURSOR_PROVIDER_HINT,
		OUTPUT_LANGUAGES,
		PROVIDER_API_KEY_HELP,
		PROVIDER_META,
		type OutputLanguageCode,
		createDefaultApiSettings,
		saveApiSettings,
		type ProviderPresetMeta
	} from '#lib/ai/apiSettings';
	import { filterSelectableModels, isSelectableChatModel } from '#lib/ai/modelFilter';
	import { fetchProviderModels, testApiConnection } from '#lib/ai/llmClient';
	import type { ApiSettings } from '#lib/types/api';

	interface Props {
		open: boolean;
		settings: ApiSettings;
		outputLanguage: OutputLanguageCode;
		onSave: (settings: ApiSettings, outputLanguage: OutputLanguageCode) => void;
		onOutputLanguageChange?: (code: OutputLanguageCode) => void;
		onClose: () => void;
	}

	let {
		open,
		settings = $bindable(),
		outputLanguage = $bindable(),
		onSave,
		onOutputLanguageChange,
		onClose
	}: Props = $props();

	let busy = $state(false);
	let status = $state<string | null>(null);

	const providers = Object.values(PROVIDER_META) as ProviderPresetMeta[];

	const apiKeyHelp = $derived(PROVIDER_API_KEY_HELP[settings.activeProvider]);

	function activeProfile() {
		return settings.profiles[settings.activeProvider];
	}

	function patchProfile(patch: Partial<ReturnType<typeof activeProfile>>) {
		settings = {
			...settings,
			profiles: {
				...settings.profiles,
				[settings.activeProvider]: {
					...settings.profiles[settings.activeProvider],
					...patch
				}
			}
		};
	}

	async function loadModels() {
		busy = true;
		status = null;
		try {
			const models = filterSelectableModels(settings.activeProvider, await fetchProviderModels(settings));
			patchProfile({ fetchedModels: models, fetchedAt: Date.now() });
			const current = activeProfile().model;
			if (!isSelectableChatModel(settings.activeProvider, current) || !models.some((m) => m.id === current)) {
				const fallback = models[0]?.id ?? PROVIDER_META[settings.activeProvider].defaultModel;
				patchProfile({ model: fallback });
				status = `Loaded ${models.length} models. Active model set to ${fallback}.`;
			} else {
				status = `Loaded ${models.length} models.`;
			}
		} catch (err) {
			status = err instanceof Error ? err.message : String(err);
		} finally {
			busy = false;
		}
	}

	async function testConnection() {
		busy = true;
		status = null;
		const result = await testApiConnection(settings);
		status = result.ok ? 'Connection OK.' : result.error;
		busy = false;
	}

	function handleSave() {
		saveApiSettings(settings);
		onSave(settings, outputLanguage);
		onClose();
	}

	function handleReset() {
		settings = createDefaultApiSettings();
		status = 'Reset to defaults (not saved yet).';
	}

	function onLanguageSelect(e: Event) {
		const code = (e.currentTarget as HTMLSelectElement).value as OutputLanguageCode;
		outputLanguage = code;
		onOutputLanguageChange?.(code);
	}
</script>

{#if open}
	<div class="backdrop" role="presentation" onclick={onClose}></div>
	<div class="modal" role="dialog" aria-labelledby="api-settings-title">
		<h2 id="api-settings-title" data-translate-ui>API settings</h2>

		{#if import.meta.env.DEV}
			<label class="field checkbox">
				<input
					type="checkbox"
					checked={settings.useLocalProxy}
					onchange={(e) => {
						settings = { ...settings, useLocalProxy: e.currentTarget.checked };
					}}
				/>
				<span>Use local dev proxy (<code>npm run dev</code> only — bypasses CORS)</span>
			</label>
		{/if}

		<label class="field">
			<span data-translate-ui>Provider</span>
			<select
				bind:value={settings.activeProvider}
				onchange={() => {
					status = null;
				}}
			>
				{#each providers as p (p.id)}
					<option value={p.id}>{p.label}</option>
				{/each}
			</select>
		</label>

		<label class="field">
			<span data-translate-ui>API key</span>
			<div class="api-key-row">
				<input
					type="password"
					placeholder={PROVIDER_META[settings.activeProvider].keyPlaceholder}
					value={activeProfile().apiKey}
					oninput={(e) => patchProfile({ apiKey: e.currentTarget.value })}
					autocomplete="off"
				/>
				<span class="help-wrap">
					<button
						type="button"
						class="help-icon"
						aria-label={apiKeyHelp.ariaLabel}
						aria-describedby="api-key-help-tip"
					>
						<span aria-hidden="true">?</span>
					</button>
					<span id="api-key-help-tip" class="help-tip" role="tooltip">
						<span data-translate-ui>{apiKeyHelp.text}</span>
						<a
							href={apiKeyHelp.linkUrl}
							target="_blank"
							rel="noopener noreferrer"
							data-translate-ui
						>
							{apiKeyHelp.linkLabel}
						</a>
						<span class="help-tip-disclaimer" data-translate-ui>{API_KEY_LOCAL_STORAGE_DISCLAIMER}</span>
					</span>
				</span>
			</div>
		</label>

		{#if PROVIDER_META[settings.activeProvider].supportsBaseUrl}
			<label class="field">
				<span data-translate-ui>Base URL</span>
				<input
					type="url"
					value={activeProfile().baseUrl ?? ''}
					oninput={(e) => patchProfile({ baseUrl: e.currentTarget.value })}
				/>
			</label>
		{/if}

		{#if settings.activeProvider === 'cursor'}
			<p class="hint">{CURSOR_PROVIDER_HINT}</p>
		{/if}

		<label class="field">
			<span data-translate-ui>Model ID</span>
			<input
				type="text"
				value={activeProfile().model}
				oninput={(e) => patchProfile({ model: e.currentTarget.value })}
			/>
		</label>

		{#if activeProfile().fetchedModels?.length}
			<label class="field">
				<span data-translate-ui>Pick from fetched list</span>
				<select
					value={activeProfile().model}
					onchange={(e) => patchProfile({ model: e.currentTarget.value })}
				>
					{#each activeProfile().fetchedModels ?? [] as m (m.id)}
						<option value={m.id}>{m.label}</option>
					{/each}
				</select>
			</label>
		{/if}

		<div class="row">
			<button type="button" disabled={busy} data-translate-ui onclick={loadModels}
				>Fetch models</button
			>
			<button type="button" disabled={busy} data-translate-ui onclick={testConnection}
				>Test</button
			>
		</div>

		<label class="field">
			<span data-translate-ui>AI output language</span>
			<select bind:value={outputLanguage} onchange={onLanguageSelect}>
				{#each OUTPUT_LANGUAGES as lang (lang.code)}
					<option value={lang.code}>{lang.label}</option>
				{/each}
			</select>
		</label>

		{#if status}
			<p class="status">{status}</p>
		{/if}

		<div class="actions">
			<button type="button" class="ghost" data-translate-ui onclick={handleReset}>Reset</button>
			<button type="button" class="primary" data-translate-ui onclick={handleSave}>Save</button>
		</div>
	</div>
{/if}

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.55);
		z-index: 40;
	}

	.modal {
		position: fixed;
		z-index: 41;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -50%);
		width: min(26rem, calc(100% - 2rem));
		max-height: calc(100vh - 2rem);
		overflow: auto;
		background: #16161c;
		color: #eee;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 0.85rem;
		padding: 1.25rem;
	}

	h2 {
		margin: 0 0 1rem;
		font-size: 1.15rem;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		margin-bottom: 0.85rem;
		font-size: 0.85rem;
		color: rgba(255, 255, 255, 0.75);
	}

	.field.checkbox {
		flex-direction: row;
		align-items: flex-start;
		gap: 0.5rem;
	}

	.field.checkbox input {
		width: auto;
		margin-top: 0.15rem;
	}

	.field.checkbox code {
		font-size: 0.8em;
	}

	.api-key-row {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.api-key-row input {
		flex: 1;
		min-width: 0;
	}

	.help-wrap {
		position: relative;
		flex-shrink: 0;
	}

	.help-icon {
		display: grid;
		place-items: center;
		width: 1.35rem;
		height: 1.35rem;
		padding: 0;
		border: 1px solid rgba(255, 255, 255, 0.35);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.06);
		color: rgba(255, 255, 255, 0.85);
		font-size: 0.72rem;
		font-weight: 600;
		line-height: 1;
		cursor: help;
	}

	.help-icon:hover,
	.help-icon:focus-visible {
		border-color: rgba(255, 255, 255, 0.55);
		background: rgba(255, 255, 255, 0.12);
		outline: none;
	}

	.help-tip {
		position: absolute;
		right: 0;
		bottom: calc(100% + 0.4rem);
		z-index: 2;
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		width: min(16rem, calc(100vw - 3rem));
		padding: 0.55rem 0.65rem;
		border-radius: 0.45rem;
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: #1e1e26;
		box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
		font-size: 0.78rem;
		line-height: 1.4;
		color: rgba(255, 255, 255, 0.88);
		pointer-events: none;
		opacity: 0;
		visibility: hidden;
		transform: translateY(0.2rem);
		transition:
			opacity 0.12s ease,
			visibility 0.12s ease,
			transform 0.12s ease;
	}

	.help-tip a {
		color: #8ab4ff;
		text-decoration: none;
		font-weight: 500;
	}

	.help-tip a:hover {
		text-decoration: underline;
	}

	.help-tip-disclaimer {
		margin-top: 0.15rem;
		padding-top: 0.45rem;
		border-top: 1px solid rgba(255, 255, 255, 0.1);
		font-size: 0.72rem;
		line-height: 1.35;
		color: rgba(255, 255, 255, 0.58);
	}

	.help-wrap:hover .help-tip,
	.help-wrap:focus-within .help-tip {
		pointer-events: auto;
		opacity: 1;
		visibility: visible;
		transform: translateY(0);
	}

	input,
	select {
		width: 100%;
		padding: 0.5rem 0.6rem;
		border-radius: 0.45rem;
		border: 1px solid rgba(255, 255, 255, 0.18);
		background: #0e0e12;
		color: #fff;
		font-size: 0.95rem;
	}

	.row {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 0.85rem;
	}

	.row button {
		flex: 1;
		padding: 0.45rem;
		border-radius: 0.45rem;
		border: 1px solid rgba(255, 255, 255, 0.2);
		background: #222;
		color: #fff;
		cursor: pointer;
	}

	.status {
		font-size: 0.85rem;
		color: rgba(255, 255, 255, 0.65);
		margin: 0 0 0.75rem;
	}

	.hint {
		font-size: 0.8rem;
		line-height: 1.45;
		color: rgba(255, 255, 255, 0.58);
		margin: -0.25rem 0 0.85rem;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
	}

	.actions button {
		padding: 0.5rem 0.9rem;
		border-radius: 0.45rem;
		cursor: pointer;
		border: 1px solid rgba(255, 255, 255, 0.2);
	}

	.ghost {
		background: transparent;
		color: #ddd;
	}

	.primary {
		background: #fff;
		color: #111;
		border-color: #fff;
	}
</style>