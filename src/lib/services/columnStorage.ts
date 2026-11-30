import { parseColorsFromLocation } from '#lib/color/shareCodec';
import type { ColumnEntry, PaneSide } from '#lib/types/contact';
import {
	clearLegacyPartnercheckColumnStorage,
	contactPhoneKey,
	loadFlutterStoredContacts,
	loadPaneScrollIndex,
	saveFlutterContacts,
	savePaneScrollIndex
} from '#lib/services/flutterContactStorage';

export function entryFromColorValue(color: number, name?: string): ColumnEntry {
	const c = color & 0xffffff;
	const hex = c.toString(16).padStart(6, '0');
	const display = name?.trim() || hex.slice(-4).toUpperCase();
	return {
		phone: contactPhoneKey(display, c),
		color: c,
		name: display,
		label: display
	};
}

/** Append color if missing; return index to snap to (existing or new). */
export function mergeColorIntoColumn(
	entries: ColumnEntry[],
	color: number,
	nameHint?: string
): { entries: ColumnEntry[]; scrollIndex: number; added: boolean } {
	const c = color & 0xffffff;
	const existingIdx = entries.findIndex((e) => e.color === c);
	if (existingIdx >= 0) {
		if (nameHint?.trim()) {
			const next = [...entries];
			next[existingIdx] = {
				...next[existingIdx],
				name: nameHint.trim(),
				label: nameHint.trim()
			};
			return { entries: next, scrollIndex: existingIdx, added: false };
		}
		return { entries, scrollIndex: existingIdx, added: false };
	}
	const entry = entryFromColorValue(c, nameHint);
	const next = [...entries, entry];
	return { entries: next, scrollIndex: next.length - 1, added: true };
}

export interface BootstrappedPanes {
	leftEntries: ColumnEntry[];
	rightEntries: ColumnEntry[];
	leftScrollIndex: number;
	rightScrollIndex: number;
	leftContactIndex: number;
	rightContactIndex: number;
	initialLeftScrollTo: number | null;
	initialRightScrollTo: number | null;
	importedFromUrl: boolean;
}

function clampContactIndex(entries: ColumnEntry[], scrollIndex: number): number {
	if (entries.length === 0) return -1;
	return Math.max(0, Math.min(scrollIndex, entries.length - 1));
}

/** Load `flutter.stored_contacts` + scroll keys; optional `?colors=` (client-only). */
export function bootstrapPanesFromStorageAndUrl(): BootstrappedPanes {
	let entries = loadFlutterStoredContacts();

	if (typeof window !== 'undefined') {
		clearLegacyPartnercheckColumnStorage();
	}

	let leftScrollIndex = loadPaneScrollIndex('left', entries.length);
	let rightScrollIndex = loadPaneScrollIndex('right', entries.length);

	let leftContactIndex = clampContactIndex(entries, leftScrollIndex);
	let rightContactIndex = clampContactIndex(entries, rightScrollIndex);
	let initialLeftScrollTo: number | null =
		leftContactIndex >= 0 ? leftContactIndex : null;
	let initialRightScrollTo: number | null =
		rightContactIndex >= 0 ? rightContactIndex : null;
	let importedFromUrl = false;

	if (typeof window !== 'undefined') {
		const decoded = parseColorsFromLocation(window.location);
		if (decoded) {
			const [c1, c2] = decoded;
			const leftMerge = mergeColorIntoColumn(entries, c1);
			entries = leftMerge.entries;
			const rightMerge = mergeColorIntoColumn(entries, c2);
			entries = rightMerge.entries;
			leftScrollIndex = leftMerge.scrollIndex;
			rightScrollIndex = rightMerge.scrollIndex;
			leftContactIndex = leftMerge.scrollIndex;
			rightContactIndex = rightMerge.scrollIndex;
			initialLeftScrollTo = leftMerge.scrollIndex;
			initialRightScrollTo = rightMerge.scrollIndex;
			importedFromUrl = true;
			saveFlutterContacts(entries);
			savePaneScrollIndex('left', leftScrollIndex);
			savePaneScrollIndex('right', rightScrollIndex);
		}
	}

	const shared = [...entries];

	return {
		leftEntries: shared,
		rightEntries: shared,
		leftScrollIndex,
		rightScrollIndex,
		leftContactIndex,
		rightContactIndex,
		initialLeftScrollTo,
		initialRightScrollTo,
		importedFromUrl
	};
}

export function persistSharedState(
	entries: ColumnEntry[],
	leftScrollIndex: number,
	rightScrollIndex: number
): void {
	saveFlutterContacts(entries);
	savePaneScrollIndex('left', leftScrollIndex);
	savePaneScrollIndex('right', rightScrollIndex);
}