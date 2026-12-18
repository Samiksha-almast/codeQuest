import { copyFile, cp, mkdir, readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { browserSource as clangSource } from '@wasm-oj/toolchain-clang'
import { browserSource as javaSource } from '@wasm-oj/toolchain-java'
import { browserSource as javascriptSource } from '@wasm-oj/toolchain-javascript'
import { browserSource as pythonSource } from '@wasm-oj/toolchain-python'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))
const toolchainPackages = [
  { name: '@wasm-oj/toolchain-clang', source: clangSource('/toolchains/') },
  { name: '@wasm-oj/toolchain-java', source: javaSource('/toolchains/') },
  { name: '@wasm-oj/toolchain-javascript', source: javascriptSource('/toolchains/') },
  { name: '@wasm-oj/toolchain-python', source: pythonSource('/toolchains/') },
]
const apiProxy = {
  '/api': {
    target: 'http://localhost:4000',
    changeOrigin: true,
  },
}

function wasmRunnerAssets() {
  const toolchainFiles = toolchainPackages.flatMap(({ name, source }) =>
    source.descriptor.assets.map(asset => ({
      name: path.basename(asset.path),
      sourcePath: path.resolve(projectRoot, 'node_modules', name, asset.exportPath),
    }))
  )
  const browserAssetDirectory = path.resolve(
    projectRoot,
    'node_modules',
    '@wasm-oj',
    'browser',
    'dist',
    'assets'
  )
  let browserAssets = new Map()
  let outputDirectory = path.resolve(projectRoot, 'dist')

  async function serveAsset(file, response, next) {
    try {
      const contents = await readFile(file)
      const extension = path.extname(file)
      const contentType = {
        '.js': 'text/javascript',
        '.json': 'application/json',
        '.mjs': 'text/javascript',
        '.wasm': 'application/wasm',
      }[extension] || 'application/octet-stream'
      response.setHeader('Content-Type', contentType)
      response.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      response.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
      response.end(contents)
    } catch (error) {
      if (error.code === 'ENOENT') return next()
      return next(error)
    }
  }

  return {
    name: 'wasm-runner-assets',
    async configResolved(config) {
      outputDirectory = path.resolve(projectRoot, config.build.outDir)
      const files = await readdir(browserAssetDirectory)
      browserAssets = new Map(files.map(file => [
        file,
        path.resolve(browserAssetDirectory, file),
      ]))
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const requestPath = new URL(request.url || '/', 'http://localhost').pathname
        const fileName = path.basename(requestPath)

        if (requestPath.startsWith('/toolchains/')) {
          const asset = toolchainFiles.find(file => file.name === fileName)
          if (asset) return serveAsset(asset.sourcePath, response, next)
        }

        if (requestPath.startsWith('/assets/')) {
          const assetPath = browserAssets.get(fileName)
          if (assetPath) return serveAsset(assetPath, response, next)
        }

        return next()
      })
    },
    async closeBundle() {
      const outputToolchains = path.join(outputDirectory, 'toolchains')
      const outputBrowserAssets = path.join(outputDirectory, 'assets')
      const outputLicenses = path.join(outputDirectory, 'licenses')
      await mkdir(outputToolchains, { recursive: true })
      await mkdir(outputBrowserAssets, { recursive: true })
      await mkdir(outputLicenses, { recursive: true })

      for (const asset of toolchainFiles) {
        await copyFile(asset.sourcePath, path.join(outputToolchains, asset.name))
      }

      for (const [fileName, sourcePath] of browserAssets) {
        await copyFile(sourcePath, path.join(outputBrowserAssets, fileName))
      }

      for (const { name } of [...toolchainPackages, { name: '@wasm-oj/browser' }]) {
        const packageDirectory = path.resolve(projectRoot, 'node_modules', name)
        const licenseDirectory = path.join(outputLicenses, name.replace('@wasm-oj/', ''))
        await mkdir(licenseDirectory, { recursive: true })
        for (const fileName of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) {
          try {
            await copyFile(
              path.join(packageDirectory, fileName),
              path.join(licenseDirectory, fileName)
            )
          } catch (error) {
            if (error.code !== 'ENOENT') throw error
          }
        }
        await cp(
          path.join(packageDirectory, 'licenses'),
          path.join(licenseDirectory, 'licenses'),
          { recursive: true, force: true }
        )
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), wasmRunnerAssets()],
  server: {
    proxy: apiProxy,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  preview: {
    proxy: apiProxy,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
})
