import { clamp, hash, smooth, sweep, type Corner } from '../lib/tiles';
import type { Wall } from './wall';

/** Alturas de pantalla que dura cada transición entre paneles. */
const TRANSITION = 0.6;
const JUMP_MS = 1000;
const SETTLE_MS = 180;

interface Grid {
	tile: number;
	offsetX: number;
	cols: number;
	rows: number;
	/** Por pieza: cuándo empieza a llenarse (0–1) y desde qué esquina. */
	order: Float32Array;
	corner: Uint8Array;
}

type Choreography = (x: number, y: number, col: number, row: number) => { order: number; corner: Corner };

const towards = (x: number, y: number): Corner => (y > 0.5 ? (x > 0.5 ? 0 : 1) : x > 0.5 ? 3 : 2);
const away = (x: number, y: number): Corner => ((towards(x, y) + 2) % 4) as Corner;
const radius = (x: number, y: number) => Math.hypot(x - 0.5, y - 0.5) / Math.SQRT1_2;

/** Una coreografía distinta para cada cambio de panel. */
const CHOREOGRAPHIES: Choreography[] = [
	// Escalera que sube desde abajo a la derecha.
	(x, y) => ({ order: (1 - x) * 0.45 + (1 - y) * 0.55, corner: 2 }),
	// Rombo que se abre desde el centro.
	(x, y) => ({ order: radius(x, y), corner: towards(x, y) }),
	// Molinillos que barren de abajo arriba.
	(x, y, col, row) => ({
		order: (1 - y) * 0.75 + hash(col, row) * 0.25,
		corner: ([[0, 1], [3, 2]] as Corner[][])[row % 2][col % 2],
	}),
	// Lluvia de piezas sueltas.
	(_x, _y, col, row) => ({ order: hash(col, row), corner: Math.floor(hash(row, col) * 4) as Corner }),
	// Se cierra desde los bordes.
	(x, y) => ({ order: 1 - radius(x, y), corner: away(x, y) }),
	// Escalera que sube desde abajo a la izquierda.
	(x, y) => ({ order: x * 0.45 + (1 - y) * 0.55, corner: 3 }),
];

export class Stage {
	private readonly view: HTMLElement;
	private readonly panels: HTMLElement[];
	private readonly starts: number[] = [];
	private readonly holds: number[];
	private readonly grids = new Map<number, Grid>();
	private readonly staged = window.matchMedia(
		'(prefers-reduced-motion: no-preference) and (min-height: 540px)',
	);

	private width = 0;
	private height = 0;
	private position = 0;
	private frame = 0;
	private lastTime = 0;
	private lastScroll = 0;
	private settleTimer = 0;
	private jump: { from: number; to: number; start: number } | null = null;

	constructor(
		private readonly root: HTMLElement,
		private readonly wall: Wall,
	) {
		this.view = root.querySelector<HTMLElement>('[data-stage-view]')!;
		this.panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
		this.holds = this.panels.map((panel) => Number(panel.dataset.hold));

		let at = 0;
		for (const hold of this.holds) {
			this.starts.push(at);
			at += hold + TRANSITION;
		}

		this.staged.addEventListener('change', () => this.measure());
		new ResizeObserver(() => this.measure()).observe(this.view);
		window.addEventListener('scroll', () => this.onScroll(), { passive: true });
		document.addEventListener('click', (event) => this.onClick(event));
		root.addEventListener('focusin', (event) => this.onFocus(event));

		this.measure();
		const hashed = this.indexOf(location.hash);
		if (hashed > 0 && this.staged.matches) window.scrollTo({ top: this.scrollFor(hashed), behavior: 'instant' });
		this.position = this.scrolled();
		this.render();
	}

	/** El muro ha cambiado de rejilla: la primera transición tiene que casar con ella. */
	invalidateWall() {
		this.grids.delete(0);
		this.requestRender();
	}

	private measure() {
		document.documentElement.classList.toggle('staged', this.staged.matches);
		if (!this.staged.matches) {
			this.panels.forEach((panel) => {
				panel.style.clipPath = panel.style.zIndex = panel.style.opacity = '';
				const image = panel.querySelector<HTMLElement>('[data-pan]');
				if (image) image.style.transform = '';
			});
			return;
		}
		this.width = this.view.clientWidth;
		this.height = this.view.clientHeight;
		this.grids.clear();
		this.position = this.scrolled();
		this.requestRender();
	}

	/** Desplazamiento dentro del escenario, en alturas de pantalla. */
	private scrolled() {
		const last = this.panels.length - 1;
		return clamp(-this.root.getBoundingClientRect().top / this.height, 0, this.starts[last] + this.holds[last]);
	}

	private scrollFor(index: number) {
		const top = this.root.getBoundingClientRect().top + window.scrollY;
		return index === 0 ? 0 : top + (this.starts[index] + this.holds[index] * 0.25) * this.height;
	}

	private indexOf(hash: string) {
		const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
		return target ? this.panels.indexOf(target) : -1;
	}

	/** Panel saliente, entrante y avance de la transición para una posición dada. */
	private locate(position: number) {
		let index = this.starts.length - 1;
		while (index > 0 && position < this.starts[index]) index--;
		const progress = (position - this.starts[index] - this.holds[index]) / TRANSITION;
		return { index, progress: index === this.panels.length - 1 ? 0 : clamp(progress) };
	}

	private onScroll() {
		if (!this.staged.matches) return;
		this.lastScroll = performance.now();
		window.clearTimeout(this.settleTimer);
		// Si el scroll se detiene a media transición, el mosaico se completa solo.
		this.settleTimer = window.setTimeout(() => this.requestRender(), SETTLE_MS + 10);
		this.requestRender();
	}

	private onClick(event: MouseEvent) {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
		const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
		if (!link || !this.staged.matches) return;
		const index = this.indexOf(link.hash);
		if (index < 0) return;
		event.preventDefault();
		history.pushState(null, '', link.hash);
		this.goTo(index);
		// El foco viaja con el salto, para seguir tabulando desde el panel de destino.
		this.panels[index].tabIndex = -1;
		this.panels[index].focus({ preventScroll: true });
	}

	/** Con teclado, el panel que recibe el foco pasa a primer plano. */
	private onFocus(event: FocusEvent) {
		if (!this.staged.matches || !(event.target as Element).matches(':focus-visible')) return;
		const index = this.panels.findIndex((panel) => panel.contains(event.target as Node));
		const { index: current, progress } = this.locate(this.scrolled());
		if (index >= 0 && (index !== current || progress > 0)) this.goTo(index);
	}

	/** Salta directamente a un panel con una sola transición, sin recorrer los intermedios. */
	private goTo(index: number) {
		const inside = this.root.getBoundingClientRect().bottom > this.height * 0.5;
		if (!inside) {
			window.scrollTo({ top: this.scrollFor(index), behavior: 'smooth' });
			return;
		}
		const { index: current, progress } = this.locate(this.position);
		const from = progress > 0.5 ? current + 1 : current;
		window.scrollTo({ top: this.scrollFor(index), behavior: 'instant' });
		this.position = this.scrolled();
		this.jump = from === index ? null : { from, to: index, start: performance.now() };
		this.requestRender();
	}

	private requestRender() {
		this.frame ||= requestAnimationFrame((now) => {
			this.frame = 0;
			this.tick(now);
		});
	}

	private tick(now: number) {
		if (!this.staged.matches) return;
		const elapsed = Math.min(50, now - this.lastTime || 16);
		this.lastTime = now;

		let target = this.scrolled();
		if (now - this.lastScroll > SETTLE_MS) {
			const { index, progress } = this.locate(target);
			if (progress > 0 && progress < 1) {
				target = progress < 0.5 ? this.starts[index] + this.holds[index] : this.starts[index + 1];
			}
		}

		const gap = target - this.position;
		this.position = Math.abs(gap) < 0.0005 ? target : this.position + gap * (1 - Math.exp(-elapsed / 110));
		this.render(now);
		if (this.position !== target || this.jump) {
			this.lastTime = now;
			this.requestRender();
		} else {
			this.lastTime = 0;
		}
	}

	private render(now = performance.now()) {
		if (!this.staged.matches) return;
		if (this.jump) {
			const t = clamp((now - this.jump.start) / JUMP_MS);
			this.show(this.jump.from, this.jump.to, t);
			if (t === 1) this.jump = null;
		} else {
			const { index, progress } = this.locate(this.position);
			this.show(index, index + 1, progress);
		}
	}

	private show(from: number, to: number, progress: number) {
		this.panels.forEach((panel, i) => {
			const isFrom = i === from && progress < 1;
			const isTo = i === to && progress > 0;
			panel.style.zIndex = isTo ? '2' : isFrom ? '1' : '0';
			panel.style.opacity = isFrom || isTo ? '1' : '0';
			panel.style.clipPath = isFrom || (isTo && progress === 1) ? 'none' : isTo ? this.mosaic(from, to, progress) : 'inset(50%)';
			if (isFrom || isTo) this.pan(panel, i);
		});
	}

	/** Recorre la captura del proyecto mientras su panel está en pantalla. */
	private pan(panel: HTMLElement, index: number) {
		const image = panel.querySelector<HTMLElement>('[data-pan]');
		if (!image) return;
		const frame = image.parentElement!;
		const begin = this.starts[index];
		// El último panel no tiene transición de salida: su recorrido acaba con él.
		const isLast = index === this.panels.length - 1;
		const end = begin + this.holds[index] + (isLast ? 0 : TRANSITION * 0.6);
		const t = clamp((this.position - begin) / (end - begin));
		const x = Math.min(0, frame.clientWidth - image.clientWidth) * t;
		const y = Math.min(0, frame.clientHeight - image.clientHeight) * t;
		image.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
	}

	private mosaic(from: number, to: number, progress: number) {
		const { tile, offsetX, cols, rows, order, corner } = this.gridFor(from, to);
		const spread = 0.62;
		let path = '';
		for (let row = 0; row < rows; row++) {
			let run = -1;
			const y = row * tile;
			for (let col = 0; col <= cols; col++) {
				const i = row * cols + col;
				const fill = col < cols ? smooth(clamp((progress - order[i] * spread) / (1 - spread))) : 0;
				if (fill === 1) {
					if (run < 0) run = col;
					continue;
				}
				if (run >= 0) {
					path += `M${offsetX + run * tile} ${y}H${offsetX + col * tile}V${y + tile}H${offsetX + run * tile}Z`;
					run = -1;
				}
				if (fill <= 0) continue;
				const points = sweep(fill, corner[i] as Corner);
				path += `M${points.map(([u, v]) => `${(offsetX + (col + u) * tile).toFixed(1)} ${(y + v * tile).toFixed(1)}`).join('L')}Z`;
			}
		}
		return path ? `path("${path}")` : 'inset(50%)';
	}

	private gridFor(from: number, to: number): Grid {
		// Entre la portada y el resto se usa la rejilla del propio muro: las letras crecen hasta cubrirlo.
		const key = from === 0 ? 0 : to === 0 ? 1 : Math.max(from, to);
		const cached = this.grids.get(key);
		if (cached) return cached;

		let grid: Grid;
		if (key === 0 && this.wall.tiles.length) {
			const { tile, offsetX, cols, rows, tiles } = this.wall;
			const furthest = Math.max(...tiles.map((t) => t.distance));
			grid = {
				tile,
				offsetX,
				cols,
				rows,
				order: Float32Array.from(tiles, (t) => clamp((t.distance / furthest) * 0.9 + hash(t.x, t.y) * 0.1)),
				corner: Uint8Array.from(tiles, (t) => t.patternCorner),
			};
		} else {
			const tile = Math.ceil(this.width / (this.width < 720 ? 6 : 14));
			const cols = Math.ceil(this.width / tile);
			const rows = Math.ceil(this.height / tile);
			const order = new Float32Array(cols * rows);
			const corner = new Uint8Array(cols * rows);
			const choreography = CHOREOGRAPHIES[(key + CHOREOGRAPHIES.length - 2) % CHOREOGRAPHIES.length];
			for (let row = 0; row < rows; row++) {
				for (let col = 0; col < cols; col++) {
					const cell = choreography((col + 0.5) / cols, (row + 0.5) / rows, col, row);
					order[row * cols + col] = clamp(cell.order);
					corner[row * cols + col] = cell.corner;
				}
			}
			grid = { tile, offsetX: 0, cols, rows, order, corner };
		}
		this.grids.set(key, grid);
		return grid;
	}
}
