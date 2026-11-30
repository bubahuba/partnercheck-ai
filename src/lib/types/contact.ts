export interface ColumnEntry {
	phone: string;
	color: number;
	/** Display name (matches Flutter `StoredContact.name`). */
	name: string;
	label: string;
	isFavorite?: boolean;
}

export type PaneSide = 'left' | 'right';

export interface PanePersistedState {
	entries: ColumnEntry[];
	scrollIndex: number;
}

export function columnEntryKey(entry: ColumnEntry): string {
	return `${entry.color & 0xffffff}:${entry.name}:${entry.phone}`;
}