import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  // Never expose a Supabase secret key (sb_secret_*) to the browser bundle.
  // Removing it from process.env lets Vite fall back to a publishable key in .env.
  if (process.env.VITE_SUPABASE_ANON_KEY?.startsWith('sb_secret_')) {
    console.warn(
      '[Security] Ignored sb_secret_ key in VITE_SUPABASE_ANON_KEY. Use a publishable/anon key (sb_publishable_...) for browser code.'
    );
    delete process.env.VITE_SUPABASE_ANON_KEY;
  }

  const env = loadEnv(mode, '.', '');
  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true,
    },
    plugins: [
      react(),
      tailwindcss(),
      nodePolyfills({
        // Polyfills needed by @react-pdf/renderer and its dependencies (pdfkit, etc.)
        include: ['buffer', 'process', 'stream', 'util', 'events', 'string_decoder'],
        globals: {
          Buffer: true,
          global: true,
          process: true,
        },
      }),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'okko_square.svg',
          'dark_okko_square.svg',
          'okko_logo.svg',
          'dark_okko_logo.svg',
          'apple-touch-icon.png',
        ],
        manifest: {
          id: '/',
          name: 'OKKO Gym Tracker',
          short_name: 'OKKO',
          description: 'Registro de entrenamientos, planificación y progreso para entrenadores y alumnos.',
          theme_color: '#F8FAFC',
          background_color: '#F8FAFC',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          scope: '/',
          lang: 'es',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: ['@react-pdf/renderer'],
    },
    build: {
      commonjsOptions: {
        include: [/@react-pdf/, /node_modules/],
      },
    },
  };
});
