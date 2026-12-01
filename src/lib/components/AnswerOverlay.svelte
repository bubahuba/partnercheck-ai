<script lang="ts">
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { isRtlOutputLanguage, loadOutputLanguage } from '#lib/ai/apiSettings';
	import type { PersonColorProfile } from '#lib/color/phoneColor';
	import { refreshChromeUiTranslation } from '#lib/i18n/chromeTranslator';
	import {
		buildReadingCard,
		type ReadingCard,
		readingCardPngBlob,
		readingCardPreviewObjectUrl
	} from '#lib/share/readingCard';
	import { trackShareReading } from '#lib/analytics';
	import { absoluteShareUrl, uploadReadingSvg } from '#lib/share/uploadReadingSvg';
	import type { PersonaId } from '#lib/types/api';

	interface Props {
		text: string;
		personaId: PersonaId;
		left?: PersonColorProfile | null;
		right?: PersonColorProfile | null;
		loading?: boolean;
		error?: string | null;
		onRetry?: () => void;
		onClose?: () => void;
	}

	let {
		text,
		personaId,
		left = null,
		right = null,
		loading = false,
		error = null,
		onRetry,
		onClose
	}: Props = $props();

	let shareOpen = $state(false);
	let shareBusy = $state(false);
	let shareError = $state<string | null>(null);
	let previewObjectUrl = $state<string | null>(null);
	let shareCard = $state<ReadingCard | null>(null);
	let shareImagePath = $state<string | null>(null);
	let shareLinkError = $state<string | null>(null);
	let copied = $state<'text' | 'image' | 'link' | null>(null);
	let copyError = $state<string | null>(null);

	let copiedTimer: ReturnType<typeof setTimeout> | undefined;

	const focusShareDialog: Attachment = (node) => {
		if (node instanceof HTMLElement) node.focus();
	};

	const canShare = $derived(
		!loading && !error && text.trim().length > 0 && left != null && right != null
	);

	const previewSrc = $derived(
		shareImagePath ? absoluteShareUrl(shareImagePath) : previewObjectUrl
	);

	function revokePreviewUrl() {
		if (previewObjectUrl) {
			URL.revokeObjectURL(previewObjectUrl);
			previewObjectUrl = null;
		}
	}

	function closeShare() {
		shareOpen = false;
		clearTimeout(copiedTimer);
		copied = null;
		copyError = null;
		shareImagePath = null;
		shareLinkError = null;
		revokePreviewUrl();
	}

	async function openShare() {
		if (!left || !right || !text.trim()) return;
		shareOpen = true;
		shareBusy = true;
		shareError = null;
		revokePreviewUrl();
		shareCard = null;
		shareImagePath = null;
		shareLinkError = null;
		copied = null;
		copyError = null;
		try {
			const outputLang = loadOutputLanguage();
			const card = buildReadingCard({
				left,
				right,
				text,
				haiku: personaId === 'haiku',
				rtl: isRtlOutputLanguage(outputLang)
			});
			shareCard = card;
			previewObjectUrl = readingCardPreviewObjectUrl(card);
			const uploaded = await uploadReadingSvg(card.svg).catch((err: unknown) => {
				shareLinkError = err instanceof Error ? err.message : String(err);
				return null;
			});
			if (uploaded) shareImagePath = uploaded.url;
		} catch (err) {
			shareError = err instanceof Error ? err.message : String(err);
		} finally {
			shareBusy = false;
			if (!shareError && text.trim()) {
				trackShareReading({
					persona: personaId,
					readingText: text,
					svgUrl: shareImagePath ? absoluteShareUrl(shareImagePath) : null
				});
			}
			await tick();
			refreshChromeUiTranslation(loadOutputLanguage());
		}
	}

	function markCopied(which: 'text' | 'image' | 'link') {
		copied = which;
		copyError = null;
		clearTimeout(copiedTimer);
		copiedTimer = setTimeout(() => {
			copied = null;
		}, 1600);
	}

	async function copyText() {
		try {
			await navigator.clipboard.writeText(text);
			markCopied('text');
		} catch (err) {
			copyError = err instanceof Error ? err.message : String(err);
		}
	}

	async function copyImage() {
		if (!shareCard) return;
		try {
			const png = await readingCardPngBlob(shareCard);
			await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
			markCopied('image');
		} catch (err) {
			copyError = err instanceof Error ? err.message : String(err);
		}
	}

	async function copyImageLink() {
		if (!shareImagePath) return;
		try {
			await navigator.clipboard.writeText(absoluteShareUrl(shareImagePath));
			markCopied('link');
		} catch (err) {
			copyError = err instanceof Error ? err.message : String(err);
		}
	}

</script>

<div
	class="scrim"
	role="dialog"
	aria-modal="true"
	aria-label="Reading"
	data-translate-ui-aria
>
	<div class="panel">
		<div class="panel-top">
			<div class="panel-tools">
				{#if canShare}
					<span class="tool">
						<button
							type="button"
							class="icon-btn"
							data-translate-ui-aria
							aria-label="Share"
							onclick={openShare}
						>
							<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M12 3v10" />
								<path d="M8.5 6.5 12 3l3.5 3.5" />
								<path d="M5 12.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6.5" />
							</svg>
						</button>
						<span class="tip" role="tooltip" data-translate-ui>Share</span>
					</span>
				{/if}
				{#if onClose}
					<button
						type="button"
						class="icon-btn"
						data-translate-ui-aria
						onclick={onClose}
						aria-label="Close"
					>✕</button>
				{/if}
			</div>
		</div>

		{#if loading}
			<p class="status" data-translate-ui>Consulting the colors…</p>
		{:else if error}
			<p class="status error">{error}</p>
			{#if onRetry}
				<button type="button" class="retry" data-translate-ui onclick={onRetry}>Try again</button>
			{/if}
		{:else}
			<div class="answer" class:haiku={personaId === 'haiku'}>
				{text}
			</div>
		{/if}
	</div>
</div>

{#if shareOpen}
	<div
		class="scrim share-scrim"
		role="dialog"
		aria-modal="true"
		aria-label="Share"
		data-translate-ui-aria
		tabindex="-1"
		{@attach focusShareDialog}
		onclick={(event) => {
			if (event.target === event.currentTarget) closeShare();
		}}
		onkeydown={(event) => {
			if (event.key === 'Escape') {
				event.stopPropagation();
				closeShare();
			}
		}}
	>
		<div class="share-panel">
			{#if shareBusy}
				<p class="status" data-translate-ui>Preparing image…</p>
			{:else if shareError}
				<p class="status error">{shareError}</p>
			{:else if previewSrc}
				<div class="preview-wrap">
					<object
						class="preview-svg"
						type="image/svg+xml"
						data={previewSrc}
						title="Reading"
						aria-label="Reading"
					></object>
				</div>
			{/if}

			<div class="share-actions">
				<span class="tool action-tool">
					<button
						type="button"
						class="action-btn"
						data-translate-ui-aria
						aria-label="Copy text only"
						onclick={copyText}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<rect x="7" y="7" width="11" height="13" rx="1.5" />
							<path d="M5 16.5V5.5A1.5 1.5 0 0 1 6.5 4H15" />
							<path d="M10 11.5h5" />
							<path d="M10 14.5h5" />
							<path d="M10 17.5h3" />
						</svg>
					</button>
					<span class="tip" role="tooltip">
						<span data-translate-ui class:gone={copied === 'text'}>Copy text only</span>
						<span data-translate-ui class:gone={copied !== 'text'}>Copied</span>
					</span>
				</span>
				<span class="tool action-tool">
					<button
						type="button"
						class="action-btn"
						data-translate-ui-aria
						aria-label="Copy image"
						disabled={!shareCard}
						onclick={copyImage}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<rect x="4" y="5" width="16" height="14" rx="2" />
							<circle cx="9" cy="10" r="1.3" />
							<path d="M4.5 16.5 9 12.5l3 2.2 2.4-1.8 5.1 3.6" />
						</svg>
					</button>
					<span class="tip" role="tooltip">
						<span data-translate-ui class:gone={copied === 'image'}>Copy image</span>
						<span data-translate-ui class:gone={copied !== 'image'}>Copied</span>
					</span>
				</span>
				<span class="tool action-tool">
					<button
						type="button"
						class="action-btn"
						data-translate-ui-aria
						aria-label="Copy image link"
						disabled={!shareImagePath}
						onclick={copyImageLink}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M10 13a5 5 0 0 1 7.07 0l1.41 1.41a5 5 0 0 1-7.07 7.07l-1.79-1.79" />
							<path d="M14 11a5 5 0 0 1-7.07 0L5.52 9.59a5 5 0 0 1 7.07-7.07l1.79 1.79" />
						</svg>
					</button>
					<span class="tip" role="tooltip">
						<span data-translate-ui class:gone={copied === 'link'}>Copy image link</span>
						<span data-translate-ui class:gone={copied !== 'link'}>Copied</span>
					</span>
				</span>
			</div>
			{#if shareLinkError}
				<p class="status error">{shareLinkError}</p>
			{/if}
			{#if copyError}
				<p class="status error">{copyError}</p>
			{/if}
		</div>
	</div>
{/if}

<style>
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 20;
		display: grid;
		place-items: center;
		padding: 1.25rem;
		background: rgba(0, 0, 0, 0.42);
	}

	.share-scrim {
		z-index: 30;
		background: rgba(0, 0, 0, 0.55);
	}

	.share-scrim:focus {
		outline: none;
	}

	.panel,
	.share-panel {
		width: min(42rem, 100%);
		max-height: min(80vh, 640px);
		overflow: auto;
		background: rgba(18, 18, 22, 0.88);
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 1rem;
		padding: 1.25rem 1.5rem 1.5rem;
		color: #f2f2f5;
		backdrop-filter: blur(10px);
	}

	.share-panel {
		width: min(28rem, 100%);
		padding: 0.85rem;
	}

	.panel-top {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		margin-bottom: 0.65rem;
	}

	.panel-tools {
		display: flex;
		align-items: center;
		gap: 0.15rem;
	}

	.icon-btn,
	.action-btn {
		position: relative;
		border: none;
		background: transparent;
		color: rgba(255, 255, 255, 0.7);
		cursor: pointer;
		padding: 0.25rem 0.4rem;
	}

	.icon-btn {
		font-size: 1.1rem;
		line-height: 1;
	}

	.action-btn {
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		border: 1px solid rgba(255, 255, 255, 0.28);
		border-radius: 0.55rem;
		background: rgba(0, 0, 0, 0.35);
		color: #fff;
	}

	.action-btn:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	.icon-btn svg,
	.action-btn svg {
		width: 1.15rem;
		height: 1.15rem;
		display: block;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.tool {
		position: relative;
		display: inline-flex;
	}

	.tip {
		position: absolute;
		top: calc(100% + 0.35rem);
		left: 50%;
		z-index: 2;
		transform: translateX(-50%);
		padding: 0.28rem 0.5rem;
		border-radius: 0.4rem;
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: #1e1e26;
		box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
		color: rgba(255, 255, 255, 0.9);
		font-size: 0.75rem;
		line-height: 1.2;
		white-space: nowrap;
		pointer-events: none;
		opacity: 0;
		visibility: hidden;
	}

	.action-tool .tip {
		top: auto;
		bottom: calc(100% + 0.4rem);
	}

	.tool:hover .tip,
	.tool:focus-within .tip {
		opacity: 1;
		visibility: visible;
	}

	.gone {
		display: none;
	}

	.preview-wrap {
		width: min(100%, 520px, 62vh);
		aspect-ratio: 1 / 1;
		margin-inline: auto;
		overflow: hidden;
		border-radius: 0.65rem;
		background: rgba(0, 0, 0, 0.25);
	}

	.preview-wrap .preview-svg {
		display: block;
		width: 100%;
		height: 100%;
		border: none;
		pointer-events: auto;
	}

	.share-actions {
		display: flex;
		justify-content: center;
		gap: 0.75rem;
		margin-top: 0.85rem;
	}

	.answer {
		font-size: 1.05rem;
		line-height: 1.65;
		white-space: pre-wrap;
	}

	.answer.haiku {
		font-size: clamp(1.35rem, 4vw, 2rem);
		line-height: 1.45;
		text-align: center;
		font-weight: 500;
		padding: 0.5rem 0.25rem;
	}

	.status {
		margin: 0.5rem 0;
		color: rgba(255, 255, 255, 0.75);
	}

	.status.error {
		color: #ffb4b4;
	}

	.retry {
		margin-top: 0.75rem;
		border: 1px solid rgba(255, 255, 255, 0.35);
		background: transparent;
		color: #fff;
		padding: 0.45rem 0.9rem;
		border-radius: 0.5rem;
		cursor: pointer;
	}
</style>
