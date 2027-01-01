const token = (name) => `var(--${name})`;

module.exports = {
  content: ['./index.html', './index.tsx', './App.tsx', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        desk: token('desk'),
        sheet: token('sheet'),
        raise: token('raise'),
        line: token('line'),
        ink: token('ink'),
        soft: token('soft'),
        dim: token('dim'),
        accent: token('accent'),
        'on-accent': token('on-accent'),
        mark: token('mark'),
        'mark-wash': token('mark-wash'),
      },
      keyframes: {
        'emoji-fade-out': {
          '0%': { opacity: '1', transform: 'translate(0, 0) scale(1)' },
          '100%': { opacity: '0', transform: 'translate(0, -100px) scale(0.5)' },
        },
        'panel-in': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'none' },
        },
      },
      animation: {
        'emoji-fade-out': 'emoji-fade-out 1.5s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'panel-in': 'panel-in 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};
