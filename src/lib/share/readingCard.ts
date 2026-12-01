import type { PersonColorProfile } from '#lib/color/phoneColor';

/** Center composition (always kept in frame via viewBox + meet). */
const VIEWPORT = 1080;
/** Extra color-pane bleed on each side of the viewport (panes fill the full artboard). */
const BLEED = VIEWPORT;
const ART = VIEWPORT + BLEED * 2;
const FONT =
	'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const INNER_RATIO = 0.2;
const MARGIN_X = 84;
const PANEL_PAD_X = 54;
const PANEL_PAD_TOP = 44;
const PANEL_PAD_BOTTOM = 52;
const PANEL_EDGE_MARGIN = 120;

export interface ReadingCard {
	svg: string;
	width: number;
	height: number;
	/** Base64 of the UTF-8 SVG, without a data-URL prefix. */
	svgBase64: string;
}

export interface ReadingCardInput {
	left: PersonColorProfile;
	right: PersonColorProfile;
	text: string;
	haiku: boolean;
}

function xmlEscape(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

function charWidth(ch: string, fontSize: number): number {
	const code = ch.codePointAt(0) ?? 0;
	if (ch === ' ') return fontSize * 0.33;
	if (
		(code >= 0x1100 && code <= 0x11ff) ||
		(code >= 0x2e80 && code <= 0x9fff) ||
		(code >= 0xac00 && code <= 0xd7af) ||
		(code >= 0xf900 && code <= 0xfaff) ||
		(code >= 0xff00 && code <= 0xffef)
	) {
		return fontSize * 0.98;
	}
	if (code > 0xffff) return fontSize;
	return fontSize * 0.54;
}

function widthOf(value: string, fontSize: number): number {
	let width = 0;
	for (const ch of value) width += charWidth(ch, fontSize);
	return width;
}

function breakToken(token: string, maxWidth: number, fontSize: number): string[] {
	const parts: string[] = [];
	let current = '';
	let width = 0;
	for (const ch of token) {
		const chWidth = charWidth(ch, fontSize);
		if (current && width + chWidth > maxWidth) {
			parts.push(current);
			current = ch;
			width = chWidth;
		} else {
			current += ch;
			width += chWidth;
		}
	}
	if (current) parts.push(current);
	return parts;
}

function wrapParagraph(para: string, maxWidth: number, fontSize: number): string[] {
	const hasSpace = /\s/.test(para);
	const tokens = hasSpace ? para.split(/\s+/).filter(Boolean) : [...para];
	const lines: string[] = [];
	let line = '';
	let lineWidth = 0;
	const spaceWidth = charWidth(' ', fontSize);

	for (const token of tokens) {
		const pieces =
			widthOf(token, fontSize) > maxWidth ? breakToken(token, maxWidth, fontSize) : [token];
		for (const piece of pieces) {
			const pieceWidth = widthOf(piece, fontSize);
			const gap = hasSpace && line ? spaceWidth : 0;
			if (line && lineWidth + gap + pieceWidth > maxWidth) {
				lines.push(line);
				line = piece;
				lineWidth = pieceWidth;
			} else {
				line = line ? (hasSpace ? `${line} ${piece}` : `${line}${piece}`) : piece;
				lineWidth += gap + pieceWidth;
			}
		}
	}
	if (line) lines.push(line);
	return lines.length ? lines : [''];
}

function wrapText(text: string, maxWidth: number, fontSize: number, haiku: boolean): string[] {
	const normalized = text.replace(/\r\n/g, '\n').trim();
	if (!normalized) return [''];
	const lines: string[] = [];
	for (const para of normalized.split('\n')) {
		if (!para.trim()) {
			if (lines.length && lines[lines.length - 1] !== '') lines.push('');
			continue;
		}
		const trimmed = para.trim();
		if (haiku && widthOf(trimmed, fontSize) <= maxWidth) {
			lines.push(trimmed);
			continue;
		}
		lines.push(...wrapParagraph(trimmed, maxWidth, fontSize));
	}
	return lines.length ? lines : [''];
}

interface CompositionLayout {
	origin: number;
	viewport: number;
	panelWidth: number;
	panelHeight: number;
	panelY: number;
	textX: number;
	textStart: number;
	anchor: 'middle' | 'start';
	bodySize: number;
	lineHeight: number;
	haiku: boolean;
}

function layoutComposition(viewport: number, text: string, haiku: boolean): CompositionLayout {
	const bodySize = haiku ? 52 : 34;
	const lineHeight = Math.round(bodySize * (haiku ? 1.45 : 1.65));
	const panelWidth = viewport - MARGIN_X * 2;
	const textWidth = panelWidth - PANEL_PAD_X * 2;
	const lines = wrapText(text, textWidth, bodySize, haiku);
	const textBlockHeight = Math.max(lineHeight, lines.length * lineHeight);
	const naturalPanelHeight = Math.ceil(PANEL_PAD_TOP + textBlockHeight + PANEL_PAD_BOTTOM);
	const maxPanelHeight = viewport - PANEL_EDGE_MARGIN * 2;
	const panelHeight = Math.min(naturalPanelHeight, maxPanelHeight);
	const panelY = Math.round((viewport - panelHeight) / 2);
	const textX = haiku ? viewport / 2 : MARGIN_X + PANEL_PAD_X;
	const anchor = haiku ? 'middle' : 'start';
	const textStart = panelY + PANEL_PAD_TOP + bodySize;
	return {
		origin: BLEED,
		viewport,
		panelWidth,
		panelHeight,
		panelY,
		textX,
		textStart,
		anchor,
		bodySize,
		lineHeight,
		haiku
	};
}

function colorPaneBleedMarkup(
	left: PersonColorProfile,
	right: PersonColorProfile,
	art: number,
	origin: number,
	viewport: number
): string {
	const midX = art / 2;
	const splitY = origin + Math.round(viewport * (1 - INNER_RATIO));
	const bottomH = art - splitY;
	return `<rect x="0" y="0" width="${midX}" height="${splitY}" fill="${left.outerCss}"/>
  <rect x="0" y="${splitY}" width="${midX}" height="${bottomH}" fill="${left.innerCss}"/>
  <rect x="${midX}" y="0" width="${midX}" height="${splitY}" fill="${right.outerCss}"/>
  <rect x="${midX}" y="${splitY}" width="${midX}" height="${bottomH}" fill="${right.innerCss}"/>
  <rect x="${midX - 1}" y="0" width="2" height="${art}" fill="rgba(255,255,255,0.08)"/>`;
}

function compositionTspans(
	text: string,
	layout: CompositionLayout
): string {
	const panelWidth = layout.panelWidth;
	const textWidth = panelWidth - PANEL_PAD_X * 2;
	const lines = wrapText(text, textWidth, layout.bodySize, layout.haiku);
	const ox = layout.origin;
	const textX = ox + layout.textX;
	const textStart = layout.origin + layout.textStart;
	return lines
		.map((line, index) => {
			const dy = index === 0 ? 0 : layout.lineHeight;
			const content = line ? xmlEscape(line) : ' ';
			return `<tspan x="${textX}" dy="${dy}">${content}</tspan>`;
		})
		.join('');
}

export function svgToBase64(svg: string): string {
	const bytes = new TextEncoder().encode(svg);
	let binary = '';
	const chunk = 0x8000;
	for (let i = 0; i < bytes.length; i += chunk) {
		binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
	}
	return btoa(binary);
}

export function buildReadingCard(input: ReadingCardInput): ReadingCard {
	const art = ART;
	const layout = layoutComposition(VIEWPORT, input.text, input.haiku);
	const ox = layout.origin;
	const pane = colorPaneBleedMarkup(input.left, input.right, art, ox, layout.viewport);
	const panelX = ox + MARGIN_X;
	const panelY = ox + layout.panelY;
	const tspans = compositionTspans(input.text, layout);

	const vx = BLEED;
	const vy = BLEED;
	const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${VIEWPORT} ${VIEWPORT}" width="${VIEWPORT}" height="${VIEWPORT}" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;display:block">
  <defs>
    <clipPath id="pc-reading-panel">
      <rect x="${panelX}" y="${panelY}" width="${layout.panelWidth}" height="${layout.panelHeight}" rx="28"/>
    </clipPath>
  </defs>
  ${pane}
  <rect x="${ox}" y="${ox}" width="${layout.viewport}" height="${layout.viewport}" fill="rgba(0,0,0,0.42)"/>
  <text x="${ox + 48}" y="${ox + 72}" fill="#ffffff" font-family="${xmlEscape(FONT)}" font-size="32" font-weight="600">PartnerCheck</text>
  <g clip-path="url(#pc-reading-panel)">
    <rect x="${panelX}" y="${panelY}" width="${layout.panelWidth}" height="${layout.panelHeight}" rx="28" fill="rgba(18,18,22,0.88)" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>
    <text x="${ox + layout.textX}" y="${ox + layout.textStart}" text-anchor="${layout.anchor}" fill="#f2f2f5" font-family="${xmlEscape(FONT)}" font-size="${layout.bodySize}" font-weight="${layout.haiku ? 500 : 400}">${tspans}</text>
  </g>
</svg>`;

	return {
		svg,
		width: VIEWPORT,
		height: VIEWPORT,
		svgBase64: svgToBase64(svg)
	};
}

/** Object URL for responsive preview in `<img src="…">` (revoke when done). */
export function readingCardPreviewObjectUrl(card: ReadingCard): string {
	return URL.createObjectURL(new Blob([card.svg], { type: 'image/svg+xml;charset=utf-8' }));
}

export async function readingCardPngDataUrl(card: ReadingCard): Promise<string> {
	const blob = new Blob([card.svg], { type: 'image/svg+xml;charset=utf-8' });
	const url = URL.createObjectURL(blob);
	try {
		const image = new Image();
		image.decoding = 'sync';
		await new Promise<void>((resolve, reject) => {
			image.onload = () => resolve();
			image.onerror = () => reject(new Error('Could not draw the reading image.'));
			image.src = url;
		});
		const canvas = document.createElement('canvas');
		canvas.width = card.width;
		canvas.height = card.height;
		const context = canvas.getContext('2d');
		if (!context) throw new Error('Could not draw the reading image.');
		context.drawImage(image, 0, 0, card.width, card.height);
		return canvas.toDataURL('image/png');
	} finally {
		URL.revokeObjectURL(url);
	}
}
