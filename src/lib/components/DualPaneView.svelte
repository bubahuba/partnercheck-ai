<script lang="ts">
	import type { ColumnEntry, PaneSide } from '#lib/types/contact';
	import ColorPane from '#lib/components/ColorPane.svelte';

	interface Props {
		leftEntries: ColumnEntry[];
		rightEntries: ColumnEntry[];
		leftScrollIndex: number;
		rightScrollIndex: number;
		leftScrollTo?: number | null;
		rightScrollTo?: number | null;
		innerRatio?: number;
		onLeftIndexChange: (index: number) => void;
		onRightIndexChange: (index: number) => void;
		onAdd: (side: PaneSide, atStart: boolean) => void;
		onScrollRequestDone?: () => void;
	}

	let {
		leftEntries,
		rightEntries,
		leftScrollIndex,
		rightScrollIndex,
		leftScrollTo = null,
		rightScrollTo = null,
		innerRatio = 0.2,
		onLeftIndexChange,
		onRightIndexChange,
		onAdd,
		onScrollRequestDone
	}: Props = $props();
</script>

<div class="dual">
	<section class="column" aria-label="Left colors">
		<ColorPane
			entries={leftEntries}
			scrollIndex={leftScrollIndex}
			{innerRatio}
			scrollToIndex={leftScrollTo}
			{onScrollRequestDone}
			phaseOffsetMs={0}
			onIndexChange={onLeftIndexChange}
			onAddStart={() => onAdd('left', true)}
			onAddEnd={() => onAdd('left', false)}
		/>
	</section>
	<section class="column" aria-label="Right colors">
		<ColorPane
			entries={rightEntries}
			scrollIndex={rightScrollIndex}
			{innerRatio}
			scrollToIndex={rightScrollTo}
			{onScrollRequestDone}
			phaseOffsetMs={2500}
			onIndexChange={onRightIndexChange}
			onAddStart={() => onAdd('right', true)}
			onAddEnd={() => onAdd('right', false)}
		/>
	</section>
</div>

<style>
	.dual {
		position: fixed;
		inset: 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		z-index: 0;
		background: #000;
	}

	.column {
		min-width: 0;
		min-height: 0;
		height: 100%;
		border-right: 1px solid rgba(255, 255, 255, 0.06);
	}

	.column:last-child {
		border-right: none;
	}
</style>