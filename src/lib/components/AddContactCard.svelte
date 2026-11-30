<script lang="ts">
	interface Props {
		onAdd: () => void;
		/** See-through so intro color shows behind the + control. */
		ghost?: boolean;
	}

	let { onAdd, ghost = false }: Props = $props();
</script>

<!-- Full slide is draggable; only the + circle is a button. -->
<div class="add-card" class:ghost>
	<button type="button" class="plus-btn" aria-label="Add number" onclick={onAdd}>
		<span class="plus" aria-hidden="true">+</span>
	</button>
</div>

<style>
	.add-card {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		background: #1a1a1a;
	}

	.add-card.ghost {
		background: transparent;
	}

	.plus-btn {
		margin: 0;
		padding: 0;
		border: none;
		background: transparent;
		cursor: pointer;
	}

	.plus {
		display: grid;
		place-items: center;
		width: 3.25rem;
		height: 3.25rem;
		border-radius: 50%;
		border: 1px solid rgba(255, 255, 255, 0.35);
		color: rgba(255, 255, 255, 0.88);
		font-size: 2rem;
		line-height: 1;
		background: rgba(255, 255, 255, 0.06);
	}

	.plus-btn:hover .plus,
	.plus-btn:focus-visible .plus {
		background: rgba(255, 255, 255, 0.12);
	}
</style>