/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        appBg: '#E8EEFB',
        headerBg: '#B8CBEE',
        busNavy: '#0B2A5B',
        touristPurple: '#6A0572',
        vehicleMaroon: '#6B1A1A',
        accentPurple: '#6A4FA3',
      },
      fontFamily: {
        sans: [
          'Inter',
          '"Noto Sans Tamil"',
          '"Noto Sans Sinhala"',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
      },
      borderRadius: {
        card: '14px',
      },
    },
  },
  plugins: [],
};
