import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { rm } from 'node:fs/promises'
import { resolve } from 'node:path'

// En el APK no debe viajar el espejo del propio APK (multiplicaría el tamaño
// de la app y no tiene sentido dentro de la app). El espejo solo se sirve
// desde la web en Cloudflare.
function excluirDescargasDelApk() {
  let mode = 'production'
  let root = process.cwd()
  return {
    name: 'excluir-descargas-del-apk',
    apply: 'build',
    configResolved(config) {
      mode = config.mode
      root = config.root
    },
    async closeBundle() {
      if (mode === 'android') {
        await rm(resolve(root, 'dist/descargas'), {
          recursive: true,
          force: true,
        })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), excluirDescargasDelApk()],
})
