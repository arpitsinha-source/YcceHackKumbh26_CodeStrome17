import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          three: ['three'],
          charts: ['recharts'],
          supabase: ['@supabase/supabase-js'],
          firebase: ['firebase/app', 'firebase/auth'],
          motion: ['framer-motion'],
        },
      },
    },
  },
});
