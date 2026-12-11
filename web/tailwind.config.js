/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Noto Serif SC"', '"Source Han Serif SC"', '"Songti SC"', '"STSong"', '"SimSun"', 'Georgia', 'serif'],
        calligraphy: ['"Ma Shan Zheng"', '"Zhi Mang Xing"', '"Kaiti SC"', '"STKaiti"', '"KaiTi"', 'serif'],
        sans: ['"Noto Sans SC"', '"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: {
          950: '#0b0d11',
          900: '#11141a',
          800: '#181c24',
          700: '#242935',
        },
        xuan: {
          50: '#faf6ee',
          100: '#f4ede0',
          200: '#eae0cc',
          300: '#dccdb1',
        },
        lapis: {
          400: '#5ec3cf',
          500: '#3999a8',
          600: '#267280',
          700: '#1a525e',
        },
        tangGold: {
          300: '#ebd299',
          400: '#d7b46a',
          500: '#b99142',
          600: '#8f6b29',
        },
        cinnabar: {
          500: '#c44230',
          600: '#a33121',
          700: '#7f2317',
        },
      },
    },
  },
  plugins: [],
};
