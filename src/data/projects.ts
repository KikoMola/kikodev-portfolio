import bricktrackShot from '../assets/projects/bricktrack.webp';
import bulkyShot from '../assets/projects/bulky.webp';
import citycraftShot from '../assets/projects/citycraft.webp';
import fullTrackerShot from '../assets/projects/full-tracker.webp';
import kanbanhubShot from '../assets/projects/kanbanhub.webp';
import leetuticketShot from '../assets/projects/leetuticket.webp';
import meridianoShot from '../assets/projects/meridiano.webp';
import palcrossingShot from '../assets/projects/palcrossing.webp';
import ragChatShot from '../assets/projects/rag-chat.webp';
import satisfactoryShot from '../assets/projects/satisfactory-calculator.png';

interface Project {
	title: string;
	description: string;
	stack: string[];
	url: string;
}

/** Proyecto a pantalla completa, con su captura y los colores de su propia marca. */
export interface ShowcaseProject extends Project {
	/** Ancla del panel. */
	id: string;
	/** Captura larga (se recorre en vertical) o apaisada (`wideImage`, se recorre en horizontal). */
	image: ImageMetadata;
	wideImage?: boolean;
	/** Texto del botón si no abre la propia web, por ejemplo un repositorio. */
	linkLabel?: string;
	inProgress?: boolean;
	colors: { background: string; text: string };
}

/** Proyecto de la lista final, con un pictograma dibujado con piezas (ver `lib/tiles.ts`). */
export interface ListedProject extends Project {
	links: { label: string; url: string }[];
	art: { rows: string[]; background: string; color: string; accent: string };
}

export const showcase: ShowcaseProject[] = [
	{
		id: 'bulky',
		title: 'BULKY',
		description: 'Registra tus rutinas de entrenamiento y lleva el control de tu dieta desde una sola aplicación.',
		stack: ['Angular', 'TailwindCSS', 'Supabase'],
		url: 'https://bulky-fitness.vercel.app/',
		image: bulkyShot,
		colors: { background: '#C6F53C', text: '#11140D' },
	},
	{
		id: 'kanbanhub',
		title: 'KanbanHub',
		description: 'Organiza tareas y proyectos en tableros Kanban, con un backend propio en NestJS y PostgreSQL.',
		stack: ['Angular', 'TailwindCSS', 'NestJS', 'PostgreSQL', 'NeonDB'],
		url: 'https://kanbanhub.work/',
		image: kanbanhubShot,
		colors: { background: '#0B0C0E', text: '#F1F3EE' },
	},
	{
		id: 'full-tracker',
		title: 'Full Tracker',
		description: 'Planifica las comidas de la semana y controla lo que comes y lo que gastas cada día: calcula las calorías, los macros y el precio de cada plato.',
		stack: ['Angular', 'TailwindCSS', 'ng-primitives'],
		url: 'https://full-tracker.vercel.app/',
		image: fullTrackerShot,
		wideImage: true,
		colors: { background: '#FF9CCB', text: '#26211E' },
	},
	{
		id: 'rag-chat',
		title: 'RAG Chat',
		description: 'Chatea con tus documentos: organízalos en colecciones y recibe respuestas en streaming basadas solo en su contenido.',
		stack: ['Angular', 'TailwindCSS', 'RxJS', 'SSE'],
		url: 'https://github.com/KikoMola/rag-front',
		linkLabel: 'Ver el código en GitHub',
		image: ragChatShot,
		colors: { background: '#2B49E6', text: '#FFFFFF' },
	},
	{
		id: 'palcrossing',
		title: 'PalCrossing',
		description: 'Juego 3D de vida en una isla con mucha sorna: contrata a tus vecinos, monta tu imperio del jamón y paga tu hipoteca a 30 años.',
		stack: ['ThreeJS', 'Blender', 'Supabase', 'Fly.io'],
		url: 'https://pal-crossing-landing.vercel.app/',
		image: palcrossingShot,
		inProgress: true,
		colors: { background: '#FFC93D', text: '#1F1638' },
	},
	{
		id: 'citycraft',
		title: 'CityCraft',
		description: 'Mod que convierte Minecraft en un constructor de ciudades en tiempo real: traza calles, reparte servicios y convierte una aldea en una metrópolis con más de 200 edificios distintos.',
		stack: ['Java', 'NeoForge', 'Astro'],
		url: 'https://citycraft-wiki.vercel.app/',
		linkLabel: 'Abrir la wiki de CityCraft',
		image: citycraftShot,
		wideImage: true,
		inProgress: true,
		colors: { background: '#56B6E6', text: '#17202A' },
	},
	{
		id: 'meridiano',
		title: 'Meridiano',
		description: 'Mod que convierte Minecraft en una partida de civilizaciones por turnos: funda ciudades, investiga y conquista un tablero de hexágonos, contra la máquina o con más gente.',
		stack: ['Java', 'NeoForge', 'Astro'],
		url: 'https://civicraft-wiki.vercel.app/',
		linkLabel: 'Abrir la wiki de Meridiano',
		image: meridianoShot,
		wideImage: true,
		colors: { background: '#14203A', text: '#F2CF7A' },
	},
	{
		id: 'satisfactory',
		title: 'Satisfactory Calculator',
		description: 'Planifica fábricas de Satisfactory en un lienzo de nodos, con flujos, edificios y consumo de energía calculados al momento.',
		stack: ['Angular', 'TailwindCSS'],
		url: 'https://satisfactory-calculator-pi.vercel.app/',
		image: satisfactoryShot,
		wideImage: true,
		colors: { background: '#F2994A', text: '#14202E' },
	},
	{
		id: 'bricktrack',
		title: 'BrickTrack',
		description: 'Rastrea y gestiona tus minifiguras, sets y piezas de LEGO desde un único lugar.',
		stack: ['Angular', 'TailwindCSS', 'NestJS', 'PostgreSQL', 'NeonDB'],
		url: 'https://bricktrack.vercel.app/',
		image: bricktrackShot,
		colors: { background: '#C2322A', text: '#FFF7EC' },
	},
	{
		id: 'leetuticket',
		title: 'LeeTuTicket',
		description: 'Escanea tus tickets del supermercado y conviértelos en estadísticas claras de tus compras.',
		stack: ['Angular', 'TailwindCSS', 'Supabase', 'Gemini'],
		url: 'https://leetuticket.vercel.app/',
		image: leetuticketShot,
		colors: { background: '#17171A', text: '#FFD61F' },
	},
];

export const more: ListedProject[] = [
	{
		title: 'RAG Local',
		description: 'Motor RAG 100% local con búsqueda híbrida, OCR de documentos escaneados y modelos ejecutados en tu propia máquina.',
		stack: ['Python', 'FastAPI', 'Ollama', 'ChromaDB', 'SQLite'],
		url: 'https://github.com/KikoMola/rag-back',
		links: [{ label: 'Código en GitHub', url: 'https://github.com/KikoMola/rag-back' }],
		art: {
			background: '#FFC629',
			color: '#5A2A6B',
			accent: '#FFC629',
			rows: ['........', '...cd...', '..c##d..', '.c####d.', '.######.', '.##**##.', '.##**##.', '........'],
		},
	},
	{
		title: 'BrickLink Cart Planner',
		description: 'Planifica tus compras de piezas en BrickLink y optimiza al máximo el precio de cada carrito.',
		stack: ['Angular', 'TailwindCSS'],
		url: 'https://bl-cart-planner.vercel.app/',
		links: [
			{ label: 'Abrir la web', url: 'https://bl-cart-planner.vercel.app/' },
			{ label: 'Código en GitHub', url: 'https://github.com/KikoMola/bl-cart-planner' },
		],
		art: {
			background: '#1D3CB4',
			color: '#FFC629',
			accent: '#F5F7FC',
			rows: ['........', '..#..#..', '.######.', '.######.', '.******.', '.******.', '.######.', '.######.'],
		},
	},
	{
		title: 'Angular Dependency Checker',
		description: 'Analiza y gestiona las dependencias de cualquier proyecto Angular en un solo vistazo.',
		stack: ['React', 'TailwindCSS', 'shadcn/ui', 'Vite'],
		url: 'https://angular-dependency-checker.vercel.app/',
		links: [
			{ label: 'Abrir la web', url: 'https://angular-dependency-checker.vercel.app/' },
			{ label: 'Código en GitHub', url: 'https://github.com/KikoMola/Angular-Dependency-Checker' },
		],
		art: {
			background: '#5A2A6B',
			color: '#F5F7FC',
			accent: '#FFC629',
			rows: ['........', '........', '.....c#.', '....c#a.', '.#dc#a..', '.b##a...', '..ba....', '........'],
		},
	},
];
