import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const rawBase = env.VITE_BASE_PATH || '/pro-1/';
  const basePath = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const apiPrefix = env.VITE_API_URL || '/pro-1-api';
  const escapedApi = apiPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const apiRegex = new RegExp(`^${escapedApi}`);
  const catalogsRegex = new RegExp(`^${escapedApi}/catalogs`);
  const incidentsRegex = new RegExp(`^${escapedApi}/incidents`);

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
        manifest: {
          name: 'ReportaFix — Gestión de Incidencias',
          short_name: 'ReportaFix',
          description: 'Plataforma híbrida escolar y comunitaria para gestión de reportes e incidencias',
          theme_color: '#0f172a',
          background_color: '#f8fafc',
          display: 'standalone',
          orientation: 'portrait-primary',
          scope: basePath,
          start_url: basePath,
          lang: 'es-MX',
          icons: [
            {
              src: 'icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any maskable',
            },
            {
              src: 'icon-192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable',
            },
          ],
        },
        workbox: {
          navigateFallback: `${basePath}index.html`,
          navigateFallbackDenylist: [apiRegex],
          runtimeCaching: [
            {
              urlPattern: catalogsRegex,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'api-catalogs-cache',
                expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 },
              },
            },
            {
              urlPattern: incidentsRegex,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'api-incidents-cache',
                expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 12 },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
        },
      }),
    ],
    server: {
      port: 5173,
      proxy: {
        '/pro-1-api': {
          target: 'http://localhost:4001',
          changeOrigin: true,
        },
        '/test/pro-1-api': {
          target: 'http://localhost:4001',
          changeOrigin: true,
        },
      },
    },
  };
});
