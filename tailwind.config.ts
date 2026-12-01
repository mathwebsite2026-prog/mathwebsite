import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1e40af',
          hover: '#1d3a9e',
          light: '#dbeafe',
        },
        background: '#f8fafc',
        border: '#e2e8f0',
        text: {
          primary: '#0f172a',
          secondary: '#475569',
        },
        success: '#16a34a',
        error: '#dc2626',
        warning: '#d97706',
      },
      borderRadius: {
        DEFAULT: '4px',
        md: '6px',
        lg: '8px',
      },
    },
  },
  plugins: [],
}

export default config
