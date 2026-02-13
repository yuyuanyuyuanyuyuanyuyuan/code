import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173, // 前端运行在 5173
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001', // 所有的 /api 请求都会转发到后端
        changeOrigin: true,
      }
    }
  }
})