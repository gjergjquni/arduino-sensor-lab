import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // The PHP ZIP uses relative asset paths: index.php adds <base href> for the
  // folder it is installed in (domain root, subdomain or any subfolder).
  base: process.env.ASL_PHP_ZIP ? './' : '/',
  server: {
    proxy: {
      // Local PHP API: php -S 127.0.0.1:8080 router.php  (cwd = api/)
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '') || '/',
      },
    },
  },
})
