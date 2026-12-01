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
const HAIKU_PANEL_PAD_Y = 36;

export interface ReadingCard {
	svg: string;
	/** Same art as `svg` but uses native `<text>` (no `foreignObject`) so canvas export is allowed. */
	svgRaster: string;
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
	/** When true, reading text uses CSS `direction: rtl` (Arabic, Hebrew). */
	rtl?: boolean;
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
	const maxPanelHeight = viewport - PANEL_EDGE_MARGIN * 2;
	const naturalPanelHeight = haiku
		? Math.ceil(HAIKU_PANEL_PAD_Y * 2 + textBlockHeight)
		: Math.ceil(PANEL_PAD_TOP + textBlockHeight + PANEL_PAD_BOTTOM);
	const panelHeight = haiku
		? Math.min(naturalPanelHeight, maxPanelHeight)
		: maxPanelHeight;
	const panelY = Math.round((viewport - panelHeight) / 2);
	return {
		origin: BLEED,
		viewport,
		panelWidth,
		panelHeight,
		panelY,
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

function readingTextDirectionCss(rtl: boolean, haiku: boolean): string {
	if (!rtl) {
		return haiku ? 'text-align:center;' : 'text-align:left;';
	}
	const dir = 'direction:rtl;unicode-bidi:plaintext;';
	return haiku ? `${dir}text-align:center;` : `${dir}text-align:right;`;
}

function haikuReadingBody(text: string, layout: CompositionLayout, rtl: boolean): string {
	const normalized = text.replace(/\r\n/g, '\n').trim();
	const body = normalized ? xmlEscape(normalized) : ' ';
	const fontFamily = FONT.replace(/"/g, `'`);
	const w = layout.panelWidth;
	const h = layout.panelHeight;
	const padX = PANEL_PAD_X;
	const textDir = readingTextDirectionCss(rtl, true);
	return `<div xmlns="http://www.w3.org/1999/xhtml" style="box-sizing:border-box;width:${w}px;height:${h}px;margin:0;padding:${HAIKU_PANEL_PAD_Y}px ${padX}px;display:flex;align-items:center;justify-content:center;overflow:visible;font-family:${fontFamily};font-size:${layout.bodySize}px;line-height:1.45;font-weight:500;${textDir}color:#f2f2f5;white-space:pre-wrap;overflow-wrap:break-word">${body}</div>`;
}

function scrollableReadingBody(text: string, layout: CompositionLayout, rtl: boolean): string {
	const normalized = text.replace(/\r\n/g, '\n').trim();
	const body = normalized ? xmlEscape(normalized) : ' ';
	const fontFamily = FONT.replace(/"/g, `'`);
	const w = layout.panelWidth;
	const h = layout.panelHeight;
	const pad = `${PANEL_PAD_TOP}px ${PANEL_PAD_X}px ${PANEL_PAD_BOTTOM}px`;
	const textDir = readingTextDirectionCss(rtl, false);
	return `<div xmlns="http://www.w3.org/1999/xhtml" style="box-sizing:border-box;width:${w}px;height:${h}px;margin:0;padding:${pad};overflow:scroll;font-family:${fontFamily};font-size:${layout.bodySize}px;line-height:1.65;font-weight:400;${textDir}color:#f2f2f5;white-space:pre-wrap;overflow-wrap:break-word">${body}</div>`;
}

function readingBodyHtml(text: string, layout: CompositionLayout, rtl: boolean): string {
	return layout.haiku
		? haikuReadingBody(text, layout, rtl)
		: scrollableReadingBody(text, layout, rtl);
}

/** Half-leading above the first glyph so native `<text>` aligns with the foreignObject body. */
function firstLineY(panelTop: number, lineHeight: number, bodySize: number): number {
	return panelTop + (lineHeight - bodySize) / 2;
}

function readingBodySvg(
	text: string,
	layout: CompositionLayout,
	panelX: number,
	panelY: number,
	rtl: boolean
): string {
	const textWidth = layout.panelWidth - PANEL_PAD_X * 2;
	const lines = wrapText(text, textWidth, layout.bodySize, layout.haiku);
	const fontFamily = xmlEscape(FONT);
	const { lineHeight, bodySize, panelWidth, panelHeight, haiku } = layout;

	if (haiku) {
		const innerH = panelHeight - HAIKU_PANEL_PAD_Y * 2;
		const blockHeight = lines.length * lineHeight;
		const blockTop = panelY + HAIKU_PANEL_PAD_Y + (innerH - blockHeight) / 2;
		const cx = panelX + panelWidth / 2;
		const dirAttr = rtl ? ' direction="rtl" unicode-bidi="plaintext"' : '';
		return lines
			.map((line, i) => {
				const cy = blockTop + i * lineHeight + lineHeight / 2;
				return `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-family="${fontFamily}" font-size="${bodySize}" font-weight="500" fill="#f2f2f5"${dirAttr}>${xmlEscape(line) || ' '}</text>`;
			})
			.join('\n  ');
	}

	const innerHeight = panelHeight - PANEL_PAD_TOP - PANEL_PAD_BOTTOM;
	const maxLines = Math.max(1, Math.floor(innerHeight / lineHeight));
	const visibleLines = lines.slice(0, maxLines);
	const textX = rtl ? panelX + panelWidth - PANEL_PAD_X : panelX + PANEL_PAD_X;
	const anchor = rtl ? 'end' : 'start';
	const startY = firstLineY(panelY + PANEL_PAD_TOP, lineHeight, bodySize);
	const dirAttr = rtl ? ' direction="rtl" unicode-bidi="plaintext"' : '';
	const tspans = visibleLines
		.map(
			(line, i) =>
				`<tspan x="${textX}" dy="${i === 0 ? 0 : lineHeight}">${xmlEscape(line) || ' '}</tspan>`
		)
		.join('');
	return `<text x="${textX}" y="${startY}" text-anchor="${anchor}" dominant-baseline="hanging" font-family="${fontFamily}" font-size="${bodySize}" font-weight="400" fill="#f2f2f5"${dirAttr}>${tspans}</text>`;
}

function composeReadingCardSvg(
	pane: string,
	ox: number,
	panelX: number,
	panelY: number,
	layout: CompositionLayout,
	bodyMarkup: string
): string {
	const vx = BLEED;
	const vy = BLEED;
	return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${VIEWPORT} ${VIEWPORT}" width="${VIEWPORT}" height="${VIEWPORT}" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;display:block">
  ${pane}
  <text x="${ox + 48}" y="${ox + 72}" fill="#ffffff" font-family="${xmlEscape(FONT)}" font-size="32" font-weight="600">PartnerCheck</text>
  <rect x="${panelX}" y="${panelY}" width="${layout.panelWidth}" height="${layout.panelHeight}" rx="28" fill="rgba(18,18,22,0.88)" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>
  ${bodyMarkup}
</svg>`;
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
	const rtl = input.rtl === true;
	const scrollBody = readingBodyHtml(input.text, layout, rtl);
	const bodyPreview = `<foreignObject x="${panelX}" y="${panelY}" width="${layout.panelWidth}" height="${layout.panelHeight}">
    ${scrollBody}
  </foreignObject>`;
	const bodyRaster = readingBodySvg(input.text, layout, panelX, panelY, rtl);

	const svg = composeReadingCardSvg(pane, ox, panelX, panelY, layout, bodyPreview);
	const svgRaster = composeReadingCardSvg(pane, ox, panelX, panelY, layout, bodyRaster);

	return {
		svg,
		svgRaster,
		width: VIEWPORT,
		height: VIEWPORT,
		svgBase64: svgToBase64(svg)
	};
}

/** Object URL for responsive share preview (revoke when done). */
export function readingCardPreviewObjectUrl(card: ReadingCard): string {
	return URL.createObjectURL(new Blob([card.svg], { type: 'image/svg+xml;charset=utf-8' }));
}

/** Light reading text (#f2f2f5) in the panel band — detects failed foreignObject rasterization. */
function canvasPanelShowsReadingText(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
	const x0 = Math.round(width * 0.32);
	const y0 = Math.round(height * 0.36);
	const w = Math.round(width * 0.36);
	const h = Math.round(height * 0.28);
	const { data } = ctx.getImageData(x0, y0, w, h);
	for (let i = 0; i < data.length; i += 4) {
		const r = data[i]!;
		const g = data[i + 1]!;
		const b = data[i + 2]!;
		if (r > 200 && g > 200 && b > 200) return true;
	}
	return false;
}

async function waitForSvgPaint(): Promise<void> {
	if (document.fonts?.ready) await document.fonts.ready;
	await new Promise<void>((resolve) => {
		requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
	});
}

async function drawSvgStringToCanvas(
	svgMarkup: string,
	width: number,
	height: number,
	context: CanvasRenderingContext2D
): Promise<void> {
	const image = new Image();
	image.decoding = 'sync';
	const dataUrl = `data:image/svg+xml;base64,${svgToBase64(svgMarkup)}`;
	await new Promise<void>((resolve, reject) => {
		image.onload = () => resolve();
		image.onerror = () => reject(new Error('Could not draw the reading image.'));
		image.src = dataUrl;
	});
	context.drawImage(image, 0, 0, width, height);
}

/**
 * Rasterize the card: mounted SVG + `drawImage(svgElement)` keeps `foreignObject` layout;
 * fall back to the native-text SVG when the browser only paints via an `<img>` data URL.
 */
async function readingCardToCanvas(card: ReadingCard): Promise<HTMLCanvasElement> {
	const canvas = document.createElement('canvas');
	canvas.width = card.width;
	canvas.height = card.height;
	const context = canvas.getContext('2d');
	if (!context) throw new Error('Could not draw the reading image.');

	const host = document.createElement('div');
	host.setAttribute('aria-hidden', 'true');
	host.style.cssText =
		'position:fixed;left:-99999px;top:0;width:0;height:0;overflow:hidden;visibility:hidden';
	const parsed = new DOMParser().parseFromString(card.svg, 'image/svg+xml');
	if (parsed.querySelector('parsererror')) {
		throw new Error('Invalid reading SVG.');
	}
	const root = parsed.documentElement;
	root.setAttribute('width', String(card.width));
	root.setAttribute('height', String(card.height));
	host.appendChild(root);
	document.body.appendChild(host);

	try {
		await waitForSvgPaint();
		const svgNode = host.querySelector('svg');
		let painted = false;
		if (svgNode) {
			try {
				context.drawImage(svgNode as unknown as CanvasImageSource, 0, 0, card.width, card.height);
				painted = canvasPanelShowsReadingText(context, card.width, card.height);
			} catch {
				painted = false;
			}
		}
		if (!painted) {
			context.clearRect(0, 0, card.width, card.height);
			await drawSvgStringToCanvas(card.svg, card.width, card.height, context);
			painted = canvasPanelShowsReadingText(context, card.width, card.height);
		}
		if (!painted) {
			context.clearRect(0, 0, card.width, card.height);
			await drawSvgStringToCanvas(card.svgRaster, card.width, card.height, context);
		}
	} finally {
		host.remove();
	}

	return canvas;
}

export async function readingCardPngBlob(card: ReadingCard): Promise<Blob> {
	const canvas = await readingCardToCanvas(card);
	return new Promise((resolve, reject) => {
		canvas.toBlob((blob) => {
			if (blob) resolve(blob);
			else reject(new Error('Could not encode the reading image.'));
		}, 'image/png');
	});
}

export async function readingCardPngDataUrl(card: ReadingCard): Promise<string> {
	const canvas = await readingCardToCanvas(card);
	return canvas.toDataURL('image/png');
}
