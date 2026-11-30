import type { ColumnEntry, PaneSide } from '#lib/types/contact';

/** Same keys as Flutter `ContactStorageService` (SharedPreferences web → `flutter.*`). */
export const FLUTTER_STORED_CONTACTS_KEY = 'flutter.stored_contacts';

const FLUTTER_SCROLL_KEY: Record<PaneSide, string> = {
	left: 'flutter.scroll_pos_1_all',
	right: 'flutter.scroll_pos_2_all'
};

const LEGACY_COLUMN_KEYS = ['partnercheck_column_left_v1', 'partnercheck_column_right_v1'] as const;

interface FlutterStoredContact {
	name: string;
	color: number;
	isFavorite?: boolean;
}

export function contactPhoneKey(name: string, color: number): string {
	const c = color & 0xffffff;
	const safe = encodeURIComponent(name.trim() || 'contact');
	return `flutter:${safe}:${c.toString(16).padStart(6, '0')}`;
}

export function columnEntryFromFlutter(contact: FlutterStoredContact): ColumnEntry {
	const color = contact.color & 0xffffff;
	const name = contact.name.trim() || 'Contact';
	return {
		phone: contactPhoneKey(name, color),
		color,
		name,
		label: name,
		isFavorite: contact.isFavorite === true
	};
}

/**
 * Flutter `shared_preferences_web` stores every value as `json.encode(value)`.
 * Contacts use `setString` with `json.encode(contactList)` — so localStorage holds a
 * JSON *string* (double-encoded), not a raw array.
 */
function parseStoredContactsPayload(raw: string): unknown[] | null {
	const decoded: unknown = JSON.parse(raw);
	if (typeof decoded === 'string') {
		const inner: unknown = JSON.parse(decoded);
		return Array.isArray(inner) ? inner : null;
	}
	// Single-encoded array (older /ai writes) — still readable; next save fixes format.
	if (Array.isArray(decoded)) return decoded;
	return null;
}

function flutterWebPrefEncode(value: string | number | boolean): string {
	return JSON.stringify(value);
}

export function loadFlutterStoredContacts(): ColumnEntry[] {
	if (typeof localStorage === 'undefined') return [];
	try {
		const raw = localStorage.getItem(FLUTTER_STORED_CONTACTS_KEY);
		if (!raw) return [];
		const parsed = parseStoredContactsPayload(raw);
		if (!parsed) return [];
		const out: ColumnEntry[] = [];
		for (const item of parsed) {
			if (!item || typeof item !== 'object') continue;
			const rec = item as Record<string, unknown>;
			if (typeof rec.name !== 'string' || typeof rec.color !== 'number') continue;
			out.push(
				columnEntryFromFlutter({
					name: rec.name,
					color: rec.color,
					isFavorite: rec.isFavorite === true
				})
			);
		}
		return out;
	} catch {
		return [];
	}
}

function entryToFlutter(entry: ColumnEntry): FlutterStoredContact {
	return {
		name: entry.name.trim() || entry.label,
		color: entry.color & 0xffffff,
		isFavorite: entry.isFavorite === true
	};
}

function sameContact(a: ColumnEntry, b: ColumnEntry): boolean {
	return (a.color & 0xffffff) === (b.color & 0xffffff) && a.name === b.name;
}

export function loadPaneScrollIndex(side: PaneSide, entryCount: number): number {
	if (typeof localStorage === 'undefined' || entryCount === 0) return 0;
	try {
		const raw = localStorage.getItem(FLUTTER_SCROLL_KEY[side]);
		if (!raw) return 0;
		const decoded: unknown = JSON.parse(raw);
		const n =
			typeof decoded === 'number'
				? decoded
				: Number.parseInt(typeof decoded === 'string' ? decoded : raw, 10);
		if (!Number.isFinite(n)) return 0;
		return Math.max(0, Math.min(n, entryCount - 1));
	} catch {
		return 0;
	}
}

export function savePaneScrollIndex(side: PaneSide, scrollIndex: number): void {
	if (typeof localStorage === 'undefined') return;
	const index = Math.max(0, scrollIndex);
	localStorage.setItem(FLUTTER_SCROLL_KEY[side], flutterWebPrefEncode(index));
}

export function clearLegacyPartnercheckColumnStorage(): void {
	if (typeof localStorage === 'undefined') return;
	for (const key of LEGACY_COLUMN_KEYS) localStorage.removeItem(key);
}

/** Single shared contact list → both panes (Flutter model). */
export function saveFlutterContacts(entries: ColumnEntry[]): void {
	if (typeof localStorage === 'undefined') return;
	const payload = entries.map(entryToFlutter);
	const contactsJson = JSON.stringify(payload);
	localStorage.setItem(
		FLUTTER_STORED_CONTACTS_KEY,
		flutterWebPrefEncode(contactsJson)
	);
}

/** Union of both panes, deduped; written back for Flutter `/app` and mobile. */
export function saveFlutterStoredContacts(left: ColumnEntry[], right: ColumnEntry[]): void {
	const merged: ColumnEntry[] = [];
	for (const e of [...left, ...right]) {
		if (!merged.some((m) => sameContact(m, e))) merged.push(e);
	}
	saveFlutterContacts(merged);
}