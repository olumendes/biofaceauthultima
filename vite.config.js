import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
  ],
  server: {
    host: '0.0.0.0',
    port: 5173,
    https: false,
    hmr: false,
    allowedHosts: ['.ngrok-free.app', '.loca.lt', 'localhost'],
    proxy: {
      '/identify': {
        target: 'http://localhost:5055',
        changeOrigin: true,
        secure: false
      },
      '/health': {
        target: 'http://localhost:5055',
        changeOrigin: true,
        secure: false
      }
    }
  },
  define: {
    'process.env': {}
  }
});
