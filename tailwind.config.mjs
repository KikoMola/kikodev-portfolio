import defaultTheme from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
	theme: {
		extend: {
			// Los colores de la cerámica valenciana: verde de cobre, cobalto, amarillo de antimonio y morado de manganeso.
			colors: {
				glaze: '#F4F8F5',
				ink: { DEFAULT: '#0B2016', soft: '#456053' },
				copper: '#00693E',
				cobalt: '#1D3CB4',
				antimony: '#FFC629',
				manganese: '#5A2A6B',
			},
			fontFamily: {
				sans: ['"Geologica Variable"', ...defaultTheme.fontFamily.sans],
			},
		},
	},
	plugins: [],
}
