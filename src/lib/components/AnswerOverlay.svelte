<script lang="ts">
	import type { PersonaId } from '#lib/types/api';

	interface Props {
		text: string;
		personaId: PersonaId;
		loading?: boolean;
		error?: string | null;
		onRetry?: () => void;
		onClose?: () => void;
	}

	let {
		text,
		personaId,
		loading = false,
		error = null,
		onRetry,
		onClose
	}: Props = $props();
</script>

<div class="scrim" role="dialog" aria-modal="true" aria-labelledby="answer-title">
	<div class="panel">
		<div class="panel-top">
			<h2 id="answer-title" class="title" data-translate-ui>Reading</h2>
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

	.panel {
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

	.panel-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 1rem;
	}

	.title {
		margin: 0;
		font-size: 1rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.7);
	}

	.icon-btn {
		border: none;
		background: transparent;
		color: rgba(255, 255, 255, 0.7);
		font-size: 1.1rem;
		cursor: pointer;
		padding: 0.25rem 0.4rem;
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