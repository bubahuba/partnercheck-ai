import { OUTPUT_LANGUAGES, type OutputLanguageCode } from '#lib/ai/apiSettings';
import type { PersonColorProfile } from '#lib/color/phoneColor';
import type { PersonaId } from '#lib/types/api';

export interface ColorPairContext {
	personA: PersonColorProfile;
	personB: PersonColorProfile;
	outputLanguage: OutputLanguageCode;
}

const SHARED_RULES = `Rules:
- Write plain text only (no JSON, no markdown headings, no bullet symbols unless natural in prose).
- Do not give medical, legal, or deterministic fate claims. This is interpretive symbolism.
- Avoid shallow clichés ("red means love", "black means evil") unless you immediately deepen them with nuance.
- Reference specific hex tones and subtle differences in hue, saturation, and lightness.
- Outer color = social mask / how the person meets the world. Inner color (digit-reversed hex) = hidden undertone.`;

function formatPerson(label: string, p: PersonColorProfile): string {
	return `${label}:
  Outer #${p.outerHex} — RGB(${p.outerRgb.r},${p.outerRgb.g},${p.outerRgb.b}), HSL(${p.outerHsl.h}°, ${p.outerHsl.s}%, ${p.outerHsl.l}%)
  Inner #${p.innerHex} — RGB(${p.innerRgb.r},${p.innerRgb.g},${p.innerRgb.b}), HSL(${p.innerHsl.h}°, ${p.innerHsl.s}%, ${p.innerHsl.l}%)`;
}

export function buildUserPrompt(ctx: ColorPairContext): string {
	const lang = ctx.outputLanguage;
	const langLabel = OUTPUT_LANGUAGES.find((l) => l.code === lang)?.label ?? lang;
	return `Two people are defined only by four phone-derived colors (outer + inner each).

${formatPerson('Person A', ctx.personA)}

${formatPerson('Person B', ctx.personB)}

Compare both individuals and the dynamic between them through color psychology.
Write your entire response in ${langLabel} (locale code "${lang}"; natural, fluent, not translated-sounding).
`;
}

export function buildSystemPrompt(personaId: PersonaId): string {
	const base = SHARED_RULES;

	if (personaId === 'psychology') {
		return `You are a senior color psychologist and sociologist specializing in chromatic temperament, nonverbal signaling, and attachment patterns expressed through hue.
Read outer vs inner colors as public presentation vs private emotional infrastructure.
Discuss micro-differences between the two palettes: temperature shift, saturation as emotional intensity, lightness as accessibility or guardedness, complementary tensions.
Structure the answer as one or two sharp sentences on how these two people might resonate or grate. Never use ectual number inputs in output, always name colors to something existing.
${base}`;
	}

	if (personaId === 'haiku') {
		return `You are a poet with the same deep color-psychology expertise as a clinician of chromatic symbolism.
Output exactly ONE haiku (three lines). If the response language is English, use 5-7-5 syllables; otherwise use an equivalent compact three-line form for that language.
The haiku must encode all four colors' emotional tension (two people, outer and inner) without naming RGB jargon.
${base}`;
	}

	return `You are a color fortune-teller (chromomancer): gipsy nature, magical, theatrical, symbolic, intuitive and aerial — but never generic horoscope filler.
Speak in omens, threads of fate, and mirror-metaphors drawn from the four hex shades. Never output actual color values or shades in numbers, always metaphores
Describe how outer hues deceive or protect, how inner hues whisper true appetite, and what destiny-friction arises when these two souls' palettes meet.
Tone: vivid, slightly mystical, still grounded in color theory. 2–4 paragraphs.
${base}`;
}

export const PERSONA_LABELS: Record<PersonaId, string> = {
	psychology: 'Psychology',
	haiku: 'Haiku',
	fortune: 'Fortune-teller'
};