import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        welcome: resolve(__dirname, 'welcome/index.html'),
        library: resolve(__dirname, 'library/index.html'),
        lesson: resolve(__dirname, 'lesson/index.html'),
        studio: resolve(__dirname, 'studio/index.html'),
        guided: resolve(__dirname, 'guided/index.html'),
        audio: resolve(__dirname, 'audio/index.html'),
        challenges: resolve(__dirname, 'challenges/index.html'),
        achievements: resolve(__dirname, 'achievements/index.html'),
        analytics: resolve(__dirname, 'analytics/index.html'),
        coach: resolve(__dirname, 'coach/index.html'),
        posture: resolve(__dirname, 'posture/index.html'),
        profile: resolve(__dirname, 'profile/index.html'),
        admin: resolve(__dirname, 'admin/index.html'),
      },
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber', '@react-three/drei'],
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          motion: ['framer-motion'],
        },
      },
    },
  },
});
