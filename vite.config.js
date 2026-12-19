import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => {
  const hosted = mode === 'online'
  return {
    base: './',
    plugins: hosted ? [] : [viteSingleFile()],
    server: {
      host: 'localhost',
      hmr: process.env.NO_HMR === '1' ? false : undefined,
      watch: { ignored: ['**/ref/**', '**/.venv/**', '**/SFU-Simulator.html', '**/*.zip'] },
    },
    build: {
      target: 'es2022',
      outDir: hosted ? 'dist-online' : 'dist',
      copyPublicDir: hosted,
      chunkSizeWarningLimit: 1024,
      // Keep the renderer cacheable across game updates on the hosted site.
      rolldownOptions: hosted
        ? {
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
