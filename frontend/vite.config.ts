import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 3000,
    strictPort: true,
    open: true,
    cors: true,
    // 添加这个中间件确保 SPA 路由
    
    // 确保找不到文件时返回 index.html
    fs: {
      strict: false
    }
  },
  // 添加这个配置
  build: {
    rollupOptions: {
      input: {
        main: 'index.html'
      }
    }
  }
})