import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  server: {
    host: 'localhost',
    hmr: process.env.NO_HMR === '1' ? false : undefined,
    watch: { ignored: ['**/ref/**', '**/.venv/**', '**/SFU-Simulator.html', '**/*.zip'] },
  },
  build: {
    target: 'es2022',
    copyPublicDir: false,
    modulePreload: false,
    reportCompressedSize: false,
  },
})
