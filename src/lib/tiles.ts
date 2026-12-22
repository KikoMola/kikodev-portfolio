/**
 * El mocadoret: un azulejo cuadrado partido en diagonal en dos colores.
 *
 * Todo el sitio se dibuja con esta pieza, descrita con un carácter por azulejo:
 *   .  vacío          #  lleno
 *   a  mitad superior izquierda     b  mitad superior derecha
 *   d  mitad inferior izquierda     c  mitad inferior derecha
 * En los pictogramas, `*` es un azulejo lleno del color de acento.
 */

/** Esquina desde la que se llena la pieza: 0 = sup. izq., 1 = sup. der., 2 = inf. der., 3 = inf. izq. */
export type Corner = 0 | 1 | 2 | 3;

export interface Cell {
	/** Parte de la pieza cubierta: 0 vacía, 0.5 media diagonal, 1 llena. */
	fill: number;
	corner: Corner;
}

const CORNERS: Record<string, Corner> = { a: 0, b: 1, c: 2, d: 3 };

const GLYPHS: Record<string, string[]> = {
	K: ['##..c#a', '##.c#a.', '##c#a..', '###a...', '###d...', '##b#d..', '##.b#d.', '##..b#d'],
	I: ['##', '##', '##', '##', '##', '##', '##', '##'],
	O: ['c####d', '######', '##ab##', '##..##', '##..##', '##dc##', '######', 'b####a'],
	H: ['##..##', '##..##', '##..##', '######', '######', '##..##', '##..##', '##..##'],
	L: ['##...', '##...', '##...', '##...', '##...', '##d..', '#####', '#####'],
	A: ['c####d', '######', '##ab##', '##dc##', '######', '######', '##ab##', '##..##'],
};

export function toCell(char: string): Cell {
	if (char === '#' || char === '*') return { fill: 1, corner: 0 };
	if (char in CORNERS) return { fill: 0.5, corner: CORNERS[char] };
	return { fill: 0, corner: 0 };
}

/** Compone una o varias líneas de texto en una rejilla de caracteres, con una pieza de separación. */
export function compose(lines: string[]): string[] {
	const blocks = lines.map((line) => {
		const glyphs = [...line].map((letter) => GLYPHS[letter]);
		return glyphs[0].map((_, row) => glyphs.map((glyph) => glyph[row]).join('.'));
	});
	const width = Math.max(...blocks.map((block) => block[0].length));
	return blocks.flatMap((block, i) => [
		...(i > 0 ? ['.'.repeat(width)] : []),
		...block.map((row) => row.padEnd(width, '.')),
	]);
}

/** Vértices (en unidades de pieza) de la zona cubierta cuando la diagonal avanza desde `corner`. */
export function sweep(fill: number, corner: Corner): [number, number][] {
	const reach = fill * 2;
	const points: [number, number][] =
		reach <= 1
			? [[0, 0], [reach, 0], [0, reach]]
			: [[0, 0], [1, 0], [1, reach - 1], [reach - 1, 1], [0, 1]];
	const flipX = corner === 1 || corner === 2;
	const flipY = corner === 2 || corner === 3;
	return points.map(([u, v]) => [flipX ? 1 - u : u, flipY ? 1 - v : v]);
}

/** Ruido estable por pieza: el mismo azulejo siempre da el mismo valor. */
export function hash(x: number, y: number): number {
	const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
	return n - Math.floor(n);
}

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export const smooth = (t: number) => t * t * (3 - 2 * t);
