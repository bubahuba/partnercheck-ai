<script lang="ts">
	import { onMount } from 'svelte';
	import type { ColumnEntry } from '#lib/types/contact';
	import { columnEntryKey } from '#lib/types/contact';
	import AddContactCard from '#lib/components/AddContactCard.svelte';
	import ColorContactCard from '#lib/components/ColorContactCard.svelte';
	import IntroColorBackground from '#lib/components/IntroColorBackground.svelte';

	interface Props {
		entries: ColumnEntry[];
		scrollIndex?: number;
		innerRatio?: number;
		onIndexChange?: (index: number) => void;
		onAddStart: () => void;
		onAddEnd: () => void;
		scrollToIndex?: number | null;
		onScrollRequestDone?: () => void;
		phaseOffsetMs?: number;
	}

	let {
		entries,
		scrollIndex = 0,
		innerRatio = 0.2,
		onIndexChange,
		onAddStart,
		onAddEnd,
		scrollToIndex = null,
		onScrollRequestDone,
		phaseOffsetMs = 0
	}: Props = $props();

	const showIntro = $derived(entries.length === 0);

	let trackEl = $state<HTMLDivElement | null>(null);
	let dragging = $state(false);

	const slideCount = $derived(entries.length === 0 ? 2 : entries.length + 2);

	const DRAG_THRESHOLD_PX = 10;

	let pointerId: number | null = null;
	let pointerDown = false;
	let didDrag = false;
	let dragStartX = 0;
	let dragStartScroll = 0;
	let previousEntries: ColumnEntry[] | null = null;
	let slideBeforeEntriesChange = 0;
	let visibleNameKeys = $state<Record<string, boolean>>({});

	function slideWidth(): number {
		return trackEl?.clientWidth ?? 0;
	}

	function indexFromScroll(): number {
		const w = slideWidth();
		if (!trackEl || w <= 0) return 0;
		const raw = Math.round(trackEl.scrollLeft / w);
		return Math.max(0, Math.min(raw, slideCount - 1));
	}

	function contactIndexFromSlide(slide: number): number | null {
		if (entries.length === 0) return null;
		if (slide <= 0 || slide >= slideCount - 1) return null;
		return slide - 1;
	}

	function scrollToSlide(slide: number, behavior: ScrollBehavior = 'smooth') {
		const w = slideWidth();
		if (!trackEl || w <= 0) return false;
		const clamped = Math.max(0, Math.min(slide, slideCount - 1));
		slideBeforeEntriesChange = clamped;
		const left = clamped * w;
		if (behavior === 'auto') trackEl.scrollLeft = left;
		else trackEl.scrollTo({ left, behavior });
		return true;
	}

	function sameEntries(a: ColumnEntry[], b: ColumnEntry[]): boolean {
		if (a.length !== b.length) return false;
		for (let i = 0; i < a.length; i++) {
			if (a[i].phone !== b[i].phone || a[i].color !== b[i].color) return false;
		}
		return true;
	}

	/** Slide that still shows the card the user was on after an insert on the other pane. */
	function preservedSlide(prev: ColumnEntry[], next: ColumnEntry[], slide: number): number {
		if (slide <= 0) return 0;
		if (prev.length === 0 || slide >= prev.length + 1) {
			return next.length === 0 ? 1 : next.length + 1;
		}
		const visible = prev[slide - 1];
		const newIndex = next.findIndex((e) => e.phone === visible.phone && e.color === visible.color);
		if (newIndex < 0) return Math.min(slide, next.length + 1);
		return newIndex + 1;
	}

	function emitIndex() {
		const slide = indexFromScroll();
		const contactIdx = contactIndexFromSlide(slide);
		onIndexChange?.(contactIdx ?? -1);
	}

	function snapToNearest(behavior: ScrollBehavior = 'smooth') {
		const w = slideWidth();
		if (!trackEl || w <= 0) return;
		const slide = indexFromScroll();
		trackEl.scrollTo({ left: slide * w, behavior });
		emitIndex();
	}

	function isInteractiveTarget(target: EventTarget | null): boolean {
		if (!(target instanceof Element)) return false;
		return Boolean(target.closest('button, a, input, select, textarea, label'));
	}

	function toggleNameForKey(key: string) {
		const next = { ...visibleNameKeys };
		if (next[key]) delete next[key];
		else next[key] = true;
		visibleNameKeys = next;
	}

	function onPointerDown(e: PointerEvent) {
		if (!trackEl || e.button !== 0 || isInteractiveTarget(e.target)) return;
		pointerDown = true;
		didDrag = false;
		pointerId = e.pointerId;
		dragStartX = e.clientX;
		dragStartScroll = trackEl.scrollLeft;
	}

	function onPointerMove(e: PointerEvent) {
		if (!pointerDown || !trackEl || e.pointerId !== pointerId) return;
		const dx = e.clientX - dragStartX;
		if (!didDrag && Math.abs(dx) >= DRAG_THRESHOLD_PX) {
			didDrag = true;
			dragging = true;
			trackEl.setPointerCapture(e.pointerId);
		}
		if (didDrag) trackEl.scrollLeft = dragStartScroll - dx;
	}

	function endDrag(e: PointerEvent) {
		if (!pointerDown || !trackEl || e.pointerId !== pointerId) return;

		if (!didDrag && e.target instanceof Element) {
			const card = e.target.closest('.color-card');
			const key = card?.getAttribute('data-entry-key');
			if (key) toggleNameForKey(key);
		}

		if (didDrag) snapToNearest('smooth');

		if (didDrag && trackEl.hasPointerCapture(e.pointerId)) {
			trackEl.releasePointerCapture(e.pointerId);
		}

		pointerDown = false;
		didDrag = false;
		dragging = false;
		pointerId = null;
	}

	function onScroll() {
		if (dragging || !trackEl) return;
		slideBeforeEntriesChange = indexFromScroll();
		emitIndex();
	}

	function onScrollEnd() {
		if (!dragging) snapToNearest('smooth');
	}

	onMount(() => {
		queueMicrotask(() => {
			const startSlide =
				entries.length === 0 ? 0 : Math.min(scrollIndex + 1, slideCount - 2);
			scrollToSlide(startSlide, 'auto');
			emitIndex();
		});
	});

	$effect.pre(() => {
		void entries.length;
		if (!trackEl || slideWidth() <= 0) return;
		slideBeforeEntriesChange = indexFromScroll();
	});

	$effect(() => {
		const target = scrollToIndex;
		const len = entries.length;
		if (target == null || !trackEl || len === 0) return;
		const slide = Math.min(target + 1, len);
		requestAnimationFrame(() => {
			scrollToSlide(slide, 'auto');
			requestAnimationFrame(() => {
				scrollToSlide(slide, 'auto');
				onScrollRequestDone?.();
			});
		});
	});

	$effect(() => {
		const next = entries;
		const pendingScroll = scrollToIndex;
		if (!trackEl) return;
		const prev = previousEntries;
		previousEntries = next;
		if (!prev || pendingScroll != null || sameEntries(prev, next)) return;
		const slide = slideBeforeEntriesChange;
		queueMicrotask(() => {
			if (scrollToIndex != null) return;
			const destination = preservedSlide(prev, next, slide);
			if (destination !== indexFromScroll()) scrollToSlide(destination, 'auto');
		});
	});
</script>

<div class="shell">
	{#if showIntro}
		<IntroColorBackground {innerRatio} {phaseOffsetMs} active />
	{/if}

	<div
		class="pane"
		class:dragging
		bind:this={trackEl}
		role="region"
		aria-label="Swipe horizontally"
		onscroll={onScroll}
		onscrollend={onScrollEnd}
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={endDrag}
		onpointercancel={endDrag}
	>
		{#if entries.length === 0}
			<div class="slide">
				<AddContactCard ghost onAdd={onAddStart} />
			</div>
			<div class="slide">
				<AddContactCard ghost onAdd={onAddEnd} />
			</div>
		{:else}
			<div class="slide">
				<AddContactCard onAdd={onAddStart} />
			</div>
			{#each entries as entry (entry.phone + entry.color)}
				{@const key = columnEntryKey(entry)}
				<div class="slide">
					<ColorContactCard
						color={entry.color}
						displayName={entry.name}
						entryKey={key}
						showName={visibleNameKeys[key] === true}
						{innerRatio}
					/>
				</div>
			{/each}
			<div class="slide">
				<AddContactCard onAdd={onAddEnd} />
			</div>
		{/if}
	</div>
</div>

<style>
	.shell {
		position: relative;
		height: 100%;
		width: 100%;
		min-height: 0;
	}

	.pane {
		position: relative;
		z-index: 1;
		height: 100%;
		width: 100%;
		display: flex;
		overflow-x: auto;
		overflow-y: hidden;
		overflow-anchor: none;
		scroll-snap-type: x proximity;
		scroll-behavior: auto;
		touch-action: pan-x;
		overscroll-behavior-x: contain;
		-webkit-overflow-scrolling: touch;
		cursor: grab;
		user-select: none;
	}

	.pane.dragging {
		cursor: grabbing;
		scroll-snap-type: none;
	}

	.pane::-webkit-scrollbar {
		display: none;
	}

	.slide {
		flex: 0 0 100%;
		width: 100%;
		height: 100%;
		scroll-snap-align: center;
	}

	.slide {
		pointer-events: none;
	}

	.slide :global(*) {
		pointer-events: auto;
	}

	.slide :global(.add-card) {
		pointer-events: none;
	}

	.slide :global(.add-card .plus-btn) {
		pointer-events: auto;
		cursor: pointer;
		user-select: none;
	}
</style>