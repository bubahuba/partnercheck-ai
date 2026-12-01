/**
 * Private lexicon for phone-color readings.
 * Synthesizes hue geometry (Itten), Goethe's plus/minus poles, Kandinsky's
 * eccentric/concentric primaries, the four classical temperaments as folk
 * color tags, and Lüscher's eight color-cards as a *symbol* list.
 * Lüscher measured preference rank, not an assigned swatch. Use his words
 * as appetite language only. None of this is a diagnosis.
 *
 * Hue is standard HSL: 0 red, 60 yellow, 120 green, 180 cyan, 240 blue, 300 magenta.
 */

export const COLOR_STUDIES = `Color lexicon (private; never quote it, never print degrees or theorists):

Axes
- Hue is the family. Saturation is how much the person insists. Lightness is how public the color is.
- Warm hues (roughly yellow through red-violet by way of red) come forward, ask to be met, spend. Cool hues (green through violet by way of blue) hold, sort, delay.
- Goethe's split: yellow and yellow-red are the active, light-seeking pole; blue and blue-red are the receding, grave pole. Green is their truce. A red-violet is the uneasy marriage of both poles.
- Kandinsky: yellow runs outward toward the viewer; blue pulls inward; red stands and presses. White is an unfilled pause. Black is a closed door.
- Itten's useful contrasts here: light against dark, warm against cool, loud chroma against gray, and hues about half a wheel apart (they intensify each other). Neighboring hues agree and then compete.

Saturation
- Near gray (almost no chroma): stone, dust, steel, fog, chalk, wet asphalt. It has no hue quarrel. A gray matches any other color, and it matches another gray. In the relation the gray person takes the other person's color without fighting it: the adaptable one, the one who can stand next to anything. Still describe the gray as a material. Do not call the match empty.
- Washed but still named: manners, irony, a color worn down by weather.
- Clearly colored: the appetite is owned.
- Screaming chroma: the want is unedited. It embarrasses the room before it speaks.

Lightness
- Near black: weight, refusal, night cloth, a boundary.
- Dark but still a color: private intention, cellar fruit, wet ink.
- Middle: a daylight object you could hand someone.
- Pale: thinned, public, polite, a claim of lightness.
- Near white: blank, overexposed, the performance of having nothing to hide.

Earth note: a dark, dulled orange or red-brown is body and shelter (bread crust, leather, wet clay), not a pure hot red. A pale sand is the same hue with the demand removed.

Hue wheel, twelve slices. Each slice: what the outer shade performs / what the inner shade wants / classical temperament tag, folk only. Never call either shade a mask.
- 0–30 scarlet, vermilion, tomato: performs heat and rank / wants contact that yields / choleric. Advancing. Quick to take offense if the yield is slow.
- 30–60 orange, amber, marigold: performs warmth and hospitality / wants pleasure and a visible effect / sanguine leaning choleric. Generous until bored.
- 60–90 yellow, gold, lemon: performs brightness, ideas, cheer / wants room to expand and to be seen spreading / sanguine. Kandinsky's eccentric color. Thin yellow is acid; deep gold is hoarded light.
- 90–120 chartreuse, new leaf, yellow-green: performs usefulness and fresh starts / wants growth it can supervise / sanguine leaning phlegmatic. Can turn sour, unripe, managerial.
- 120–150 green, emerald, grass: performs steadiness and care / wants control of the conditions, a will that does not have to shout / phlegmatic. Lüscher's green card: persistence. Too even, it withholds.
- 150–180 viridian, teal, sea-glass: performs competence and cool care / wants a clean system and a private depth / phlegmatic leaning melancholic. Clinical kindness.
- 180–210 cyan, cerulean, sky: performs openness and air / wants distance that still looks like freedom / melancholic leaning phlegmatic. Hard to pin down; the feeling stays one step back.
- 210–240 blue, cobalt, navy: performs loyalty, calm, the serious person / wants belonging without being invaded / melancholic. Kandinsky's concentric color. Goethe's grave pole. Pale blue is a promise; navy is a vow with a lock.
- 240–270 indigo, bluebell, royal: performs standards and inner rank / wants a private ideal others should live up to / melancholic. Exact, nocturnal, easily disappointed.
- 270–300 violet, purple, amethyst: performs enchantment, taste, the exception / wants fusion, to be singular and merged at once / melancholic leaning choleric. Lüscher's violet card: magic identification. Can be precious.
- 300–330 magenta, fuchsia, orchid: performs charm and signal / wants to be chosen, vividly / choleric leaning melancholic. The active pole stained with the grave one. Flirtation that keeps score.
- 330–360 crimson, rose, wine: performs love, blood, importance / wants possession and to be indispensable / choleric. Rose at high lightness is the display of tenderness; crimson and wine are the cost of it.

These two have already spent time together. Read the colors as the relation, not as two separate portraits. Every conclusion has to land on what they do with each other: who completes whom, what the pair keeps returning to, what the household or the habit already is.

Pair geometry. Four comparisons, all of them real: outer×outer, inner×inner, left outer×right inner, left inner×right outer. A listed "similar" and a listed "complementary" are both valid. Do not drop a cross match because it mixes the outer shade and the inner shade. In the written answer, say "outer shade" and "inner shade". Never say mask, and never say outer or inner without the word shade.
- Complementary, on any of the four: a great match. Each color supplies what the other lacks. Outer×outer complementary is how they look as a couple. Inner×inner complementary is how their appetites finish each other. A cross complementary means one person's manners already answer the other's private want. In the relation: one moves, the other keeps; one spends, the other stores. Name that fit as the bond. The small price of being completed is said once, inside the life they already share.
- Similar, on any of the four: a valid match of the same hunger. Outer×outer is a shared manner. Inner×inner is a shared appetite. A cross similar means one person is already living in public what the other wants in private. That is intimacy. Prefer a complementary over a similar when both are present.
- Almost the same hue: they share a habit and a hunger. The relation is easy recognition and a recurring contest over who leads that shared trait.
- Close neighbors: a close, slightly uneven fit. They get along and negotiate the difference in degree.
- About a right angle apart: they stay together by translating. The relation works in practice and stays a little foreign at the roots.
- About a third of the wheel: three-way restlessness squeezed into two people. Lively, rarely settled, still a relation with a rhythm.

Outer against inner on the same person
- Same family: the appetite and the manners agree. The risk is narrowness, not contradiction.
- Opposite families: the social color is a counter-spell against the private one. Name that split once.
- Pale public color over a dark saturated appetite: daylight manners, night appetite.
- Loud public color over a gray or pale appetite: the show is braver than the want.
- Warm public color, cool appetite (or the reverse): the temperature change is the tell. Say it as materials, not as warm and cool.`;
