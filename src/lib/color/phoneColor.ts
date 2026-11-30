export const MIN_PHONE_DIGITS = 6;

export function sanitizePhone(phone: string): string {
	return phone.replace(/\D/g, '');
}

export function hasMinimumDigits(phone: string): boolean {
	return sanitizePhone(phone).length >= MIN_PHONE_DIGITS;
}

/** Last 6 digits as 24-bit color value (matches Flutter PhoneUtils). */
export function colorValueFromPhone(phone: string): number | null {
	const digits = sanitizePhone(phone);
	if (digits.length < MIN_PHONE_DIGITS) return null;

	const hexDigits =
		digits.length >= 6 ? digits.slice(-6) : digits.padStart(6, '0');

	const value = Number.parseInt(hexDigits, 16);
	if (!Number.isFinite(value)) return null;
	return value & 0xffffff;
}

export function colorValueToHex6(value: number): string {
	return (value & 0xffffff).toString(16).padStart(6, '0').toUpperCase();
}

/** Inner color: reverse hex digit characters (matches Flutter ColorUtils). */
export function innerColorValue(outerValue: number): number {
	const hex = colorValueToHex6(outerValue);
	const reversed = hex.split('').reverse().join('');
	return Number.parseInt(reversed, 16) & 0xffffff;
}

export function toCssColor(value: number): string {
	return `#${colorValueToHex6(value)}`;
}

export interface Rgb {
	r: number;
	g: number;
	b: number;
}

export interface Hsl {
	h: number;
	s: number;
	l: number;
}

export function valueToRgb(value: number): Rgb {
	const v = value & 0xffffff;
	return {
		r: (v >> 16) & 0xff,
		g: (v >> 8) & 0xff,
		b: v & 0xff
	};
}

export function rgbToHsl(r: number, g: number, b: number): Hsl {
	r /= 255;
	g /= 255;
	b /= 255;
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const d = max - min;
	let h = 0;
	const l = (max + min) / 2;
	const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

	if (d !== 0) {
		switch (max) {
			case r:
				h = ((g - b) / d) % 6;
				break;
			case g:
				h = (b - r) / d + 2;
				break;
			default:
				h = (r - g) / d + 4;
		}
		h *= 60;
		if (h < 0) h += 360;
	}

	return { h: Math.round(h * 10) / 10, s: Math.round(s * 1000) / 10, l: Math.round(l * 1000) / 10 };
}

export interface PersonColorProfile {
	outerValue: number;
	innerValue: number;
	outerHex: string;
	innerHex: string;
	outerCss: string;
	innerCss: string;
	outerRgb: Rgb;
	innerRgb: Rgb;
	outerHsl: Hsl;
	innerHsl: Hsl;
}

export function profileFromColorValue(outerValue: number): PersonColorProfile {
	const innerValue = innerColorValue(outerValue);
	const outerRgb = valueToRgb(outerValue);
	const innerRgb = valueToRgb(innerValue);
	return {
		outerValue: outerValue & 0xffffff,
		innerValue,
		outerHex: colorValueToHex6(outerValue),
		innerHex: colorValueToHex6(innerValue),
		outerCss: toCssColor(outerValue),
		innerCss: toCssColor(innerValue),
		outerRgb,
		innerRgb,
		outerHsl: rgbToHsl(outerRgb.r, outerRgb.g, outerRgb.b),
		innerHsl: rgbToHsl(innerRgb.r, innerRgb.g, innerRgb.b)
	};
}

export function profileFromPhone(phone: string): PersonColorProfile | null {
	const value = colorValueFromPhone(phone);
	if (value === null) return null;
	return profileFromColorValue(value);
}