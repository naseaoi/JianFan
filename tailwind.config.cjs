module.exports = {
  darkMode: 'class',
  content: ['./index.html', './index.tsx', './App.tsx', './components/**/*.{ts,tsx}', './hooks/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        neutral: {
          850: '#1F1F1F',
          950: '#0a0a0a',
        },
      },
      transitionTimingFunction: {
        spring: 'cubic-bezier(0.16, 1, 0.3, 1)',
        'out-quart': 'cubic-bezier(0.25, 1, 0.5, 1)',
      },
      keyframes: {
        'emoji-fade-out': {
          '0%': { opacity: '1', transform: 'translate(0, 0) scale(1)' },
          '100%': { opacity: '0', transform: 'translate(0, -100px) scale(0.5)' },
        },
        'modal-spring-in': {
          '0%': { opacity: '0', transform: 'translate3d(0, 10px, 0) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translate3d(0, 0, 0) scale(1)' },
        },
        'backdrop-fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'gradient-y': {
          '0%, 100%': {
            'background-size': '400% 400%',
            'background-position': 'center top',
          },
          '50%': {
            'background-size': '200% 200%',
            'background-position': 'center center',
          },
        },
      },
      animation: {
        'emoji-fade-out': 'emoji-fade-out 1.5s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'modal-spring-in': 'modal-spring-in 0.26s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'backdrop-fade-in': 'backdrop-fade-in 0.2s ease-out forwards',
        'gradient-x': 'gradient-y 15s ease infinite',
      },
    },
  },
  plugins: [],
};
