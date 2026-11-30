import { innerColorValue, toCssColor } from '#lib/color/phoneColor';

/** Random 6-digit hex using decimal digits only (000000–999999). */
export function randomIntroOuterValue(): number {
	let hex = '';
	for (let i = 0; i < 6; i++) hex += Math.floor(Math.random() * 10).toString();
	return Number.parseInt(hex, 16) & 0xffffff;
}

export function introColorPair(outerValue: number): { outerCss: string; innerCss: string } {
	const outer = outerValue & 0xffffff;
	const inner = innerColorValue(outer);
	return { outerCss: toCssColor(outer), innerCss: toCssColor(inner) };
}