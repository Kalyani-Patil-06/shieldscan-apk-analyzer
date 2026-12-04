import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      '/upload_apk': 'http://localhost:8000',
      '/status': 'http://localhost:8000',
      '/report': 'http://localhost:8000',
      '/stats': 'http://localhost:8000',
      '/search_threat': 'http://localhost:8000',
      '/export_stix': 'http://localhost:8000',
    }
  }
})
