import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 8080,
    proxy: {
      '/api/imager': {
        target: 'https://qltrqtcljiqscjlraxed.supabase.co/functions/v1/habbo-imager',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/imager/, '')
      }
    }
  }
});
