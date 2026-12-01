/**
 * One-off: haiku reading-card SVGs for the marketing site (public/haiku/haiku-{locale}.svg).
 * Uses the same layout as src/lib/share/readingCard.ts (imported via tsx).
 */
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const NORMALIZE_PHP = join(__dirname, '../static/collection/svg_normalize.php');

/** Same pipeline as collection save.php / serve-svg.php (brand link, viewBox). */
function normalizeReadingSvg(svg) {
	const result = spawnSync(
		'php',
		[
			'-r',
			`require ${JSON.stringify(NORMALIZE_PHP)}; echo normalize_partnercheck_reading_svg(stream_get_contents(STDIN));`
		],
		{ input: svg, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
	);
	if (result.status !== 0) {
		throw new Error(result.stderr?.trim() || 'normalize_partnercheck_reading_svg failed');
	}
	return result.stdout;
}
const OUT_DIR =
	'/Users/hadar/Documents/huba/flutter/website PartnerCheck/public/haiku';

/** Matches website `lib/languages.js` and AI `OUTPUT_LANGUAGES` RTL locales. */
const RTL_LOCALES = new Set(['ar', 'he']);

/** @type {Record<string, { left: string; right: string; haiku: string }>} */
const SAMPLES = {
	en: {
		left: '+1 415 882 447',
		right: '+1 628 903 271',
		haiku: 'Patent gloss at the door,\nwet asphalt pooling inside—\none of you pays.'
	},
	cz: {
		left: '+420 602 391 884',
		right: '+420 777 120 456',
		haiku: 'Lesklý povrch u dveří,\nv nitru rezavá stopa—\núčet zůstane ležet.'
	},
	sk: {
		left: '+421 905 443 218',
		right: '+421 918 667 092',
		haiku: 'Na stole lesklý pohár,\nšpinavá farba pod ním—\nvráti sa bez slova.'
	},
	pl: {
		left: '+48 512 883 204',
		right: '+48 602 441 779',
		haiku: 'Na spotkaniu lśni garnitur,\nw środku miedź i dym—\nktoś milczy przy rachunku.'
	},
	hu: {
		left: '+36 30 882 114',
		right: '+36 70 903 558',
		haiku: 'Fényes ing az asztalnál,\nbelül korom a mandzsettán—\nők ketten néznek.'
	},
	fr: {
		left: '+33 6 12 34 56 78',
		right: '+33 6 87 65 43 21',
		haiku: 'Soie claire sous la lampe,\nen dessous, bitume tiède—\npersonne ne paie.'
	},
	it: {
		left: '+39 347 882 903',
		right: '+39 388 441 220',
		haiku: 'Smalto lucido al tavolo,\nsotto, rame brunito—\nnessuno alza il conto.'
	},
	es: {
		left: '+34 612 883 447',
		right: '+34 655 120 903',
		haiku: 'Brillo de seda en la mesa,\ndentro, cobre oxidado—\nninguno paga la cuenta.'
	},
	ja: {
		left: '+81 90 8824 471',
		right: '+81 80 9031 228',
		haiku: 'テーブルに光る袖、\n袖の下は濡れた影—\n二人して黙る。'
	},
	zh: {
		left: '+86 138 8824 4703',
		right: '+86 139 9032 7184',
		haiku: '桌面上绸缎般亮，\n袖里藏着湿柏油路—\n账单悬在中间。'
	},
	hi: {
		left: '+91 98288 24471',
		right: '+91 98765 43210',
		haiku: 'मेज़ पर चमचमाहट,\nअंदर गीली धूल—\nदोनों मौन रहते।'
	},
	nl: {
		left: '+31 6 88244712',
		right: '+31 6 90327184',
		haiku: 'Glanslak aan tafel,\ndaaronder nat asfalt—\nwie betaalt zwijgt.'
	},
	de: {
		left: '+49 170 8824471',
		right: '+49 176 9032718',
		haiku: 'Hochglanz an der Serviette,\nunten rußiger Kupfergrund—\nbeide starren still.'
	},
	pt: {
		left: '+351 912 882 447',
		right: '+351 926 903 271',
		haiku: 'Seda lisa à mesa,\npor baixo, ferrugem morna—\nninguém pede a conta.'
	},
	ru: {
		left: '+7 916 882 4471',
		right: '+7 926 903 2718',
		haiku: 'На столе лак и блеск,\nвнутри — мокрый асфальт—\nоба молчат у счёта.'
	},
	ua: {
		left: '+380 67 882 4471',
		right: '+380 50 903 2718',
		haiku: 'На столі блиск і лак,\nусередині мокрий тротуар—\nжоден не платить.'
	},
	ar: {
		left: '+966 50 882 4471',
		right: '+966 55 903 2718',
		haiku: 'لمعان الحرير على الطاولة،\nتحته قطران دافئ—\nكلاهما صامت عند الحساب.'
	},
	he: {
		left: '+972 50 882 4471',
		right: '+972 52 903 2718',
		haiku: 'ברק משי על השולחן,\nמתחתיו אספלט רטוב—\nשניהם שותקים ליד החשבון.'
	}
};

async function main() {
	const { profileFromPhone } = await import('../src/lib/color/phoneColor.ts');
	const { buildReadingCard } = await import('../src/lib/share/readingCard.ts');

	mkdirSync(OUT_DIR, { recursive: true });

	for (const [locale, sample] of Object.entries(SAMPLES)) {
		const left = profileFromPhone(sample.left);
		const right = profileFromPhone(sample.right);
		if (!left || !right) {
			throw new Error(`Invalid phones for ${locale}`);
		}
		const card = buildReadingCard({
			left,
			right,
			text: sample.haiku,
			haiku: true,
			rtl: RTL_LOCALES.has(locale)
		});
		const outPath = join(OUT_DIR, `haiku-${locale}.svg`);
		writeFileSync(outPath, normalizeReadingSvg(card.svg), 'utf8');
		console.log(`wrote ${outPath}`);
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});