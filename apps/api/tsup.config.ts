import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/server.ts'],
  format: ['esm'],
  clean: true,
  sourcemap: true,
  noExternal: ['@dshhub/catalog', '@dshhub/contracts', '@dshhub/database'],
})
