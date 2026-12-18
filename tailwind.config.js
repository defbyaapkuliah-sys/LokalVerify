export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    colors: { coco: { 50: '#faf6f1', 100: '#f1e7da', 200: '#e2cdb2', 400: '#b98a5b', 500: '#9a6b3f', 700: '#6b4423', 900: '#3e2615' } },
    fontFamily: { sans: ['"Segoe UI"', 'system-ui', 'Roboto', 'sans-serif'], display: ['Georgia', '"Times New Roman"', 'serif'] }
  } },
  plugins: []
}
