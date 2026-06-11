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
      keyframes: {
        'emoji-fade-out': {
          '0%': { opacity: '1', transform: 'translate(0, 0) scale(1)' },
          '100%': { opacity: '0', transform: 'translate(0, -100px) scale(0.5)' },
        },
        'button-group-slide-fade-in': {
          '0%': { opacity: '0', transform: 'translateX(1rem)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'button-group-slide-fade-out': {
          '0%': { opacity: '1', transform: 'translateX(0)' },
          '100%': { opacity: '0', transform: 'translateX(1rem)' },
        },
        'stats-slide-up-fade-in': {
          '0%': { opacity: '0', transform: 'translateY(1rem)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'stats-slide-down-fade-out': {
          '0%': { opacity: '1', transform: 'translateY(0)' },
          '100%': { opacity: '0', transform: 'translateY(1rem)' },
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
        'emoji-fade-out': 'emoji-fade-out 1.5s ease-out forwards',
        'button-group-slide-fade-in': 'button-group-slide-fade-in 0.3s ease-out forwards',
        'button-group-slide-fade-out': 'button-group-slide-fade-out 0.3s ease-out forwards',
        'stats-slide-up-fade-in': 'stats-slide-up-fade-in 0.3s ease-out forwards',
        'stats-slide-down-fade-out': 'stats-slide-down-fade-out 0.3s ease-out forwards',
        'gradient-x': 'gradient-y 15s ease infinite',
      },
    },
  },
  plugins: [],
};
