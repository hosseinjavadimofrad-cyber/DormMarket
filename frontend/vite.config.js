import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/media': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/framer-motion')) return 'motion-vendor'
          if (id.includes('node_modules/lucide-react')) return 'lucide-icons'
          if (id.includes('node_modules/qrcode.react')) return 'qr-vendor'
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react-vendor'
          if (id.includes('node_modules')) return 'vendor-misc'
          if (id.includes('/components/AdminDashboard') || id.includes('/components/admin/')) return 'admin-panel'
          if (id.includes('/components/FarhikhteganPromoPlayer') || id.includes('/utils/teaserAudio')) return 'promo-player'
        },
      },
    },
  },
})
