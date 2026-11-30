<script lang="ts">
	import { profileFromPhone } from '#lib/color/phoneColor';

	type AutoFill = 'tel' | 'tel-national' | 'tel-local' | 'off';

	interface Props {
		value?: string;
		placeholder?: string;
		innerRatio?: number;
		id?: string;
		autocomplete?: AutoFill;
	}

	let {
		value = $bindable(''),
		placeholder = '',
		innerRatio = 0.2,
		id,
		autocomplete = 'tel' as AutoFill
	}: Props = $props();

	const profile = $derived(profileFromPhone(value));
	const outerPct = $derived((1 - innerRatio) * 100);
</script>

<div
	class="wrap"
	class:has-color={profile != null}
	style:--outer={profile?.outerCss ?? 'transparent'}
	style:--inner={profile?.innerCss ?? 'transparent'}
	style:--outer-pct="{outerPct}%"
>
	<input
		{id}
		type="tel"
		class="field"
		{placeholder}
		{autocomplete}
		bind:value
	/>
</div>

<style>
	.wrap {
		position: relative;
		border-radius: 0.5rem;
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.18);
		background: rgba(255, 255, 255, 0.05);
	}

	.wrap.has-color {
		background: linear-gradient(
			to bottom,
			var(--outer) 0,
			var(--outer) var(--outer-pct),
			var(--inner) var(--outer-pct),
			var(--inner) 100%
		);
	}

	.field {
		position: relative;
		z-index: 1;
		width: 100%;
		box-sizing: border-box;
		padding: 0.55rem 0.65rem;
		border: none;
		background: transparent;
		color: #fff;
		font: inherit;
		text-shadow: 0 0 2px rgba(0, 0, 0, 0.85), 0 1px 3px rgba(0, 0, 0, 0.6);
	}

	.field::placeholder {
		color: rgba(255, 255, 255, 0.55);
	}

	.has-color .field {
		background: linear-gradient(
			to bottom,
			rgba(0, 0, 0, 0.12) 0,
			rgba(0, 0, 0, 0.12) var(--outer-pct),
			rgba(0, 0, 0, 0.22) var(--outer-pct),
			rgba(0, 0, 0, 0.22) 100%
		);
	}
</style>