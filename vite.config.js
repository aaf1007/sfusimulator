import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(async ({ mode }) => {
  const hosted = mode === 'online'
  return {
    base: './',
    plugins: hosted
      ? []
      : [
          viteSingleFile(),
          mode === 'campus' && (await import('./scripts/serve-assets.mjs')).serveAssets(),
        ],
    server: {
      host: 'localhost',
      hmr: process.env.NO_HMR === '1' ? false : undefined,
      watch: { ignored: ['**/ref/**', '**/.venv/**', '**/SFU-Simulator.html', '**/*.zip'] },
    },
    build: {
      target: 'es2022',
      outDir: hosted ? 'dist-online' : 'dist',
      // The packaging step writes only the optimized, referenced assets.
      copyPublicDir: false,
      chunkSizeWarningLimit: 1024,
      // Keep the renderer cacheable across game updates on the hosted site.
      rolldownOptions: hosted
        ? {
            input: ['index.html', 'feedback.html'],
            output: {
              codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] },
            },
          }
        : undefined,
      modulePreload: hosted ? { polyfill: false } : false,
      reportCompressedSize: false,
    },
  }
})
