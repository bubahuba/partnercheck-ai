<script lang="ts">
	import { hasMinimumDigits, profileFromPhone } from '#lib/color/phoneColor';
	import PhoneColorInput from '#lib/components/PhoneColorInput.svelte';

	interface Props {
		open: boolean;
		onClose: () => void;
		onSubmit: (phone: string, name: string) => void;
	}

	let { open, onClose, onSubmit }: Props = $props();

	let name = $state('');
	let phone = $state('');
	let error = $state<string | null>(null);

	$effect(() => {
		if (!open) {
			name = '';
			phone = '';
			error = null;
		}
	});

	function submit() {
		error = null;
		const trimmedName = name.trim();
		if (!trimmedName) {
			error = 'Enter a name.';
			return;
		}
		if (!hasMinimumDigits(phone)) {
			error = 'Enter at least 6 digits.';
			return;
		}
		const profile = profileFromPhone(phone);
		if (!profile) {
			error = 'Could not derive a color.';
			return;
		}
		onSubmit(phone.trim(), trimmedName);
		name = '';
		phone = '';
		onClose();
	}
</script>

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
	<div class="backdrop" role="presentation" onclick={onClose}></div>
	<div class="dialog" role="dialog" aria-labelledby="add-phone-title">
		<h2 id="add-phone-title" data-translate-ui>Add contact</h2>
		<label>
			<span data-translate-ui>Name</span>
			<input type="text" class="text-field" bind:value={name} placeholder="Huba" autocomplete="name" />
		</label>
		<label>
			<span data-translate-ui>Phone</span>
			<PhoneColorInput bind:value={phone} placeholder="+1 555 123 4567" />
		</label>
		{#if error}
			<p class="error">{error}</p>
		{/if}
		<div class="actions">
			<button type="button" class="ghost" data-translate-ui onclick={onClose}>Cancel</button>
			<button type="button" class="primary" data-translate-ui onclick={submit}>Add</button>
		</div>
	</div>
{/if}

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 40;
		background: rgba(0, 0, 0, 0.55);
	}

	.dialog {
		position: fixed;
		z-index: 41;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -50%);
		width: min(20rem, calc(100% - 2rem));
		padding: 1.1rem 1.15rem 1rem;
		border-radius: 0.85rem;
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: #141414;
		color: #fff;
		box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
	}

	h2 {
		margin: 0 0 0.85rem;
		font-size: 1.1rem;
	}

	label {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		font-size: 0.85rem;
		color: rgba(255, 255, 255, 0.72);
		margin-bottom: 0.65rem;
	}

	.text-field {
		padding: 0.55rem 0.65rem;
		border-radius: 0.5rem;
		border: 1px solid rgba(255, 255, 255, 0.18);
		background: rgba(255, 255, 255, 0.05);
		color: #fff;
		font: inherit;
	}

	.error {
		margin: 0.5rem 0 0;
		color: #ffb4b4;
		font-size: 0.88rem;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
		margin-top: 1rem;
	}

	.ghost,
	.primary {
		padding: 0.45rem 0.85rem;
		border-radius: 0.45rem;
		font: inherit;
		cursor: pointer;
	}

	.ghost {
		border: 1px solid rgba(255, 255, 255, 0.2);
		background: transparent;
		color: #fff;
	}

	.primary {
		border: none;
		background: #fff;
		color: #111;
		font-weight: 600;
	}
</style>