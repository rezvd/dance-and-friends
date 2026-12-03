import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: isSsrBuild ? {} : {
    rolldownOptions: {
      input: {
        site: path.resolve(import.meta.dirname, 'index.html'),
        vk: path.resolve(import.meta.dirname, 'vk/index.html'),
      },
    },
  },
}))
