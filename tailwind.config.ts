import type { Config } from 'tailwindcss'

// Couleur pilotée par le thème de saison (variables CSS définies dans globals.css)
const v = (name: string) => `rgb(var(--${name}-rgb) / <alpha-value>)`

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ── Thème de saison ────────────────────────────────────────────
        // accent = boutons, liens, sélection. Change avec la saison.
        accent: {
          DEFAULT: v('accent'),
          hover: v('accent-hover'),
          soft: v('accent-soft'),
          2: v('accent-2'),
        },
        cream: v('bg'),
        line: v('border'),

        // ── Couleurs fixes (sens métier, ne changent jamais) ───────────
        // Brun Valcausse — logo, famille Négoce
        brun: {
          50: '#fdf5f3', 100: '#f6ece9', 200: '#ebd5cf', 300: '#d9b8b2', 400: '#b8665a',
          500: '#9b3a2c', 600: '#7B2820', 700: '#641f19', 800: '#511811', 900: '#3d1009',
        },
        // Or Valcausse — logo, famille Appro
        or: {
          50: '#fffbeb', 100: '#fcf1cf', 200: '#f5e0b3', 300: '#edc97f', 400: '#e1ac48',
          500: '#C8941A', 600: '#a37514', 700: '#7a5408', 800: '#5a400a', 900: '#3a2906',
        },

        // Gris chauds (remplacent les gris froids par défaut partout dans l'appli)
        gray: {
          50: '#FAF8F5', 100: '#F3F0EB', 200: '#E7E2DA', 300: '#D6CFC5', 400: '#A39B92',
          500: '#756C63', 600: '#5C544D', 700: '#44403C', 800: '#292524', 900: '#1C1917',
        },
        // Statuts — 4 familles de couleur, teintes harmonisées
        green: {
          50: '#F1F7F2', 100: '#E8F1EA', 200: '#CFE3D4', 300: '#A9CDB2', 400: '#6FA67D',
          500: '#4A8A5A', 600: '#2F6B3E', 700: '#275A34', 800: '#1F472A', 900: '#183820',
        },
        red: {
          50: '#FDF3F2', 100: '#FBE9E7', 200: '#F4CCC7', 300: '#EAA49B', 400: '#D96F62',
          500: '#C2463A', 600: '#A8281E', 700: '#8C2119', 800: '#6F1B14', 900: '#561510',
        },
        amber: {
          50: '#FDF8EC', 100: '#FBF1DC', 200: '#F5E0B3', 300: '#EDC97F', 400: '#E1AC48',
          500: '#C98A1E', 600: '#A86F10', 700: '#8A5A00', 800: '#6B4600', 900: '#4F3400',
        },
        orange: {
          50: '#FDF4EC', 100: '#FBE7D3', 200: '#F5CDA8', 300: '#EDAE77', 400: '#E08A45',
          500: '#CC6F27', 600: '#A8571A', 700: '#874310', 800: '#66320C', 900: '#4A2409',
        },
        blue: {
          50: '#F0F5F9', 100: '#E6EFF5', 200: '#C9DAE7', 300: '#9EBDD4', 400: '#6E9BBC',
          500: '#4A7DA2', 600: '#2D5B78', 700: '#244A62', 800: '#1C3A4D', 900: '#142A38',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
