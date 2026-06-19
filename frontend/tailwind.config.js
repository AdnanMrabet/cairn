/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx}',
    './src/components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        plaza: {
          void: '#0a0c10',
          deep: '#0e1117',
          dusk: '#141a23',
          slab: '#1a212c',
          line: '#27303d',
        },
        stone: {
          moon: '#b8c4d0',
          pale: '#d6dee7',
          mute: '#8893a1',
          dim: '#5f6b78',
        },
        torch: {
          DEFAULT: '#e0a86a',
          bright: '#f0c189',
          ember: '#c0814a',
        },
      },
      fontFamily: {
        display: ['var(--font-cardo)', 'Georgia', 'serif'],
        body: ['var(--font-mulish)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        'torch-flicker': {
          '0%, 100%': { opacity: '1' },
          '45%': { opacity: '0.82' },
          '70%': { opacity: '0.94' },
        },
        'rise-up': {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'border-seal': {
          '0%': { borderColor: 'rgba(224,168,106,0)' },
          '50%': { borderColor: 'rgba(224,168,106,0.9)' },
          '100%': { borderColor: 'rgba(39,48,61,1)' },
        },
      },
      animation: {
        'torch-flicker': 'torch-flicker 4s ease-in-out infinite',
        'rise-up': 'rise-up 0.7s cubic-bezier(0.22,1,0.36,1) forwards',
        'border-seal': 'border-seal 1.6s ease-out forwards',
      },
    },
  },
  plugins: [],
};
