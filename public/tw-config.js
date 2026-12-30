/* Tailwind Play CDN 共用設定（index.html 與 en/index.html 都載入這份）。
 * 色彩同步定義在 index.css 的 :root 變數；全站只有深色。 */
tailwind.config = {
  theme: {
    extend: {
      colors: {
        bg: '#000000',
        surface: '#151517',
        'surface-2': '#1F1F21',
        line: 'rgba(255,255,255,.08)',
        'line-strong': 'rgba(255,255,255,.16)',
        ink: '#F5F5F7',
        'ink-2': '#B5B5BA',
        'ink-3': '#8E8E93',
        blue: '#1A75FF',
        focus: '#7AAFFF',
        chip: '#CFE2FF',
      },
      fontFamily: {
        sans: ['"Mona Sans"', '"Noto Sans TC"', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['"Mona Sans"', '"Noto Sans TC"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
};
