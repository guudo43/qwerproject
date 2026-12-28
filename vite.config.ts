import { defineConfig } from 'vite'
export default defineConfig(({ mode }) => ({ base: './', server: { host: '0.0.0.0', port: 3000, hmr: mode === 'e2e' ? false : undefined } }))
