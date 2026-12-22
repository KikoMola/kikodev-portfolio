import { clamp, compose, hash, smooth, sweep, toCell, type Corner } from '../lib/tiles';

interface WallColors {
	/** Junta entre azulejos. */
	grout: string;
	base: string;
	/** Segundo tono del fondo, muy próximo al primero. */
	shade: string;
	glaze: string;
	/** Color que asoma en las piezas que giran bajo el puntero. */
	spark: string;
}

interface WallOptions {
	/** Palabra en una línea y su versión apilada para pantallas estrechas. */
	wide: string[];
	narrow: string[];
	colors: WallColors;
	/** Espacio (px) que el texto superpuesto reserva arriba y abajo. */
	insets?: () => { top: number; bottom: number };
	onLayout?: (wall: Wall) => void;
}

interface Tile {
	x: number;
	y: number;
	fill: number;
	corner: Corner;
	patternCorner: Corner;
	turns: number;
	order: number;
	/** Distancia, en piezas, a la letra más cercana. */
	distance: number;
	light: number;
	spunAt: number;
}

const SPIN_MS = 900;
const DIAMOND: Corner[][] = [
	[2, 3],
	[1, 0],
];

/** Muro de mocadorets: pasa de un patrón a una palabra girando cada pieza sobre sí misma. */
export class Wall {
	tile = 0;
	cols = 0;
	rows = 0;
	offsetX = 0;
	/** Margen izquierdo (px) donde empieza la palabra. */
	wordX = 0;
	tiles: Tile[] = [];

	private readonly context: CanvasRenderingContext2D;
	private mix = 0;
	private frame = 0;
	private width = 0;
	private height = 0;
	private readonly still = window.matchMedia('(prefers-reduced-motion: reduce)');

	constructor(
		private readonly canvas: HTMLCanvasElement,
		private readonly options: WallOptions,
	) {
		this.context = canvas.getContext('2d')!;
		this.layout();
		new ResizeObserver(() => {
			if (canvas.clientWidth !== this.width || canvas.clientHeight !== this.height) this.layout();
		}).observe(canvas);
	}

	/** 0 = patrón, 1 = palabra. */
	setMix(mix: number) {
		if (mix === this.mix) return;
		this.mix = mix;
		this.requestDraw();
	}

	/** Anima el paso del patrón a la palabra. */
	play(delay: number, duration: number) {
		if (this.still.matches) return this.setMix(1);
		const start = performance.now() + delay;
		const step = (now: number) => {
			this.setMix(clamp((now - start) / duration));
			if (this.mix < 1) requestAnimationFrame(step);
		};
		requestAnimationFrame(step);
	}

	/** Hace girar las piezas cercanas a un punto; `wave` propaga el giro hacia fuera. */
	disturb(clientX: number, clientY: number, radius: number, wave = false) {
		if (this.still.matches) return;
		const box = this.canvas.getBoundingClientRect();
		const col = (clientX - box.left - this.offsetX) / this.tile - 0.5;
		const row = (clientY - box.top) / this.tile - 0.5;
		const now = performance.now();
		for (const tile of this.tiles) {
			const distance = Math.hypot(tile.x - col, tile.y - row);
			if (distance > radius || now - tile.spunAt < SPIN_MS) continue;
			tile.spunAt = now + (wave ? distance * 45 : 0);
		}
		this.requestDraw();
	}

	private layout() {
		const { canvas, options } = this;
		this.width = canvas.clientWidth;
		this.height = canvas.clientHeight;
		if (!this.width || !this.height) return;

		const word = compose(this.width < 720 || this.width < this.height * 0.85 ? options.narrow : options.wide);
		const wordCols = word[0].length;
		const { top, bottom } = options.insets?.() ?? { top: 0, bottom: 0 };
		const free = this.height - top - bottom;

		// Pieza entera en píxeles para que no se vean costuras entre azulejos.
		this.tile = Math.max(8, Math.floor(Math.min(this.width / (wordCols + 2), free / (word.length + (bottom ? 1.6 : 1)))));
		// La palabra se centra, salvo que sobre ancho: entonces se alinea con el margen del texto.
		this.wordX = Math.round(Math.min((this.width - wordCols * this.tile) / 2, this.width * 0.075));
		const firstCol = Math.ceil(this.wordX / this.tile);
		this.offsetX = this.wordX - firstCol * this.tile;
		this.cols = Math.ceil((this.width - this.offsetX) / this.tile);
		this.rows = Math.ceil(this.height / this.tile);

		const centered = Math.round((top + (free - word.length * this.tile) / 2) / this.tile);
		const lowest = Math.floor((this.height - bottom) / this.tile - word.length - (bottom ? 0.3 : 0));
		const firstRow = Math.max(0, Math.min(centered, lowest));

		const solid: [number, number][] = [];
		word.forEach((line, y) => [...line].forEach((char, x) => {
			if (char !== '.') solid.push([x + firstCol, y + firstRow]);
		}));

		this.tiles = [];
		for (let y = 0; y < this.rows; y++) {
			for (let x = 0; x < this.cols; x++) {
				const { fill, corner } = toCell(word[y - firstRow]?.[x - firstCol] ?? '.');
				const noise = hash(x, y);
				this.tiles.push({
					x,
					y,
					fill,
					corner,
					patternCorner: DIAMOND[y % 2][x % 2],
					turns: noise > 0.5 ? 1 : -1,
					order: clamp((x / this.cols) * 0.6 + (1 - y / this.rows) * 0.25 + noise * 0.15),
					distance: Math.min(...solid.map(([sx, sy]) => Math.hypot(sx - x, sy - y))),
					light: hash(x + 9, y + 4) * 0.07,
					spunAt: -Infinity,
				});
			}
		}

		const ratio = Math.min(window.devicePixelRatio || 1, 2);
		canvas.width = Math.round(this.width * ratio);
		canvas.height = Math.round(this.height * ratio);
		this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
		options.onLayout?.(this);
		this.draw(performance.now());
	}

	private requestDraw() {
		this.frame ||= requestAnimationFrame((now) => {
			this.frame = 0;
			this.draw(now);
		});
	}

	private draw(now: number) {
		const { context, tile: size, options } = this;
		const { colors } = options;
		const spread = 0.65;
		let spinning = false;

		context.fillStyle = colors.grout;
		context.fillRect(0, 0, this.width, this.height);

		for (const tile of this.tiles) {
			const t = smooth(clamp((this.mix - tile.order * spread) / (1 - spread)));
			const spin = clamp((now - tile.spunAt) / SPIN_MS);
			if (now - tile.spunAt < SPIN_MS) spinning = true;
			const lift = spin > 0 && spin < 1 ? Math.sin(Math.PI * spin) : 0;

			// Al girar, la pieza muestra su diagonal aunque en reposo sea lisa.
			let fill = 0.5 + (tile.fill - 0.5) * t;
			fill += (0.5 - fill) * lift;

			const from = tile.patternCorner;
			const settle = Math.sin(Math.PI * t);
			const angle =
				(from + (tile.corner - from + 4 * tile.turns) * t + smooth(spin) * 4 * (lift ? 1 : 0)) * (Math.PI / 2);
			const half = (size / 2 - 0.5) * (1 - 0.16 * Math.max(lift, settle));

			context.save();
			context.translate(this.offsetX + (tile.x + 0.5) * size, (tile.y + 0.5) * size);
			context.rotate(angle);

			context.fillStyle = colors.base;
			context.fillRect(-half, -half, half * 2, half * 2);
			if (fill < 1) {
				this.shape(0.5, half);
				context.fillStyle = colors.shade;
				context.fill();
			}
			if (fill > 0) {
				this.shape(fill, half);
				context.fillStyle = colors.glaze;
				context.fill();
				if (lift > 0) {
					context.globalAlpha = lift;
					context.fillStyle = colors.spark;
					context.fill();
					context.globalAlpha = 1;
				}
			}
			// Cada azulejo sale del horno con un tono ligeramente distinto.
			context.globalAlpha = tile.light;
			context.fillStyle = colors.grout;
			context.fillRect(-half, -half, half * 2, half * 2);
			context.restore();
		}

		if (spinning) this.requestDraw();
	}

	private shape(fill: number, half: number) {
		const { context } = this;
		context.beginPath();
		for (const [u, v] of sweep(fill, 0)) context.lineTo((u * 2 - 1) * half, (v * 2 - 1) * half);
		context.closePath();
	}
}

/** Gira piezas al pasar el puntero y lanza una onda al pulsar. */
export function makePlayable(area: HTMLElement, wall: Wall) {
	area.addEventListener('pointermove', (event) => {
		if (event.pointerType === 'mouse') wall.disturb(event.clientX, event.clientY, 1.3);
	});
	area.addEventListener('click', (event) => {
		if (!(event.target as Element).closest('a')) wall.disturb(event.clientX, event.clientY, 9, true);
	});
}
