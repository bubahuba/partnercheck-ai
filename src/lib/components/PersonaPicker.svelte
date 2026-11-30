<script lang="ts">
	import { PERSONA_LABELS } from '#lib/ai/personas';
	import type { PersonaId } from '#lib/types/api';

	interface Props {
		disabled?: boolean;
		onSelect: (id: PersonaId) => void;
	}

	let { disabled = false, onSelect }: Props = $props();

	const ids: PersonaId[] = ['psychology', 'haiku', 'fortune'];
</script>

<div class="picker">
	{#each ids as id (id)}
		<button type="button" class="pill" data-translate-ui {disabled} onclick={() => onSelect(id)}>
			{PERSONA_LABELS[id]}
		</button>
	{/each}
</div>

<style>
	.picker {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		justify-content: center;
	}

	.pill {
		border: 1px solid rgba(255, 255, 255, 0.45);
		background: rgba(0, 0, 0, 0.45);
		color: #fff;
		padding: 0.55rem 1rem;
		border-radius: 999px;
		font-size: 0.95rem;
		cursor: pointer;
		backdrop-filter: blur(8px);
	}

	.pill:hover:not(:disabled) {
		background: rgba(255, 255, 255, 0.14);
	}

	.pill:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>