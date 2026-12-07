// vite.config.js
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const rootEnvDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export default defineConfig(({ mode }) => {
  const rootEnv = loadEnv(mode, rootEnvDir, '')
  const frontEnv = loadEnv(mode, '.', '')
  const backendPort = Number(rootEnv.PORT) || 3000
  const apiKey = frontEnv.VITE_API_KEY || rootEnv.API_KEY || ''

  const apiProxy = {
    '/api': {
      target: `http://localhost:${backendPort}`,
      changeOrigin: true,
      rewrite: (reqPath) => reqPath.replace(/^\/api/, ''),
      configure: (proxy) => {
        proxy.on('proxyReq', (proxyReq) => {
          if (apiKey && !proxyReq.getHeader('x-api-key')) {
            proxyReq.setHeader('x-api-key', apiKey)
          }
        })
      },
    },
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: apiProxy,
    },
    preview: {
      proxy: apiProxy,
    },
  }
})
