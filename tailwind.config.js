/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F2F1EC',
        neo: {
          yellow: '#FFD426',
          purple: '#B88AF5',
          red: '#F45145',
          blue: '#42B9E9',
          green: '#39D58B',
          pink: '#F17AB5'
        }
      },
      fontFamily: {
        display: ['"Space Grotesk"', '"Noto Sans Devanagari"', '"Kohinoor Devanagari"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', '"Noto Sans Devanagari"', '"Kohinoor Devanagari"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Noto Sans Devanagari"', 'ui-monospace', 'monospace']
      },
      boxShadow: {
        neo: '5px 5px 0px #000000',
        'neo-lg': '8px 8px 0px #000000',
        'neo-sm': '3px 3px 0px #000000'
      }
    }
  },
  plugins: []
};
