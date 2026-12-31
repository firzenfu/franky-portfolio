import { configDefaults, defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react(), {
    // Match the standalone project route in vercel.json during development.
    name: 'lunar-veil-entry',
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        request.url = request.url?.replace(/^\/star-card\/?(?=\?|$)/, '/star-card/index.html')
        next()
      })
    },
  }],
  test: {
    exclude: [...configDefaults.exclude, '**/.worktrees/**'],
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
