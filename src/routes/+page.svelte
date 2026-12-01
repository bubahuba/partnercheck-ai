<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import {
		hasUsableApiKey,
		loadApiSettings,
		loadOutputLanguage,
		saveOutputLanguage,
		type OutputLanguageCode
	} from '#lib/ai/apiSettings';
	import { callLlm } from '#lib/ai/llmClient';
	import { buildSystemPrompt, buildUserPrompt } from '#lib/ai/personas';
	import {
		colorValueFromPhone,
		profileFromColorValue,
		sanitizePhone
	} from '#lib/color/phoneColor';
	import AddPhoneDialog from '#lib/components/AddPhoneDialog.svelte';
	import AnswerOverlay from '#lib/components/AnswerOverlay.svelte';
	import ApiSettingsModal from '#lib/components/ApiSettingsModal.svelte';
	import DualPaneView from '#lib/components/DualPaneView.svelte';
	import PersonaPicker from '#lib/components/PersonaPicker.svelte';
	import { applyChromeUiTranslation, refreshChromeUiTranslation } from '#lib/i18n/chromeTranslator';
	import { trackEvent, trackLlmOutcome } from '#lib/analytics';
	import { bootstrapPanesFromStorageAndUrl, persistSharedState } from '#lib/services/columnStorage';
	import type { ColumnEntry, PaneSide } from '#lib/types/contact';
	import type { ApiSettings, PersonaId } from '#lib/types/api';

	const boot = bootstrapPanesFromStorageAndUrl();

	let leftEntries = $state<ColumnEntry[]>(boot.leftEntries);
	let rightEntries = $state<ColumnEntry[]>(boot.rightEntries);
	let leftScrollIndex = $state(boot.leftScrollIndex);
	let rightScrollIndex = $state(boot.rightScrollIndex);
	let leftContactIndex = $state(boot.leftContactIndex);
	let rightContactIndex = $state(boot.rightContactIndex);
	let leftScrollTo = $state<number | null>(boot.initialLeftScrollTo);
	let rightScrollTo = $state<number | null>(boot.initialRightScrollTo);

	let addDialogOpen = $state(false);
	let addSide = $state<PaneSide>('left');
	let addAtStart = $state(false);

	let apiSettings = $state<ApiSettings>(loadApiSettings());
	let outputLanguage = $state<OutputLanguageCode>('en');
	let settingsOpen = $state(false);

	let activePersona = $state<PersonaId | null>(null);
	let answerOpen = $state(false);
	let answerText = $state('');
	let answerLoading = $state(false);
	let answerError = $state<string | null>(null);
	let isFullscreen = $state(false);

	const canCompare = $derived(leftContactIndex >= 0 && rightContactIndex >= 0);
	const fullscreenSupported = $derived(
		typeof document !== 'undefined' && typeof document.documentElement?.requestFullscreen === 'function'
	);
	const personA = $derived.by(() => {
		if (leftContactIndex < 0) return null;
		const entry = leftEntries[leftContactIndex];
		return entry ? profileFromColorValue(entry.color) : null;
	});
	const personB = $derived.by(() => {
		if (rightContactIndex < 0) return null;
		const entry = rightEntries[rightContactIndex];
		return entry ? profileFromColorValue(entry.color) : null;
	});

	function shortLabel(phone: string): string {
		const digits = sanitizePhone(phone);
		return digits.slice(-4) || phone.trim();
	}

	function entryFromPhone(phone: string, contactName: string): ColumnEntry | null {
		const color = colorValueFromPhone(phone);
		if (color === null) return null;
		const name = contactName.trim();
		return {
			phone: phone.trim(),
			color,
			name,
			label: name,
			isFavorite: false
		};
	}

	function syncStorage() {
		persistSharedState(leftEntries, leftScrollIndex, rightScrollIndex);
	}

	function persistLeft() {
		syncStorage();
	}

	function persistRight() {
		syncStorage();
	}

	function openAddDialog(side: PaneSide, atStart: boolean) {
		addSide = side;
		addAtStart = atStart;
		addDialogOpen = true;
	}

	function insertEntry(list: ColumnEntry[], entry: ColumnEntry, atStart: boolean) {
		const next = [...list];
		const index = atStart ? 0 : next.length;
		if (atStart) next.unshift(entry);
		else next.push(entry);
		return { entries: next, index };
	}

	function addPhone(phone: string, contactName: string) {
		const entry = entryFromPhone(phone, contactName);
		if (!entry) return;

		const inserted = insertEntry(leftEntries, entry, addAtStart);
		leftEntries = inserted.entries;
		rightEntries = inserted.entries;

		if (addSide === 'left') {
			leftScrollIndex = inserted.index;
			leftContactIndex = inserted.index;
			leftScrollTo = inserted.index;
		} else {
			rightScrollIndex = inserted.index;
			rightContactIndex = inserted.index;
			rightScrollTo = inserted.index;
		}

		trackEvent('ai-add-contact', { side: addSide, at_start: addAtStart });
		syncStorage();
	}

	function onLeftIndexChange(index: number) {
		leftContactIndex = index;
		if (index >= 0) leftScrollIndex = index;
		persistLeft();
	}

	function finishScrollRequest() {
		leftScrollTo = null;
		rightScrollTo = null;
	}

	function onRightIndexChange(index: number) {
		rightContactIndex = index;
		if (index >= 0) rightScrollIndex = index;
		persistRight();
	}

	function dismissAnswer() {
		activePersona = null;
		answerOpen = false;
		answerText = '';
		answerError = null;
		answerLoading = false;
	}

	function syncFullscreenState() {
		isFullscreen = Boolean(document.fullscreenElement);
	}

	async function toggleFullscreen() {
		try {
			if (!document.fullscreenElement) {
				await document.documentElement.requestFullscreen();
				trackEvent('ai-fullscreen-enter');
			} else {
				await document.exitFullscreen();
				trackEvent('ai-fullscreen-exit');
			}
		} catch {
			/* unsupported or denied */
		}
	}

	async function requestReading(personaId: PersonaId) {
		if (!personA || !personB) return;
		if (!hasUsableApiKey(apiSettings)) {
			settingsOpen = true;
			answerError = 'Add an API key in settings first.';
			answerOpen = true;
			activePersona = personaId;
			return;
		}

		trackEvent('click-ai-persona', { persona: personaId });
		activePersona = personaId;
		answerOpen = true;
		answerLoading = true;
		answerError = null;
		answerText = '';

		const ctx = { personA, personB, outputLanguage };
		const maxTokens = personaId === 'haiku' ? 120 : personaId === 'psychology' ? 500 : 700;
		const temperature = personaId === 'psychology' ? 0.65 : personaId === 'haiku' ? 0.8 : 0.9;

		let llmFailed = false;
		try {
			answerText = await callLlm(
				apiSettings,
				buildSystemPrompt(personaId),
				buildUserPrompt(ctx, personaId),
				{
					temperature,
					maxTokens
				}
			);
		} catch (err) {
			llmFailed = true;
			answerError = err instanceof Error ? err.message : String(err);
		} finally {
			answerLoading = false;
			trackLlmOutcome({
				success: !llmFailed,
				persona: personaId,
				readingText: answerText,
				errorMessage: answerError ?? undefined
			});
		}
	}

	function handleSettingsSave(s: ApiSettings, lang: OutputLanguageCode) {
		apiSettings = s;
		outputLanguage = lang;
		saveOutputLanguage(lang);
		requestAnimationFrame(async () => {
			const ok = await applyChromeUiTranslation(lang, { allowCreate: true });
			if (ok) refreshChromeUiTranslation(lang);
		});
	}

	async function onOutputLanguageLiveChange(lang: OutputLanguageCode) {
		outputLanguage = lang;
		saveOutputLanguage(lang);
		const ok = await applyChromeUiTranslation(lang, { allowCreate: true });
		if (ok) refreshChromeUiTranslation(lang);
	}

	onMount(() => {
		apiSettings = loadApiSettings();
		outputLanguage = loadOutputLanguage();

		if (boot.initialLeftScrollTo != null || boot.initialRightScrollTo != null) {
			requestAnimationFrame(() => {
				requestAnimationFrame(() => {
					leftScrollTo = null;
					rightScrollTo = null;
				});
			});
		}

		if (outputLanguage !== 'en') {
			const run = () => {
				void applyChromeUiTranslation(outputLanguage);
				window.removeEventListener('pointerdown', run, true);
			};
			window.addEventListener('pointerdown', run, true);
		}

		document.addEventListener('fullscreenchange', syncFullscreenState);
		return () => document.removeEventListener('fullscreenchange', syncFullscreenState);
	});

	/** Re-apply Chrome UI translations after Svelte DOM updates (not on language pick — that’s async). */
	$effect(() => {
		void leftEntries.length;
		void rightEntries.length;
		void settingsOpen;
		void answerOpen;
		void answerLoading;
		void addDialogOpen;
		void canCompare;
		void activePersona;
		const lang = untrack(() => outputLanguage);
		queueMicrotask(() => {
			if (lang === 'en') {
				void applyChromeUiTranslation('en');
				return;
			}
			void applyChromeUiTranslation(lang, { allowCreate: false });
		});
	});
</script>

<DualPaneView
	{leftEntries}
	{rightEntries}
	{leftScrollIndex}
	{rightScrollIndex}
	{leftScrollTo}
	{rightScrollTo}
	onLeftIndexChange={onLeftIndexChange}
	onRightIndexChange={onRightIndexChange}
	onAdd={openAddDialog}
	onScrollRequestDone={finishScrollRequest}
/>

<header class="top-bar">
	<h1 class="logo">
		<a
			href="https://partnercheck.huba.sk/"
			target="_blank"
			rel="noopener noreferrer"
			data-translate-ui
		>PartnerCheck</a>
	</h1>
	<div class="top-tools">
		{#if fullscreenSupported}
			<button
				type="button"
				class="top-btn"
				data-translate-ui-aria
				aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
				onclick={toggleFullscreen}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					{#if isFullscreen}
						<path d="M9 5H5v4M5 15v4h4M15 5h4v4M19 15v4h-4" />
					{:else}
						<path d="M4 9V5h4M4 15v4h4M20 9V5h-4M20 15v4h-4" />
					{/if}
				</svg>
			</button>
		{/if}
		<button
			type="button"
			class="top-btn top-btn-text"
			data-translate-ui-aria
			aria-label="API settings"
			onclick={() => {
				settingsOpen = true;
				trackEvent('click-ai-settings');
			}}
		>
			⚙
		</button>
	</div>
</header>

<div class="floating">
	{#if !canCompare}
		<p class="hint" data-translate-ui>Swipe each column to a number, or tap + to add one.</p>
	{/if}
	<PersonaPicker disabled={!canCompare || answerLoading} onSelect={requestReading} />
</div>

<AddPhoneDialog open={addDialogOpen} onClose={() => (addDialogOpen = false)} onSubmit={addPhone} />

{#if answerOpen && activePersona}
	<AnswerOverlay
		text={answerText}
		personaId={activePersona}
		left={personA}
		right={personB}
		loading={answerLoading}
		error={answerError}
		onRetry={() => requestReading(activePersona!)}
		onClose={dismissAnswer}
	/>
{/if}

<ApiSettingsModal
	open={settingsOpen}
	bind:settings={apiSettings}
	bind:outputLanguage
	onOutputLanguageChange={onOutputLanguageLiveChange}
	onSave={handleSettingsSave}
	onClose={() => (settingsOpen = false)}
/>

<style>
	.top-bar {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 5;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: max(0.65rem, env(safe-area-inset-top)) 0.85rem 0.35rem;
		pointer-events: none;
	}

	.logo {
		margin: 0;
		font-size: 1rem;
		font-weight: 600;
		letter-spacing: -0.02em;
		pointer-events: none;
	}

	.logo a {
		color: rgba(255, 255, 255, 0.92);
		text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
		text-decoration: none;
		pointer-events: auto;
	}

	.logo a:hover {
		text-decoration: underline;
		text-underline-offset: 0.15em;
	}

	.top-tools {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		pointer-events: auto;
	}

	.top-btn {
		display: grid;
		place-items: center;
		border: 1px solid rgba(255, 255, 255, 0.25);
		background: rgba(0, 0, 0, 0.35);
		color: #fff;
		width: 2.35rem;
		height: 2.35rem;
		border-radius: 0.55rem;
		cursor: pointer;
		font-size: 1rem;
		backdrop-filter: blur(8px);
		padding: 0;
	}

	.top-btn svg {
		width: 1.15rem;
		height: 1.15rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.floating {
		position: fixed;
		left: 50%;
		bottom: max(1rem, env(safe-area-inset-bottom));
		transform: translateX(-50%);
		z-index: 10;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.55rem;
		width: min(36rem, calc(100% - 2rem));
	}

	.hint {
		margin: 0;
		padding: 0.35rem 0.75rem;
		border-radius: 999px;
		background: rgba(0, 0, 0, 0.45);
		border: 1px solid rgba(255, 255, 255, 0.2);
		color: rgba(255, 255, 255, 0.82);
		font-size: 0.82rem;
		text-align: center;
		backdrop-filter: blur(8px);
	}
</style>