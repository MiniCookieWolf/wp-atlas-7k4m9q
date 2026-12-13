/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icon.svg',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-512-maskable.png',
        'icons/apple-touch-icon.png',
      ],
      manifest: {
        id: './',
        start_url: './',
        scope: './',
        name: 'Wanderpaw Omnibus',
        short_name: 'Wanderpaw',
        description: 'Shrink the Omnibus and explore anatomy from the inside.',
        theme_color: '#1d2440',
        background_color: '#1d2440',
        display: 'standalone',
        display_override: ['fullscreen', 'standalone'],
        orientation: 'any',
        categories: ['education', 'games'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json,glb,ktx2,png,webp,woff2,mp3,ogg}'],
        maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
        // Voice acting (~2k clips) is cached on first play instead of in the install-time precache.
        globIgnores: ['**/voice/**', '**/gallery/**'],
        runtimeCaching: [
          {
            // the clip list changes when lines are re-voiced: prefer the network copy
            urlPattern: ({ url }) => /\/voice\/(manifest|index)\.json$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: { cacheName: 'wp-voice-manifest' },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/gallery/'),
            handler: 'CacheFirst',
            options: { cacheName: 'wp-gallery', expiration: { maxEntries: 200 } },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/voice/'),
            handler: 'CacheFirst',
            options: { cacheName: 'wp-voice', expiration: { maxEntries: 3000 } },
          },
        ],
      },
    }),
  ],
  build: { chunkSizeWarningLimit: 1500 },
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts'] },
});
