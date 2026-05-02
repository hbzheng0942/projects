import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: '#0e0e13',
          dim: '#0e0e13',
          bright: '#2c2b33',
          container: {
            DEFAULT: '#19191f',
            lowest: '#000000',
            low: '#131319',
            high: '#1f1f26',
            highest: '#25252d',
          },
          variant: '#25252d',
          tint: '#a4ffb9',
        },
        primary: {
          DEFAULT: '#00FF88',
          dim: '#00ed7e',
          container: '#00fd87',
          fixed: '#00fd87',
          'fixed-dim': '#00ed7e',
        },
        'on-surface': {
          DEFAULT: '#f9f5fd',
          variant: '#acaab1',
        },
        'on-primary': {
          DEFAULT: '#006532',
          container: '#005b2c',
          fixed: '#004621',
          'fixed-variant': '#006632',
        },
        outline: {
          DEFAULT: '#76747b',
          variant: '#48474d',
        },
        secondary: {
          DEFAULT: '#e3e0f6',
          dim: '#d4d2e8',
          container: '#454556',
          fixed: '#e3e0f6',
          'fixed-dim': '#d4d2e8',
        },
        'on-secondary': {
          DEFAULT: '#515062',
          container: '#d0cee3',
          fixed: '#3e3e4f',
          'fixed-variant': '#5a5a6c',
        },
        tertiary: {
          DEFAULT: '#ebe9ff',
          dim: '#ccccf1',
          container: '#dad9ff',
          fixed: '#dad9ff',
          'fixed-dim': '#ccccf1',
        },
        error: {
          DEFAULT: '#ff716c',
          dim: '#d7383b',
          container: '#9f0519',
        },
        'on-error': {
          DEFAULT: '#490006',
          container: '#ffa8a3',
        },
        'inverse-surface': '#fcf8ff',
        'inverse-on-surface': '#55545b',
        'inverse-primary': '#006e37',
      },
      fontFamily: {
        headline: ['Space Grotesk', 'sans-serif'],
        body: ['Manrope', 'sans-serif'],
        label: ['Space Grotesk', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '2px',
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
} satisfies Config
