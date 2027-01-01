import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', (_err, _req, res) => {
            if (!res || res.headersSent) return;
            res.writeHead(503, { 'Content-Type': 'application/json' });
            res.end(
              JSON.stringify({
                detail:
                  'Cannot reach the FastAPI backend at http://127.0.0.1:8000. Run "uvicorn app.main:app --reload --port 8000" from the backend/ folder.',
              })
            );
          });
        },
      },
    },
  },
});
