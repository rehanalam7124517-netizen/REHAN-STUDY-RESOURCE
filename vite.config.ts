import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const basePath = process.env.VITE_BASE_PATH || './';

export default defineConfig(() => {
  return {
    base: basePath,
    define: {
      __APP_VERSION_CODE__: JSON.stringify(Number(process.env.VITE_APP_VERSION_CODE || 0)),
      __APP_VERSION_NAME__: JSON.stringify(process.env.VITE_APP_VERSION_NAME || '1.0.0'),
      __APP_COMMIT_SHA__: JSON.stringify((process.env.VITE_APP_COMMIT_SHA || '').slice(0, 7)),
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'icon.svg'],
        manifest: {
          id: './',
          name: 'Rehan Study Point — JEE 2028',
          short_name: 'Study Point',
          description:
            'Unified JEE 2028 Study Management Platform for lectures, PDFs, practice sets, notes, revision, backlog recovery, and analytics.',
          theme_color: '#1E50E2',
          background_color: '#F5F7FB',
          display: 'standalone',
          orientation: 'portrait',
          start_url: './',
          scope: './',
          categories: ['education', 'productivity'],
          icons: [
            {
              src: './pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      modulePreload: {
        resolveDependencies(_filename, deps) {
          return deps.filter((dep) => !dep.includes('charts-') && !dep.includes('pdfjs-'));
        },
      },
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/firebase')) return 'firebase';
            if (id.includes('node_modules/recharts')) return 'charts';
            if (id.includes('node_modules/pdfjs-dist')) return 'pdfjs';
            return undefined;
          },
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
